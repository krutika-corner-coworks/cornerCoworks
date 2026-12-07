"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type FormEvent } from "react";
import styles from "./event-coupon.module.css";

export type Campaign = {
  slug: string;
  prefix: string;
  partner: string;
  badge: string;
  headline: string;
  sub: string;
  date: string;
  venue: string;
  value: string;
  offer: string;
  valid: string;
  aboutTitle: string;
  aboutText: string;
  aboutPoints: string[];
  partnerLink: string;
  partnerLinkText: string;
  terms: string;
};

type FormValues = {
  name: string;
  phone: string;
  email: string;
  profession: string;
  company: string;
  role: string;
  workplace: string;
  uses: string[];
  start: string;
  experience: string;
  teamSize: string;
  channel: string;
  consent: boolean;
};

type DemoClaim = {
  email: string;
  phone: string;
  channel: string;
  code: string;
};

const EMPTY_FORM: FormValues = {
  name: "",
  phone: "",
  email: "",
  profession: "",
  company: "",
  role: "",
  workplace: "",
  uses: [],
  start: "",
  experience: "",
  teamSize: "Just me",
  channel: "",
  consent: false,
};

const SAFE_CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

const professions = ["Student", "Working professional", "Freelancer", "Founder", "Business owner", "Other"];
const workplaces = ["Home", "Office", "Cafe", "Coworking", "College"];
const useCases = ["Day pass", "Hourly cabin", "Fixed desk", "Registered office", "Meeting room", "Events"];
const startOptions = ["This month", "In 1 to 3 months", "Just exploring"];
const experienceOptions = ["Still studying", "0 to 2", "3 to 5", "6 to 10", "10+"];

function isDemoClaim(value: unknown): value is DemoClaim {
  return typeof value === "object" && value !== null &&
    "email" in value && typeof value.email === "string" &&
    "phone" in value && typeof value.phone === "string" &&
    "channel" in value && typeof value.channel === "string" &&
    "code" in value && typeof value.code === "string";
}

function getDemoClaims(storageKey: string): DemoClaim[] {
  const raw = window.sessionStorage.getItem(storageKey);
  if (!raw) return [];
  const claims: unknown = JSON.parse(raw);
  if (!Array.isArray(claims) || !claims.every(isDemoClaim)) {
    throw new Error("Stored demo claims are invalid.");
  }
  return claims;
}

const normalizePhone = (phone: string) => phone.replace(/\D/g, "");

async function postEventOtp(
  endpoint: "/api/events/otp/request" | "/api/events/otp/verify",
  payload: { campaignSlug: string; email: string; code?: string },
) {
  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error("Couldn't reach the verification service. Check your connection and retry.");
  }

  let responseBody: unknown;
  try {
    responseBody = await response.json();
  } catch {
    responseBody = null;
  }

  if (!response.ok) {
    const message = typeof responseBody === "object" && responseBody !== null &&
      "error" in responseBody && typeof responseBody.error === "string"
      ? responseBody.error
      : "The verification request failed. Please try again.";
    throw new Error(message);
  }
}

