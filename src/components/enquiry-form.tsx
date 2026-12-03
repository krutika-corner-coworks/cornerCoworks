"use client";

import { FormEvent, useState } from "react";
import { ArrowRight, CheckCircle2, LoaderCircle } from "lucide-react";

type FormState = "idle" | "loading" | "success" | "error";
type FieldName = "firstName" | "lastName" | "phone" | "phoneVerificationCode" | "email" | "verificationCode";
type OtpAction = "send" | "verify";

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? <p className="field-error" id={id} role="alert">{message}</p> : null;
}

export function EnquiryForm() {
  const [status, setStatus] = useState<FormState>("idle");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [phone, setPhone] = useState("");
  const [phoneVerificationCode, setPhoneVerificationCode] = useState("");
  const [phoneOtpSent, setPhoneOtpSent] = useState(false);
  const [verifiedPhone, setVerifiedPhone] = useState("");
  const [phoneOtpBusy, setPhoneOtpBusy] = useState<OtpAction | null>(null);
  const [phoneOtpMessage, setPhoneOtpMessage] = useState("");
  const [phoneOtpError, setPhoneOtpError] = useState(false);
  const [email, setEmail] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [verifiedEmail, setVerifiedEmail] = useState("");
  const [otpBusy, setOtpBusy] = useState<OtpAction | null>(null);
  const [otpMessage, setOtpMessage] = useState("");
  const [otpError, setOtpError] = useState(false);
  const normalizedPhone = `+91${phone}`;
  const isPhoneValid = /^[6-9]\d{9}$/.test(phone);
  const normalizedEmail = email.trim().toLowerCase();
  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail);

  function clearError(field: FieldName) {
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  function handleEmailChange(value: string) {
    setEmail(value);
    setOtpSent(false);
    setVerifiedEmail("");
    setVerificationCode("");
    setOtpMessage("");
    setOtpError(false);
    clearError("email");
    clearError("verificationCode");
  }

  function handlePhoneChange(value: string) {
    setPhone(value);
    setPhoneOtpSent(false);
    setVerifiedPhone("");
    setPhoneVerificationCode("");
    setPhoneOtpMessage("");
    setPhoneOtpError(false);
    clearError("phone");
    clearError("phoneVerificationCode");
  }

  async function handlePhoneOtp(action: OtpAction) {
    if (!isPhoneValid) {
      setErrors((current) => ({ ...current, phone: "Enter a valid 10-digit Indian mobile number." }));
      setPhoneOtpMessage("");
      document.querySelector<HTMLInputElement>('[name="phone"]')?.focus();
      return;
    }
    if (action === "verify" && !phoneOtpSent) {
      setPhoneOtpError(true);
      setPhoneOtpMessage("Send a WhatsApp verification code to this number first.");
      return;
    }
    if (action === "verify" && !/^\d{6}$/.test(phoneVerificationCode)) {
      setErrors((current) => ({ ...current, phoneVerificationCode: "Enter the 6-digit code from WhatsApp." }));
      return;
    }

    setPhoneOtpBusy(action);
    setPhoneOtpMessage("");
    setPhoneOtpError(false);
    try {
      const requestBody: { action: OtpAction; phone: string; code?: string } = {
        action,
        phone: normalizedPhone,
      };
      if (action === "verify") requestBody.code = phoneVerificationCode;

      const response = await fetch("/api/enquiries/verify-phone", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Phone verification failed. Please try again.");
      if (action === "send") {
        setPhoneOtpSent(true);
        setPhoneVerificationCode("");
        clearError("phone");
        clearError("phoneVerificationCode");
        setPhoneOtpMessage("A 6-digit verification code has been sent to WhatsApp.");
      } else {
        setVerifiedPhone(normalizedPhone);
        clearError("phone");
        clearError("phoneVerificationCode");
        setPhoneOtpMessage("Phone number verified.");
      }
    } catch (error) {
      setPhoneOtpError(true);
      setPhoneOtpMessage(error instanceof Error ? error.message : "Phone verification failed. Please try again.");
    } finally {
      setPhoneOtpBusy(null);
    }
  }

  async function handleOtp(action: OtpAction) {
    if (!isEmailValid) {
      setErrors((current) => ({ ...current, email: "Enter a valid email address." }));
      setOtpMessage("");
      document.getElementById("enquiry-email")?.focus();
      return;
    }
    if (action === "verify" && !otpSent) {
      setOtpError(true);
      setOtpMessage("Send a verification code to this email first.");
      return;
    }
    if (action === "verify" && !/^\d{6}$/.test(verificationCode)) {
      setErrors((current) => ({ ...current, verificationCode: "Enter the 6-digit code from your email." }));
      return;
    }

    setOtpBusy(action);
    setOtpMessage("");
    setOtpError(false);
    try {
      const requestBody: { action: OtpAction; email: string; code?: string } = {
        action,
        email: normalizedEmail,
      };
      if (action === "verify") requestBody.code = verificationCode;

      const response = await fetch("/api/enquiries/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Email verification failed. Please try again.");
      if (action === "send") {
        setOtpSent(true);
        setVerificationCode("");
        clearError("email");
        clearError("verificationCode");
        setOtpMessage("If this address can receive email, a 6-digit code has been sent.");
      } else {
        setVerifiedEmail(normalizedEmail);
        clearError("email");
        clearError("verificationCode");
        setOtpMessage("Email verified.");
      }
    } catch (error) {
      setOtpError(true);
      setOtpMessage(error instanceof Error ? error.message : "Email verification failed. Please try again.");
    } finally {
      setOtpBusy(null);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const firstName = String(formData.get("firstName") ?? "").trim().normalize("NFC");
    const lastName = String(formData.get("lastName") ?? "").trim().normalize("NFC");
    const phone = String(formData.get("phone") ?? "").trim();
    const normalizedPhone = `+91${phone}`;
    const normalizedEmail = String(formData.get("email") ?? "").trim().toLowerCase();
    const validationErrors: Partial<Record<FieldName, string>> = {};

    if (!/^\p{L}+$/u.test(firstName)) validationErrors.firstName = "Use letters only for your first name.";
    if (!/^\p{L}+$/u.test(lastName)) validationErrors.lastName = "Use letters only for your last name.";
    if (!/^[6-9]\d{9}$/.test(phone)) validationErrors.phone = "Enter a valid 10-digit Indian mobile number.";
    else if (verifiedPhone !== normalizedPhone) validationErrors.phone = "Verify your mobile number with the WhatsApp code we sent.";
    if (phoneOtpSent && verifiedPhone !== normalizedPhone && !/^\d{6}$/.test(phoneVerificationCode)) {
      validationErrors.phoneVerificationCode = "Enter the 6-digit code from WhatsApp.";
    }
    if (!normalizedEmail) validationErrors.email = "Enter your email address.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) validationErrors.email = "Enter a valid email address.";
    else if (verifiedEmail !== normalizedEmail) validationErrors.email = "Verify your email address with the code we sent.";
    if (otpSent && verifiedEmail !== normalizedEmail && !/^\d{6}$/.test(verificationCode)) {
      validationErrors.verificationCode = "Enter the 6-digit code from your email.";
    }
    setErrors(validationErrors);
    setMessage("");
    if (Object.keys(validationErrors).length) {
      const firstInvalid = Object.keys(validationErrors)[0] as FieldName;
      const focusField = firstInvalid === "phone" && phoneOtpSent && verifiedPhone !== normalizedPhone
        ? "phoneVerificationCode"
        : firstInvalid === "email" && otpSent && verifiedEmail !== normalizedEmail
          ? "verificationCode"
          : firstInvalid;
      form.querySelector<HTMLInputElement | HTMLSelectElement>(`[name="${focusField}"]`)?.focus();
      return;
    }

    setStatus("loading");
    const payload = Object.fromEntries(formData.entries());
    payload.name = `${firstName} ${lastName}`;
    payload.phone = `+91${phone}`;
    payload.email = normalizedEmail;
    delete payload.firstName;
    delete payload.lastName;

    try {
      const response = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.headers.get("content-type")?.includes("application/json")) {
        throw new Error("The enquiry service is temporarily unavailable. Please try again or contact the website administrator.");
      }
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "We couldn't submit your enquiry. Please try again.");
      setStatus("success");
      setMessage("Thank you. Your interest has been registered. Our team will be in touch.");
      form.reset();
      setPhone("");
      setPhoneVerificationCode("");
      setPhoneOtpSent(false);
      setVerifiedPhone("");
      setPhoneOtpMessage("");
      setEmail("");
      setVerificationCode("");
      setOtpSent(false);
      setVerifiedEmail("");
      setOtpMessage("");
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    }
  }

  return (
    <form className="enquiry-form" onSubmit={handleSubmit} noValidate>
      <label><span className="field-label">Your name <span className="required-asterisk">*</span></span><div className="name-fields"><div className="input-with-error"><input id="enquiry-name" name="firstName" placeholder="First name" autoComplete="given-name" required minLength={1} maxLength={50} aria-invalid={Boolean(errors.firstName)} aria-describedby={errors.firstName ? "first-name-error" : undefined} onChange={() => clearError("firstName")} /><FieldError id="first-name-error" message={errors.firstName} /></div><div className="input-with-error"><input name="lastName" placeholder="Last name" autoComplete="family-name" required minLength={1} maxLength={50} aria-invalid={Boolean(errors.lastName)} aria-describedby={errors.lastName ? "last-name-error" : undefined} onChange={() => clearError("lastName")} /><FieldError id="last-name-error" message={errors.lastName} /></div></div></label>
      <div className="form-row">
        <label>
          <span className="field-label">Mobile number <span className="required-asterisk">*</span></span>
          <div className="phone-field"><span className="phone-prefix" aria-label="India country code">+91</span><input name="phone" type="text" inputMode="numeric" pattern="[0-9]{10}" placeholder="98765 43210" autoComplete="tel-national" required minLength={10} maxLength={10} aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? "phone-error" : undefined} value={phone} disabled={Boolean(phoneOtpBusy) || status === "loading"} onChange={(event) => handlePhoneChange(event.currentTarget.value.replace(/\D/g, "").slice(0, 10))} /></div>
          <FieldError id="phone-error" message={errors.phone} />
          {isPhoneValid && (
            <button className="email-otp-button" type="button" onClick={() => void handlePhoneOtp("send")} disabled={Boolean(phoneOtpBusy) || status === "loading" || verifiedPhone === normalizedPhone}>
              {verifiedPhone === normalizedPhone ? "Number verified" : phoneOtpBusy === "send" ? "Sending code..." : phoneOtpSent ? "Resend WhatsApp code" : "Verify via WhatsApp"}
            </button>
          )}
          {phoneOtpSent && (
            <div className="otp-entry">
              <input id="enquiry-phone-verification-code" type="text" inputMode="numeric" autoComplete="one-time-code" placeholder="Enter 6-digit code" maxLength={6} aria-label="WhatsApp verification code" aria-invalid={Boolean(errors.phoneVerificationCode)} aria-describedby={errors.phoneVerificationCode ? "phone-verification-code-error" : undefined} value={phoneVerificationCode} disabled={Boolean(phoneOtpBusy) || status === "loading" || verifiedPhone === normalizedPhone} onChange={(event) => { setPhoneVerificationCode(event.currentTarget.value.replace(/\D/g, "").slice(0, 6)); clearError("phoneVerificationCode"); }} />
              <button type="button" onClick={() => void handlePhoneOtp("verify")} disabled={phoneVerificationCode.length !== 6 || Boolean(phoneOtpBusy) || status === "loading" || verifiedPhone === normalizedPhone}>
                {phoneOtpBusy === "verify" ? "Verifying..." : verifiedPhone === normalizedPhone ? "Verified" : "Verify"}
              </button>
            </div>
          )}
          <FieldError id="phone-verification-code-error" message={errors.phoneVerificationCode} />
          {phoneOtpMessage && <p className={phoneOtpError ? "field-error" : "field-hint"} role={phoneOtpError ? "alert" : "status"}>{phoneOtpMessage}</p>}
        </label>
        <label className="email-verification-field">
          <span className="field-label">Your E-mail Address <span className="required-asterisk">*</span></span>
          <input id="enquiry-email" name="email" type="email" placeholder="you@company.com" autoComplete="email" required maxLength={254} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? "email-error" : undefined} value={email} disabled={Boolean(otpBusy) || status === "loading"} onChange={(event) => handleEmailChange(event.currentTarget.value)} />
          <FieldError id="email-error" message={errors.email} />
          {isEmailValid && (
            <button className="email-otp-button" type="button" onClick={() => void handleOtp("send")} disabled={Boolean(otpBusy) || status === "loading" || verifiedEmail === normalizedEmail}>
              {verifiedEmail === normalizedEmail ? "Email verified" : otpBusy === "send" ? "Sending code..." : otpSent ? "Resend code" : "Send verification code"}
            </button>
          )}
          {otpSent && (
            <>
              <div className="otp-entry">
                <input id="enquiry-verification-code" name="verificationCode" type="text" inputMode="numeric" autoComplete="one-time-code" placeholder="Enter 6-digit code" maxLength={6} aria-label="Email verification code" aria-invalid={Boolean(errors.verificationCode)} aria-describedby={errors.verificationCode ? "verification-code-error" : undefined} value={verificationCode} disabled={Boolean(otpBusy) || status === "loading" || verifiedEmail === email.trim().toLowerCase()} onChange={(event) => { setVerificationCode(event.currentTarget.value.replace(/\D/g, "").slice(0, 6)); clearError("verificationCode"); }} />
                <button type="button" onClick={() => void handleOtp("verify")} disabled={verificationCode.length !== 6 || Boolean(otpBusy) || status === "loading" || verifiedEmail === email.trim().toLowerCase()}>
                  {otpBusy === "verify" ? "Verifying..." : verifiedEmail === email.trim().toLowerCase() ? "Verified" : "Verify"}
                </button>
              </div>
              <FieldError id="verification-code-error" message={errors.verificationCode} />
            </>
          )}
          {otpMessage && <p className={otpError ? "field-error" : "field-hint"} role={otpError ? "alert" : "status"}>{otpMessage}</p>}
        </label>
      </div>
      {/* <label><span className="field-label">I am interested in <span className="required-asterisk">*</span></span>
        <select name="interest" required defaultValue="" aria-invalid={Boolean(errors.interest)} aria-describedby={errors.interest ? "interest-error" : undefined} onChange={() => clearError("interest")}>
          <option value="" disabled>Select your interest</option>
          <option value="Subscription Plans">Subscription Plans</option>
          <option value="NewsLetter">NewsLetter</option>
          <option value="Office space">Office space</option>
        </select>
        <FieldError id="interest-error" message={errors.interest} />
      </label> */}
      {/* <label>Leave Your Message <small>(Optional)</small><textarea name="message" placeholder="Tell us a little about what you are looking for..." rows={4} maxLength={1500} /></label> */}
      <div className="consent-row newsletter-consent">
        <input id="newsletter-consent" type="checkbox" name="newsletterConsent" value="yes" />
        <label htmlFor="newsletter-consent">I’d like to receive the Corner CoWorks newsletter and occasional updates. I can unsubscribe at any time.</label>
      </div>
      {/* <div className="consent-field"><div className="consent-row"><input type="checkbox" id="consent" name="consent" value="yes" required aria-invalid={Boolean(errors.consent)} aria-describedby={errors.consent ? "consent-error" : undefined} onChange={() => clearError("consent")} /><label htmlFor="consent">I agree to be contacted about this project and accept the privacy notice.</label></div><FieldError id="consent-error" message={errors.consent} /></div>
      <div className="honeypot" aria-hidden="true"><label>Leave this field empty<input name="website" tabIndex={-1} autoComplete="off" /></label></div> */}
      <button
        className="button button-submit"
        type="submit"
        disabled={status === "loading" || !isPhoneValid || verifiedPhone !== normalizedPhone || !isEmailValid || verifiedEmail !== normalizedEmail}
      >
        {status === "loading" ? <>Submitting <LoaderCircle className="spin" size={17} /></> : <>Know more about Corner CoWorks<ArrowRight size={17} /></>}
      </button>
      {message && <div className={`form-message ${status}`} role="status">{status === "success" && <CheckCircle2 size={18} />}{message}</div>}
      <p className="form-privacy">Your information is kept confidential and used only to respond to your enquiry.</p>
    </form>
  );
}
