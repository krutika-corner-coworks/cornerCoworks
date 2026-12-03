import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

export const runtime = "nodejs";

const requestSchema = z.object({
  action: z.enum(["send", "verify"]),
  phone: z.string().regex(/^\+91[6-9]\d{9}$/),
  code: z.string().optional(),
}).refine((value) => value.action !== "verify" || /^\d{6}$/.test(value.code ?? ""), {
  path: ["code"],
  message: "A 6-digit verification code is required.",
});

const codeLifetimeMs = 10 * 60_000;

class WhatsAppConfigurationError extends Error {}

function getSupabaseClient() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase server configuration is missing.");
  return {
    client: createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }),
    key,
  };
}

function hashCode(key: string, phone: string, code: string) {
  return createHmac("sha256", key).update(`${phone}:${code}`).digest("hex");
}

function getErrorCode(error: unknown) {
  if (typeof error === "object" && error !== null && "code" in error && typeof error.code === "string") {
    return error.code;
  }
  return "";
}

function isMissingRpc(error: unknown) {
  return getErrorCode(error) === "PGRST202";
}

function getSetupErrorMessage(error: unknown) {
  return ["PGRST204", "PGRST205", "42P01", "42703"].includes(getErrorCode(error))
    ? "Phone verification database is not set up. Run the latest supabase/schema.sql in the Supabase SQL Editor."
    : "Phone verification is temporarily unavailable. Please try again later.";
}

function validateWhatsAppConfiguration() {
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const template = process.env.WHATSAPP_OTP_TEMPLATE_NAME;
  if (!token || !phoneId || !template) {
    throw new WhatsAppConfigurationError(
      "Set WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID, and WHATSAPP_OTP_TEMPLATE_NAME to enable phone verification.",
    );
  }
}

