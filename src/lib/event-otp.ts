import { createHmac, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

export const eventCampaignSlugs = ["aws-bhopal", "launch-week"] as const;

export function createEventOtpSupabase() {
  const url = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) {
    throw new Error("Supabase server configuration is missing.");
  }

  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function hashEventOtp(campaignSlug: string, email: string, code: string) {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) throw new Error("OTP hashing configuration is missing.");
  return createHmac("sha256", secret).update(`${campaignSlug}:${email}:${code}`).digest("hex");
}

export function eventOtpMatches(expectedHash: string, campaignSlug: string, email: string, code: string) {
  const expected = Buffer.from(expectedHash, "hex");
  const actual = Buffer.from(hashEventOtp(campaignSlug, email, code), "hex");
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export async function sendEventOtpEmail(email: string, code: string) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) throw new Error("Resend email configuration is missing.");

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [email],
      subject: "Your Corner Coworks verification code",
      text: `Your Corner Coworks verification code is ${code}. It expires in 5 minutes.`,
      html: `<div style="font-family:Arial,sans-serif;color:#17202a"><p>Your Corner Coworks verification code is:</p><p style="font-size:28px;font-weight:bold;letter-spacing:6px">${code}</p><p>It expires in 5 minutes. If you did not request this code, you can ignore this email.</p></div>`,
    }),
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) throw new Error(`Resend returned status ${response.status}.`);
}
