import { randomInt } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  createEventOtpSupabase,
  eventCampaignSlugs,
  hashEventOtp,
  sendEventOtpEmail,
} from "@/lib/event-otp";

export const runtime = "nodejs";

const requestSchema = z.object({
  campaignSlug: z.enum(eventCampaignSlugs),
  email: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
});

export async function POST(request: NextRequest) {
  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a valid email address and event." }, { status: 400 });
  }

  const { campaignSlug, email } = parsed.data;
  const now = new Date();
  try {
    const supabase = createEventOtpSupabase();
    const { data: existing, error: lookupError } = await supabase
      .from("event_otp_challenges")
      .select("id, expires_at, last_sent_at, send_count")
      .eq("campaign_slug", campaignSlug)
      .eq("email", email)
      .maybeSingle();

    if (lookupError) throw lookupError;

    const elapsedSinceSend = existing ? now.getTime() - Date.parse(existing.last_sent_at) : Infinity;
    if (elapsedSinceSend < 30000) {
      const seconds = Math.ceil((30000 - elapsedSinceSend) / 1000);
      return NextResponse.json({ error: `Please wait ${seconds} seconds before requesting another code.` }, { status: 429 });
    }

    const challengeIsActive = existing && Date.parse(existing.expires_at) > now.getTime();
    if (challengeIsActive && existing.send_count >= 4) {
      return NextResponse.json({ error: "You have reached the code resend limit. Please try again in 5 minutes." }, { status: 429 });
    }

    const code = String(randomInt(0, 1000000)).padStart(6, "0");
    const { data: challenge, error: saveError } = await supabase
      .from("event_otp_challenges")
      .upsert({
        campaign_slug: campaignSlug,
        email,
        otp_hash: hashEventOtp(campaignSlug, email, code),
        created_at: now.toISOString(),
        expires_at: new Date(now.getTime() + 5 * 60 * 1000).toISOString(),
        last_sent_at: now.toISOString(),
        sent_at: null,
        send_count: challengeIsActive ? existing.send_count + 1 : 1,
        attempts: 0,
        verified_at: null,
      }, { onConflict: "campaign_slug,email" })
      .select("id")
      .single();

    if (saveError) throw saveError;

    try {
      await sendEventOtpEmail(email, code);
    } catch (error) {
      console.error("Event OTP email delivery failed:", error);
      return NextResponse.json({ error: "We couldn't send the verification email. Please try again." }, { status: 502 });
    }

    const { error: sentError } = await supabase
      .from("event_otp_challenges")
      .update({ sent_at: new Date().toISOString() })
      .eq("id", challenge.id);
    if (sentError) throw sentError;

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Event OTP request failed:", error);
    return NextResponse.json(
      { error: "Email verification is temporarily unavailable. Please try again later." },
      { status: 503 },
    );
  }
}