async function sendWhatsAppCode(phone: string, code: string) {
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const template = process.env.WHATSAPP_OTP_TEMPLATE_NAME;
  const language = process.env.WHATSAPP_OTP_TEMPLATE_LANGUAGE || "en_US";
  validateWhatsAppConfiguration();

  const response = await fetch(`https://graph.facebook.com/v27.0/${phoneId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: phone.replace(/\D/g, ""),
      type: "template",
      template: {
        name: template,
        language: { code: language },
        components: [
          { type: "body", parameters: [{ type: "text", text: code }] },
          {
            type: "button",
            sub_type: "url",
            index: "0",
            parameters: [{ type: "text", text: code }],
          },
        ],
      },
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    console.error("WhatsApp OTP delivery failed with provider status:", response.status);
    throw new Error("WhatsApp rejected the verification message.");
  }
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a valid Indian mobile number and verification code." }, { status: 400 });
  }

  let supabase: ReturnType<typeof getSupabaseClient>["client"];
  let secret: string;
  try {
    const config = getSupabaseClient();
    supabase = config.client;
    secret = config.key;
  } catch (error) {
    console.error("Phone OTP configuration error:", error);
    return NextResponse.json({ error: "Phone verification is not configured yet. Please contact the website administrator." }, { status: 503 });
  }

  const { phone, action, code } = parsed.data;

  try {
    if (action === "send") {
      try {
        validateWhatsAppConfiguration();
      } catch (error) {
        if (error instanceof WhatsAppConfigurationError) {
          return NextResponse.json({ error: error.message }, { status: 503 });
        }
        throw error;
      }

      const now = Date.now();
      const otp = randomInt(0, 1_000_000).toString().padStart(6, "0");
      const expiresAt = new Date(now + codeLifetimeMs).toISOString();
      const { data: sendStatus, error: reserveError } = await supabase.rpc("reserve_enquiry_phone_otp_send", {
        p_phone: phone,
        p_code_hash: hashCode(secret, phone, otp),
        p_expires_at: expiresAt,
      });
      let result = sendStatus;
      if (reserveError) {
        if (!isMissingRpc(reserveError)) throw reserveError;
        const { data: existing, error: lookupError } = await supabase
          .from("enquiry_phone_verifications")
          .select("sent_at,send_window_started_at,send_count")
          .eq("phone", phone)
          .maybeSingle();
        if (lookupError) throw lookupError;

        const sentAt = existing?.sent_at ? new Date(existing.sent_at).getTime() : 0;
        if (sentAt && now - sentAt < 60_000) {
          return NextResponse.json({ error: "Please wait a minute before requesting another code." }, { status: 429 });
        }
        const oldWindowStart = existing?.send_window_started_at
          ? new Date(existing.send_window_started_at).getTime()
          : 0;
        const withinWindow = oldWindowStart > 0 && now - oldWindowStart < 60 * 60_000;
        const sendCount = withinWindow ? Number(existing?.send_count ?? 0) : 0;
        if (sendCount >= 5) {
          return NextResponse.json({ error: "Too many codes requested. Please try again in an hour." }, { status: 429 });
        }

        const { error: saveError } = await supabase
          .from("enquiry_phone_verifications")
          .upsert({
            phone,
            code_hash: hashCode(secret, phone, otp),
            expires_at: expiresAt,
            sent_at: new Date(now).toISOString(),
            attempts: 0,
            verified_at: null,
            send_window_started_at: withinWindow ? new Date(oldWindowStart).toISOString() : new Date(now).toISOString(),
            send_count: sendCount + 1,
          }, { onConflict: "phone" });
        if (saveError) throw saveError;
        result = "sent";
      }
      if (result === "cooldown") {
        return NextResponse.json({ error: "Please wait a minute before requesting another code." }, { status: 429 });
      }
      if (result === "limit") {
        return NextResponse.json({ error: "Too many codes requested. Please try again in an hour." }, { status: 429 });
      }
      if (result !== "sent") throw new Error("Unexpected phone OTP rate-limit response.");

      try {
        await sendWhatsAppCode(phone, otp);
      } catch (error) {
        if (error instanceof WhatsAppConfigurationError) {
          return NextResponse.json({ error: error.message }, { status: 503 });
        }
        return NextResponse.json({
          error: "We couldn't send a WhatsApp verification code. Check that the authentication template is approved and try again.",
        }, { status: 502 });
      }

      return NextResponse.json({ ok: true });
    }

    if (!code) return NextResponse.json({ error: "Enter the 6-digit code from WhatsApp." }, { status: 400 });
    const { data: verifyStatus, error: verifyError } = await supabase.rpc("verify_enquiry_phone_otp", {
      p_phone: phone,
      p_code_hash: hashCode(secret, phone, code),
    });
    let result = verifyStatus;
    if (verifyError) {
      if (!isMissingRpc(verifyError)) throw verifyError;
      const { data: verification, error: lookupError } = await supabase
        .from("enquiry_phone_verifications")
        .select("code_hash,expires_at,attempts,verified_at")
        .eq("phone", phone)
        .maybeSingle();
      if (lookupError) throw lookupError;
      if (!verification || new Date(verification.expires_at).getTime() <= Date.now()) {
        result = "expired";
      } else if (verification.verified_at) {
        result = "verified";
      } else if (verification.attempts >= 5) {
        result = "locked";
      } else {
        const expectedHash = Buffer.from(hashCode(secret, phone, code), "hex");
        const storedHash = Buffer.from(verification.code_hash, "hex");
        const codeIsValid = storedHash.length === expectedHash.length && timingSafeEqual(storedHash, expectedHash);
        if (!codeIsValid) {
          const { error: attemptsError } = await supabase
            .from("enquiry_phone_verifications")
            .update({ attempts: verification.attempts + 1 })
            .eq("phone", phone)
            .is("verified_at", null);
          if (attemptsError) throw attemptsError;
          result = "invalid";
        } else {
          const { error: updateError } = await supabase
            .from("enquiry_phone_verifications")
            .update({ verified_at: new Date().toISOString() })
            .eq("phone", phone)
            .is("verified_at", null);
          if (updateError) throw updateError;
          result = "verified";
        }
      }
    }
    if (result === "expired") {
      return NextResponse.json({ error: "That code has expired. Request a new one." }, { status: 400 });
    }
    if (result === "locked") {
      return NextResponse.json({ error: "Too many incorrect attempts. Request a new code." }, { status: 429 });
    }
    if (result === "invalid") {
      return NextResponse.json({ error: "That code is incorrect. Check it and try again." }, { status: 400 });
    }
    if (result !== "verified") throw new Error("Unexpected phone OTP verification response.");

    return NextResponse.json({ ok: true, verified: true });
  } catch (error) {
    console.error("Phone verification request failed:", error);
    return NextResponse.json({ error: getSetupErrorMessage(error) }, { status: 503 });
  }
}
