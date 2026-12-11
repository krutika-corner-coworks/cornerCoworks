import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { JsonRequestError, readJsonRequest } from "@/lib/read-json-request";

export const runtime = "nodejs";
const allowedStatuses = ["New", "Contacted", "Qualified", "Closed"] as const;
const updateSchema = z.object({
  id: z.number().int().positive().safe(),
  status: z.enum(allowedStatuses),
}).strict();

function privateJson(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store, max-age=0" } });
}

function getAdminClient() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase server configuration is missing.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

async function authorize(request: NextRequest) {
  const authorization = request.headers.get("authorization");
  const token = authorization?.match(/^Bearer ([^\s]+)$/i)?.[1];
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!token || !adminEmail) return false;
  const supabase = getAdminClient();
  const { data, error } = await supabase.auth.getUser(token);
  return !error && data.user?.email?.toLowerCase() === adminEmail;
}

export async function GET(request: NextRequest) {
  try {
    if (!(await authorize(request))) return privateJson({ error: "You are not authorised to view enquiries." }, 401);
    const supabase = getAdminClient();
    const { data, error } = await supabase.from("enquiries").select("id,name,phone,email,interest,message,ip_location,created_at,status").order("created_at", { ascending: false }).limit(500);
    if (error) throw error;
    return privateJson({ enquiries: data ?? [] });
  } catch (error) {
    console.error("Admin enquiries GET failed:", error);
    return privateJson({ error: "Unable to load enquiries." }, 500);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    if (!(await authorize(request))) return privateJson({ error: "You are not authorised to update enquiries." }, 401);
    const body = await readJsonRequest(request, 2 * 1024);
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return privateJson({ error: "A valid enquiry ID and status are required." }, 400);
    }
    const supabase = getAdminClient();
    const { error } = await supabase.from("enquiries").update({ status: parsed.data.status }).eq("id", parsed.data.id);
    if (error) throw error;
    return privateJson({ ok: true });
  } catch (error) {
    if (error instanceof JsonRequestError) return privateJson({ error: error.message }, error.status);
    console.error("Admin enquiries PATCH failed:", error);
    return privateJson({ error: "Unable to update this enquiry." }, 500);
  }
}