export function EventCouponPage({
  campaign, isClosed, simulateError,
}: {
  campaign: Campaign;
  isClosed: boolean;
  simulateError: boolean;
}) {
  const [values, setValues] = useState<FormValues>(EMPTY_FORM);
  const [screen, setScreen] = useState<"form" | "otp" | "success" | "claimed">("form");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [couponCode, setCouponCode] = useState("");
  const [claimedCoupon, setClaimedCoupon] = useState("");
  const [error, setError] = useState("");
  const [retryRequired, setRetryRequired] = useState(false);
  const [waitlistJoined, setWaitlistJoined] = useState(false);
  const [resendCountdown, setResendCountdown] = useState(0);
  const [resendCount, setResendCount] = useState(0);
  const [simulateNextError, setSimulateNextError] = useState(simulateError);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const otpInputs = useRef<Array<HTMLInputElement | null>>([]);
  const claimsKey = `corner-event-claims:${campaign.slug}`;

  useEffect(() => {
    if (screen !== "otp" || resendCountdown <= 0) return;
    const timer = window.setTimeout(() => setResendCountdown((current) => Math.max(0, current - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [screen, resendCountdown]);

  function update<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function toggleUse(use: string) {
    setValues((current) => ({
      ...current,
      uses: current.uses.includes(use) ? current.uses.filter((item) => item !== use) : [...current.uses, use],
    }));
  }

  async function continueSignup() {
    if (sendingOtp) return;
    setSendingOtp(true);
    try {
      const email = values.email.trim().toLowerCase();
      const phone = normalizePhone(values.phone);
      const claimed = getDemoClaims(claimsKey).find(
        (claim) => claim.email === email || claim.phone === phone,
      );

      if (claimed) {
        setClaimedCoupon(`${campaign.prefix}-*****`);
        setScreen("claimed");
        setError("");
        setRetryRequired(false);
        return;
      }

      setError("");
      setRetryRequired(false);
      await postEventOtp("/api/events/otp/request", {
        campaignSlug: campaign.slug,
        email,
      });
      setOtp(["", "", "", "", "", ""]);
      setResendCount(0);
      setResendCountdown(30);
      setScreen("otp");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "We couldn't send the verification email. Please retry.");
      setRetryRequired(true);
    } finally {
      setSendingOtp(false);
    }
  }

  function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const missing: string[] = [];
    if (!values.name.trim()) missing.push("name");
    if (!/^\+?[\d\s]{10,14}$/.test(values.phone.trim())) missing.push("WhatsApp number");
    if (!/^\S+@\S+\.\S+$/.test(values.email.trim())) missing.push("email");
    if (!values.profession || !values.workplace || !values.start || !values.experience || !values.channel) {
      missing.push("all choice questions");
    }
    if (!values.company.trim() || !values.role.trim()) missing.push("company and role");
    if (!values.uses.length) missing.push("what you would use Corner for");
    if (!values.consent) missing.push("consent");

    if (missing.length) {
      setError(`Please add: ${[...new Set(missing)].join(", ")}.`);
      setRetryRequired(false);
      return;
    }

    if (simulateNextError) {
      setSimulateNextError(false);
      setError("We couldn't reach the server. Your answers are still here; try again.");
      setRetryRequired(true);
      return;
    }

    void continueSignup();
  }

  function retrySignup() {
    void continueSignup();
  }

  async function resendOtp() {
    if (resendCountdown > 0 || sendingOtp) return;
    if (resendCount >= 3) {
      setError("You have reached the resend limit.");
      return;
    }
    setSendingOtp(true);
    setError("");
    try {
      await postEventOtp("/api/events/otp/request", {
        campaignSlug: campaign.slug,
        email: values.email.trim().toLowerCase(),
      });
      setOtp(["", "", "", "", "", ""]);
      setResendCount((current) => current + 1);
      setResendCountdown(30);
      setError("A new code has been emailed to you.");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "We couldn't resend the verification email.");
    } finally {
      setSendingOtp(false);
    }
  }

  function updateOtp(index: number, input: string) {
    const digit = input.replace(/\D/g, "").slice(-1);
    setOtp((current) => current.map((value, i) => i === index ? digit : value));
    if (digit && index < 5) otpInputs.current[index + 1]?.focus();
  }

  async function verifyOtp() {
    if (verifyingOtp) return;
    const code = otp.join("");
    if (!/^\d{6}$/.test(code)) {
      setError("Enter the 6-digit code from your email.");
      return;
    }
    setVerifyingOtp(true);
    setError("");
    try {
      await postEventOtp("/api/events/otp/verify", {
        campaignSlug: campaign.slug,
        email: values.email.trim().toLowerCase(),
        code,
      });
      const couponSuffix = Array.from(
        { length: 5 },
        () => SAFE_CODE_CHARS[Math.floor(Math.random() * SAFE_CODE_CHARS.length)],
      ).join("");
      const coupon = `${campaign.prefix}-${couponSuffix}`;
      const claims = getDemoClaims(claimsKey);
      claims.push({
        email: values.email.trim().toLowerCase(),
        phone: normalizePhone(values.phone),
        channel: values.channel,
        code: coupon,
      });
      window.sessionStorage.setItem(claimsKey, JSON.stringify(claims));
      setCouponCode(coupon);
      setScreen("success");
    } catch (verificationError) {
      setError(verificationError instanceof Error ? verificationError.message : "We couldn't verify the code. Please try again.");
    } finally {
      setVerifyingOtp(false);
    }
  }

  async function copyCoupon() {
    try {
      await navigator.clipboard.writeText(couponCode);
      setError("Copied");
    } catch {
      setError("Copy not allowed here");
    }
  }

  function resetDemo() {
    setValues(EMPTY_FORM);
    setOtp(["", "", "", "", "", ""]);
    setCouponCode("");
    setClaimedCoupon("");
    setError("");
    setRetryRequired(false);
    setWaitlistJoined(false);
    setScreen("form");
  }

  function joinWaitlist(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("waitlist-name") ?? "").trim();
    const phone = String(formData.get("waitlist-phone") ?? "").trim();
    if (!name || !phone) {
      setError("Please add your name and number.");
      return;
    }
    setError("");
    setWaitlistJoined(true);
  }

  return (
    <main className={styles.page}>
      <div className={styles.pageContent}>
        <header className={styles.pageHeader}>
          <Image src="/images/logo-color.png" alt="Corner Coworks" width={140} height={44} priority />
          <span>with<br /><b>{campaign.partner}</b></span>
        </header>

        {!isClosed && (
          <>
            <section className={styles.hero}>
              <span className={styles.badge}>{campaign.badge}</span>
              <h1>{campaign.headline}</h1>
              <p>{campaign.sub}</p>
              <div className={styles.meta}><span>{campaign.date}</span><span>{campaign.venue}</span></div>
            </section>

            <section className={styles.offer} aria-label={`${campaign.value} offer`}>
              <b>{campaign.value}</b>
              <div>{campaign.offer}<br /><small>{campaign.valid}</small></div>
            </section>
          </>
        )}

        <div className={styles.mainLayout}>
          <div className={styles.primaryColumn}>
            {isClosed ? (
              <section className={`${styles.section} ${styles.formSection}`}>
                <h2>This offer has ended</h2>
                {waitlistJoined ? (
                  <p className={styles.statusMessage} role="status">You are on the waitlist.</p>
                ) : (
                  <form onSubmit={joinWaitlist}>
                    <p className={styles.closedCopy}>The event coupon was only for people at the booth. Join the waitlist and we will tell you about the next one.</p>
                    <label className={styles.fieldLabel} htmlFor="waitlist-name">Name</label>
                    <input className={styles.textInput} id="waitlist-name" name="waitlist-name" autoComplete="name" />
                    <label className={styles.fieldLabel} htmlFor="waitlist-phone">WhatsApp number</label>
                    <input className={styles.textInput} id="waitlist-phone" name="waitlist-phone" type="tel" inputMode="tel" autoComplete="tel" />
                    <button className={styles.primaryButton} type="submit">Join the waitlist</button>
                    {error && <p className={styles.error} role="status">{error}</p>}
                  </form>
                )}
              </section>
            ) : screen === "form" ? (
              <section className={`${styles.section} ${styles.formSection}`}>
                <form onSubmit={submitForm}>
                  <h2>Get your coupon</h2>
                  <label className={styles.fieldLabel} htmlFor="event-name">Full name</label>
                  <input className={styles.textInput} id="event-name" autoComplete="name" value={values.name} onChange={(event) => update("name", event.target.value)} />

                  <label className={styles.fieldLabel} htmlFor="event-phone">WhatsApp number</label>
                  <input className={styles.textInput} id="event-phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="+91 98xxxxxx10" value={values.phone} onChange={(event) => update("phone", event.target.value)} />

                  <label className={styles.fieldLabel} htmlFor="event-email">Email</label>
                  <input className={styles.textInput} id="event-email" type="email" autoComplete="email" placeholder="you@example.com" value={values.email} onChange={(event) => update("email", event.target.value)} />

                  <ChoiceGroup title="What do you do?" name="profession" options={professions} value={values.profession} onChange={(value) => update("profession", value)} />

                  <label className={styles.fieldLabel} htmlFor="event-company">Company or college name</label>
                  <input className={styles.textInput} id="event-company" value={values.company} onChange={(event) => update("company", event.target.value)} />

                  <label className={styles.fieldLabel} htmlFor="event-role">Your role or course</label>
                  <input className={styles.textInput} id="event-role" value={values.role} onChange={(event) => update("role", event.target.value)} />

                  <ChoiceGroup title="Where do you work from today?" name="workplace" options={workplaces} value={values.workplace} onChange={(value) => update("workplace", value)} />
                  <ChoiceGroup title="What would you use Corner for?" name="uses" options={useCases} value={values.uses} onChange={toggleUse} multiple />
                  <ChoiceGroup title="When would you start?" name="start" options={startOptions} value={values.start} onChange={(value) => update("start", value)} />
                  <ChoiceGroup title="Years of experience" name="experience" options={experienceOptions} value={values.experience} onChange={(value) => update("experience", value)} />

                  <label className={styles.fieldLabel} htmlFor="event-team-size">Team size (optional)</label>
                  <select className={styles.textInput} id="event-team-size" value={values.teamSize} onChange={(event) => update("teamSize", event.target.value)}>
                    <option>Just me</option><option>2 to 5</option><option>6+</option>
                  </select>

                  <ChoiceGroup title="Send my coupon on" name="channel" options={["WhatsApp", "Email"]} value={values.channel} onChange={(value) => update("channel", value)} />

                  <label className={styles.consent}>
                    <input type="checkbox" checked={values.consent} onChange={(event) => update("consent", event.target.checked)} />
                    <span>Corner Coworks can contact me about offers and events</span>
                  </label>

                  <button className={styles.primaryButton} type="submit" disabled={sendingOtp}>
                    {sendingOtp ? "Sending code..." : "Get my coupon"}
                  </button>
                  {retryRequired && (
                    <button className={styles.secondaryButton} type="button" onClick={retrySignup} disabled={sendingOtp}>Retry</button>
                  )}
                  {error && <p className={styles.error} role="alert">{error}</p>}
                </form>
              </section>
            ) : screen === "otp" ? (
              <section className={`${styles.section} ${styles.formSection}`}>
                <h2>Enter the 6-digit code</h2>
                <p className={styles.otpCopy}>We sent a 6-digit verification code to {values.email}. It expires in 5 minutes.</p>
                <div className={styles.otpInputs}>
                  {otp.map((digit, index) => (
                    <input
                      key={index}
                      ref={(element) => { otpInputs.current[index] = element; }}
                      aria-label={`Digit ${index + 1}`}
                      autoComplete={index === 0 ? "one-time-code" : "off"}
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(event) => updateOtp(index, event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Backspace" && !digit && index > 0) otpInputs.current[index - 1]?.focus();
                      }}
                      className={styles.otpInput}
                    />
                  ))}
                </div>
                <button className={styles.primaryButton} type="button" onClick={verifyOtp} disabled={verifyingOtp}>
                  {verifyingOtp ? "Verifying..." : "Verify and get coupon"}
                </button>
                <div className={styles.resendRow}>
                  <span>{resendCountdown > 0 ? `Resend code in ${resendCountdown}s` : "Didn't receive a code?"}</span>
                  <button
                    className={styles.textButton}
                    type="button"
                    onClick={resendOtp}
                    disabled={resendCountdown > 0 || resendCount >= 3 || sendingOtp}
                  >
                    {sendingOtp ? "Sending..." : "Resend code"}
                  </button>
                </div>
                <button className={styles.secondaryButton} type="button" onClick={() => { setError(""); setScreen("form"); }}>Change number or email</button>
                {error && <p className={styles.error} role="alert">{error}</p>}
              </section>
            ) : screen === "claimed" ? (
              <section className={styles.section}>
                <h2>Already claimed</h2>
                <div className={styles.couponCode}>
                  <small>Your masked coupon code</small>
                  <b>{claimedCoupon}</b>
                </div>
                <p className={styles.successCopy}>
                  You have already claimed a coupon for this campaign. Check your WhatsApp or email for the code and instructions.
                </p>
                <button className={styles.secondaryButton} type="button" onClick={resetDemo}>Back to form</button>
              </section>
            ) : (
              <section className={styles.section}>
                <h2>Your coupon is ready</h2>
                <div className={styles.couponCode}>
                  <small>Your code</small>
                  <b>{couponCode}</b>
                  <small>{campaign.value} {campaign.offer}. {campaign.valid}.</small>
                </div>
                <button className={styles.primaryButton} type="button" onClick={copyCoupon}>Copy code</button>
                <p className={styles.successCopy}>Delivery selected: {values.channel === "WhatsApp" ? "WhatsApp" : "email"}. Show this code at reception or enter it when you pay online.</p>
                <button className={styles.secondaryButton} type="button" onClick={resetDemo}>Start again</button>
                {error && <p className={styles.statusMessage} role="status">{error}</p>}
              </section>
            )}
          </div>

          {!isClosed && <aside className={styles.infoColumn}>
            <section className={styles.section}>
              <h2>How it works</h2>
              <div className={styles.howList}>
                <HowStep number="1">Fill the form below</HowStep>
                <HowStep number="2">Verify your number or email with a one-time code</HowStep>
                <HowStep number="3">Get your coupon. Use it online or at our reception</HowStep>
              </div>
            </section>

            <section className={styles.section}>
              <div className={styles.about}>
                <b>{campaign.aboutTitle}</b>
                <p>{campaign.aboutText}</p>
                <ul>{campaign.aboutPoints.map((point) => <li key={point}>{point}</li>)}</ul>
                <a href={campaign.partnerLink} target="_blank" rel="noopener noreferrer">{campaign.partnerLinkText}</a>
              </div>
            </section>

            <section className={styles.section}>
              <div className={styles.about}>
                <b>About Corner Coworks</b>
                <p>A mini tech park in MP Nagar, Bhopal. Book a private cabin by the hour on credits, or take a fixed desk or registered office. Walk in with a QR.</p>
              </div>
            </section>

            <footer className={styles.terms}>{campaign.terms}</footer>
          </aside>}
        </div>
      </div>
    </main>
  );
}

function ChoiceGroup({
  title, name, options, value, onChange, multiple = false,
}: {
  title: string;
  name: string;
  options: string[];
  value: string | string[];
  onChange: (value: string) => void;
  multiple?: boolean;
}) {
  return (
    <fieldset className={styles.choiceFieldset}>
      <legend>{title}</legend>
      <div className={styles.options}>
        {options.map((option) => {
          const checked = Array.isArray(value) ? value.includes(option) : value === option;
          return (
            <label className={styles.option} key={option}>
              <input
                type={multiple ? "checkbox" : "radio"}
                name={name}
                value={option}
                checked={checked}
                onChange={() => onChange(option)}
              />
              <span>{option}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function HowStep({ number, children }: { number: string; children: React.ReactNode }) {
  return <div className={styles.howStep}><i>{number}</i><span>{children}</span></div>;
}
