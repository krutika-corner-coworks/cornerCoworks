import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { JsonRequestError, readJsonRequest } from "@/lib/read-json-request";

export const runtime = "nodejs";

const enquirySchema = z.object({
  name: z.string().trim().min(2).max(100).regex(/^[\p{L}\p{M}][\p{L}\p{M} .'-’]*$/u),
  phone: z.string().trim().regex(/^\+?[0-9][0-9() .-]{6,18}[0-9]$/),
  email: z.email().trim().max(254),
  interest: z.string().trim().min(1).max(100).optional().default("General enquiry"),
  message: z.string().trim().max(1500).optional().default(""),
  consent: z.literal("yes").optional(),
  website: z.string().optional().default(""),
});

async function sendEmail(lead: Record<string, unknown>) {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.NOTIFICATION_EMAIL;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !to || !from) throw new Error("Email integration is not configured.");

  const details = [
    ["Name", lead.name], ["Phone", lead.phone], ["Email", lead.email],
    ["Interest", lead.interest], ["Message", lead.message || "—"],
    ["IP address", "Not collected"],
    ["Approximate location", "Not collected"],
    ["Submitted at", lead.created_at],
  ];
  const html = `<div style="font-family:Arial,sans-serif;color:#17202a;max-width:640px"><h2>New Corner CoWorks enquiry</h2><p>A visitor has submitted an enquiry through the website.</p><table cellpadding="9" cellspacing="0" style="border-collapse:collapse;width:100%">${details.map(([key, value]) => `<tr><td style="border:1px solid #ddd;font-weight:bold;width:190px">${key}</td><td style="border:1px solid #ddd">${escapeHtml(String(value ?? ""))}</td></tr>`).join("")}</table></div>`;

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from, to: [to], subject: `New Corner CoWorks enquiry — ${lead.name}`,
      reply_to: String(lead.email), html,
    }),
  });
  if (!response.ok) throw new Error(`Email provider returned ${response.status}.`);
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;",
  })[char] || char);
}

async function sendWhatsAppTemplate(lead: Record<string, unknown>) {
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const adminNumber = process.env.WHATSAPP_ADMIN_NUMBER;
  const template = process.env.WHATSAPP_TEMPLATE_NAME;
  const language = process.env.WHATSAPP_TEMPLATE_LANGUAGE || "en";
  if (!token || !phoneId || !adminNumber || !template) throw new Error("WhatsApp integration is not configured.");

  const parameters = [
    lead.name, lead.phone, lead.email, lead.interest, lead.message || "—",
    "Not collected", "Not collected", lead.created_at,
  ].map((value) => ({ type: "text", text: String(value ?? "—").slice(0, 900) }));

  const response = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: adminNumber,
      type: "template",
      template: {
        name: template,
        language: { code: language },
        components: [{ type: "body", parameters }],
      },
    }),
  });
  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`WhatsApp provider returned ${response.status}: ${errorBody.slice(0, 300)}`);
  }
}

export async function POST(request: NextRequest) {
  try {
    const origin = request.headers.get("origin");
    if (origin && origin !== request.nextUrl.origin) {
      return NextResponse.json({ error: "This request could not be accepted." }, { status: 403, headers: { "Cache-Control": "no-store" } });
    }

    const body = await readJsonRequest(request, 16 * 1024);
    const parsed = enquirySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Please check the form details and try again." }, { status: 400, headers: { "Cache-Control": "no-store" } });
    }

    // Quietly accept bot submissions that fill the hidden honeypot field.
    if (parsed.data.website) return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });

    const createdAt = new Date().toISOString();

    const lead = {
      name: parsed.data.name,
      phone: parsed.data.phone,
      email: parsed.data.email,
      interest: parsed.data.interest,
      message: parsed.data.message,
      ip_address: null,
      ip_location: null,
      created_at: createdAt,
      consent: parsed.data.consent === "yes",
    };

    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!supabaseUrl || !supabaseKey) {
      console.error("Enquiry service configuration is incomplete.");
      return NextResponse.json({ error: "The enquiry service is temporarily unavailable. Please try again later." }, { status: 503, headers: { "Cache-Control": "no-store" } });
    }

    let supabaseHost: string;
    try {
      supabaseHost = new URL(supabaseUrl).hostname;
    } catch {
      console.error("SUPABASE_URL is invalid.");
      return NextResponse.json({ error: "The enquiry service is temporarily unavailable. Please try again later." }, { status: 503, headers: { "Cache-Control": "no-store" } });
    }
    if (supabaseHost === "supabase.com" || supabaseHost === "app.supabase.com") {
      console.error("SUPABASE_URL must be a Supabase project URL, not a dashboard URL.");
      return NextResponse.json({ error: "The enquiry service is temporarily unavailable. Please try again later." }, { status: 503, headers: { "Cache-Control": "no-store" } });
    }

    const supabase = createClient(supabaseUrl, supabaseKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error: dbError } = await supabase.from("enquiries").insert(lead);
    if (dbError) {
      console.error("Supabase insert failed:", dbError.message);
      if (dbError.message.toLowerCase().includes("invalid api key")) {
        return NextResponse.json({ error: "The enquiry service is temporarily unavailable. Please try again later." }, { status: 503, headers: { "Cache-Control": "no-store" } });
      }
      if (dbError.message.toLowerCase().includes("fetch failed")) {
        return NextResponse.json({ error: "The enquiry service is temporarily unavailable. Please try again later." }, { status: 503, headers: { "Cache-Control": "no-store" } });
      }
      return NextResponse.json({ error: "We couldn't save your enquiry right now. Please try again shortly." }, { status: 500, headers: { "Cache-Control": "no-store" } });
    }

    // Save first. Notification failures do not discard a lead already stored in the DB.
    const [emailResult, whatsappResult] = await Promise.allSettled([
      sendEmail(lead),
      sendWhatsAppTemplate(lead),
    ]);
    if (emailResult.status === "rejected") console.error("Email notification failed:", emailResult.reason);
    if (whatsappResult.status === "rejected") console.error("WhatsApp notification failed:", whatsappResult.reason);

    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof JsonRequestError) {
      return NextResponse.json({ error: error.message }, { status: error.status, headers: { "Cache-Control": "no-store" } });
    }
    console.error("Enquiry API error:", error);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
