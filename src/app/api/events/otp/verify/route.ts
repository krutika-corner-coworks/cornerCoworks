import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  createEventOtpSupabase,
  eventCampaignSlugs,
  eventOtpMatches,
} from "@/lib/event-otp";

export const runtime = "nodejs";

const verifySchema = z.object({
  campaignSlug: z.enum(eventCampaignSlugs),
  email: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
  code: z.string().regex(/^\d{6}$/),
});

export async function POST(request: NextRequest) {
  const parsed = verifySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter the 6-digit code from your email." }, { status: 400 });
  }

  const { campaignSlug, email, code } = parsed.data;
  try {
    const supabase = createEventOtpSupabase();
    const { data: challenge, error: lookupError } = await supabase
      .from("event_otp_challenges")
      .select("id, otp_hash, expires_at, sent_at, attempts, verified_at")
      .eq("campaign_slug", campaignSlug)
      .eq("email", email)
      .maybeSingle();

    if (lookupError) throw lookupError;
    if (!challenge || !challenge.sent_at) {
      return NextResponse.json({ error: "Request a new verification code and try again." }, { status: 400 });
    }
    if (Date.parse(challenge.expires_at) <= Date.now()) {
      return NextResponse.json({ error: "Your code has expired. Request a new one." }, { status: 400 });
    }
    if (challenge.verified_at) {
      return NextResponse.json({ error: "This code has already been used. Request a new one if needed." }, { status: 409 });
    }
    if (challenge.attempts >= 5) {
      return NextResponse.json({ error: "Too many incorrect attempts. Request a new code." }, { status: 429 });
    }

    if (!eventOtpMatches(challenge.otp_hash, campaignSlug, email, code)) {
      const attempts = challenge.attempts + 1;
      const { error: attemptError } = await supabase
        .from("event_otp_challenges")
        .update({ attempts })
        .eq("id", challenge.id)
        .is("verified_at", null);
      if (attemptError) throw attemptError;
      return NextResponse.json(
        { error: attempts >= 5 ? "Too many incorrect attempts. Request a new code." : "That code is not correct. Please try again." },
        { status: attempts >= 5 ? 429 : 400 },
      );
    }

    const { data: verified, error: verifyError } = await supabase
      .from("event_otp_challenges")
      .update({ verified_at: new Date().toISOString() })
      .eq("id", challenge.id)
      .is("verified_at", null)
      .select("id")
      .maybeSingle();

    if (verifyError) throw verifyError;
    if (!verified) {
      return NextResponse.json({ error: "This code has already been used. Request a new one if needed." }, { status: 409 });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Event OTP verification failed:", error);
    return NextResponse.json(
      { error: "We couldn't verify the code right now. Please try again." },
      { status: 503 },
    );
  }
}
