import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

export const runtime = "nodejs";

const requestSchema = z.object({
  action: z.enum(["send", "verify"]),
  email: z.email().max(254).transform((value) => value.trim().toLowerCase()),
  code: z.string().optional(),
}).refine((value) => value.action !== "verify" || /^\d{6}$/.test(value.code ?? ""), {
  path: ["code"],
  message: "A 6-digit verification code is required.",
});

const codeLifetimeMs = 10 * 60_000;

class EmailConfigurationError extends Error {}

class EmailProviderError extends Error {
  constructor(readonly status: number) {
    super("Email provider rejected the verification email.");
  }
}

function getSupabaseClient() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase server configuration is missing.");
  return {
    client: createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }),
    key,
  };
}

function hashCode(key: string, email: string, code: string) {
  return createHmac("sha256", key).update(`${email}:${code}`).digest("hex");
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
    ? "Email verification database is not set up. Run the latest supabase/schema.sql in the Supabase SQL Editor."
    : "Email verification is temporarily unavailable. Please try again later.";
}

function validateEmailConfiguration() {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey?.startsWith("re_") || !from) {
    throw new EmailConfigurationError("Set RESEND_API_KEY to a valid Resend API key (starts with re_) and configure EMAIL_FROM with a verified sender.");
  }
}

async function sendVerificationEmail(email: string, code: string) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  validateEmailConfiguration();

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: [email],
      subject: "Your Corner CoWorks verification code",
      text: `Your Corner CoWorks email verification code is ${code}. It expires in 10 minutes.`,
      html: `<p>Your Corner CoWorks email verification code is:</p><p style="font-size:28px;font-weight:bold;letter-spacing:6px">${code}</p><p>This code expires in 10 minutes. If you did not request it, you can ignore this email.</p>`,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    console.error("Email OTP delivery failed with provider status:", response.status);
    throw new EmailProviderError(response.status);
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
    return NextResponse.json({ error: "Enter a valid email address and verification code." }, { status: 400 });
  }

  let supabase: ReturnType<typeof getSupabaseClient>["client"];
  let secret: string;
  try {
    const config = getSupabaseClient();
    supabase = config.client;
    secret = config.key;
  } catch (error) {
    console.error("Email OTP configuration error:", error);
    return NextResponse.json({ error: "Email verification is not configured yet. Please contact the website administrator." }, { status: 503 });
  }

  const { email, action, code } = parsed.data;

  try {
    if (action === "send") {
      try {
        validateEmailConfiguration();
      } catch (error) {
        if (error instanceof EmailConfigurationError) {
          return NextResponse.json({ error: error.message }, { status: 503 });
        }
        throw error;
      }

      const now = Date.now();
      const otp = randomInt(0, 1_000_000).toString().padStart(6, "0");
      const expiresAt = new Date(now + codeLifetimeMs).toISOString();
      const { data: sendStatus, error: reserveError } = await supabase.rpc("reserve_enquiry_email_otp_send", {
        p_email: email,
        p_code_hash: hashCode(secret, email, otp),
        p_expires_at: expiresAt,
      });
      let result = sendStatus;
      if (reserveError) {
        if (!isMissingRpc(reserveError)) throw reserveError;
        const { data: existing, error: lookupError } = await supabase
          .from("enquiry_email_verifications")
          .select("sent_at,send_window_started_at,send_count")
          .eq("email", email)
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
          .from("enquiry_email_verifications")
          .upsert({
            email,
            code_hash: hashCode(secret, email, otp),
            expires_at: expiresAt,
            sent_at: new Date(now).toISOString(),
            attempts: 0,
            verified_at: null,
            send_window_started_at: withinWindow ? new Date(oldWindowStart).toISOString() : new Date(now).toISOString(),
            send_count: sendCount + 1,
          }, { onConflict: "email" });
        if (saveError) throw saveError;
        result = "sent";
      }
      if (result === "cooldown") {
        return NextResponse.json({ error: "Please wait a minute before requesting another code." }, { status: 429 });
      }
      if (result === "limit") {
        return NextResponse.json({ error: "Too many codes requested. Please try again in an hour." }, { status: 429 });
      }
      if (result !== "sent") throw new Error("Unexpected email OTP rate-limit response.");

      try {
        await sendVerificationEmail(email, otp);
      } catch (error) {
        if (error instanceof EmailConfigurationError) {
          return NextResponse.json({ error: error.message }, { status: 503 });
        }
        if (error instanceof EmailProviderError && error.status === 401) {
          return NextResponse.json({ error: "Resend rejected the API key. Add a valid Resend API key and restart the app." }, { status: 502 });
        }
        if (error instanceof EmailProviderError && (error.status === 403 || error.status === 422)) {
          return NextResponse.json({ error: "Resend rejected the sender or API permission. Verify EMAIL_FROM and the sending domain in Resend." }, { status: 502 });
        }
        return NextResponse.json({ error: "We couldn't send a verification code right now. Please try again in a minute." }, { status: 502 });
      }

      return NextResponse.json({ ok: true });
    }

    if (!code) return NextResponse.json({ error: "Enter the 6-digit code from your email." }, { status: 400 });
    const { data: verifyStatus, error: verifyError } = await supabase.rpc("verify_enquiry_email_otp", {
      p_email: email,
      p_code_hash: hashCode(secret, email, code),
    });
    let result = verifyStatus;
    if (verifyError) {
      if (!isMissingRpc(verifyError)) throw verifyError;
      const { data: verification, error: lookupError } = await supabase
        .from("enquiry_email_verifications")
        .select("code_hash,expires_at,attempts,verified_at")
        .eq("email", email)
        .maybeSingle();
      if (lookupError) throw lookupError;
      if (!verification || new Date(verification.expires_at).getTime() <= Date.now()) {
        result = "expired";
      } else if (verification.verified_at) {
        result = "verified";
      } else if (verification.attempts >= 5) {
        result = "locked";
      } else {
        const expectedHash = Buffer.from(hashCode(secret, email, code), "hex");
        const storedHash = Buffer.from(verification.code_hash, "hex");
        const codeIsValid = storedHash.length === expectedHash.length && timingSafeEqual(storedHash, expectedHash);
        if (!codeIsValid) {
          const { error: attemptsError } = await supabase
            .from("enquiry_email_verifications")
            .update({ attempts: verification.attempts + 1 })
            .eq("email", email)
            .is("verified_at", null);
          if (attemptsError) throw attemptsError;
          result = "invalid";
        } else {
          const { error: updateError } = await supabase
            .from("enquiry_email_verifications")
            .update({ verified_at: new Date().toISOString() })
            .eq("email", email)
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
    if (result !== "verified") throw new Error("Unexpected email OTP verification response.");

    return NextResponse.json({ ok: true, verified: true });
  } catch (error) {
    console.error("Email verification request failed:", error);
    return NextResponse.json({ error: getSetupErrorMessage(error) }, { status: 503 });
  }
}
