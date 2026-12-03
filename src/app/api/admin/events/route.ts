import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

export const runtime = "nodejs";

const eventSchema = z.object({
  title: z.string().trim().min(1).max(150),
  startsAt: z.iso.datetime(),
  location: z.string().trim().max(250).optional().default(""),
  link: z.string().trim().url().max(2048).refine((value) => {
    try {
      return ["http:", "https:"].includes(new URL(value).protocol);
    } catch {
      return false;
    }
  }, "Event links must use http or https."),
});
const eventStatusSchema = z.enum(["New", "Activated", "Closed"]);

function getAdminClient() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase server configuration is missing.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

async function authorize(request: NextRequest) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!token || !adminEmail) return false;
  const { data, error } = await getAdminClient().auth.getUser(token);
  return !error && data.user?.email?.toLowerCase() === adminEmail;
}

function isMissingEventsTable(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error
    && ["42P01", "PGRST205"].includes(String(error.code));
}

function databaseErrorResponse(error: unknown, action: string) {
  console.error(`Admin events ${action} failed:`, error);
  const message = isMissingEventsTable(error)
    ? "The events table is missing. Run supabase/schema.sql in the Supabase SQL Editor."
    : `Unable to ${action} events. Check your database setup.`;
  return NextResponse.json({ error: message }, { status: 500 });
}

export async function GET(request: NextRequest) {
  try {
    if (!(await authorize(request))) return NextResponse.json({ error: "You are not authorised to view events." }, { status: 401 });
    const { data, error } = await getAdminClient()
      .from("events")
      .select("id,title,starts_at,location,link,status,created_at")
      .order("starts_at", { ascending: true })
      .order("created_at", { ascending: false });
    if (error) throw error;
    return NextResponse.json({ events: data ?? [] }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return databaseErrorResponse(error, "load");
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!(await authorize(request))) return NextResponse.json({ error: "You are not authorised to add events." }, { status: 401 });
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Provide valid event details." }, { status: 400 });
    }
    const parsed = eventSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Provide an event name, valid date, and http(s) event link." }, { status: 400 });

    const { data, error } = await getAdminClient()
      .from("events")
      .insert({
        title: parsed.data.title,
        starts_at: parsed.data.startsAt,
        location: parsed.data.location,
        link: parsed.data.link,
        status: "New",
      })
      .select("id,title,starts_at,location,link,status,created_at")
      .single();
    if (error) throw error;
    return NextResponse.json({ event: data }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return databaseErrorResponse(error, "add");
  }
}

export async function PATCH(request: NextRequest) {
  try {
    if (!(await authorize(request))) return NextResponse.json({ error: "You are not authorised to update events." }, { status: 401 });
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Provide a valid event ID and status." }, { status: 400 });
    }
    const parsed = z.object({
      id: z.number().int().positive(),
      status: eventStatusSchema,
    }).safeParse(body);
    if (!parsed.success || !Number.isSafeInteger(parsed.data?.id)) {
      return NextResponse.json({ error: "Provide a valid event ID and status." }, { status: 400 });
    }

    const { data, error } = await getAdminClient()
      .from("events")
      .update({ status: parsed.data.status })
      .eq("id", parsed.data.id)
      .select("id,title,starts_at,location,link,status,created_at")
      .maybeSingle();
    if (error) throw error;
    if (!data) return NextResponse.json({ error: "Event not found." }, { status: 404 });
    return NextResponse.json({ event: data }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return databaseErrorResponse(error, "update");
  }
}
