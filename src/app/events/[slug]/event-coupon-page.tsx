"use client";

import Image from "next/image";
import { useRef, useState, type FormEvent } from "react";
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

function getSignupFormMissing(values: FormValues) {
  const missing: string[] = [];
  if (values.name.trim().length < 2) missing.push("name (at least 2 characters)");
  if (!/^\d{10}$/.test(values.phone.trim())) missing.push("10-digit WhatsApp number");
  if (!/^\S+@\S+\.\S+$/.test(values.email.trim())) missing.push("valid email");
  if (!values.profession) missing.push("profession");
  if (!values.workplace) missing.push("workplace");
  if (!values.start) missing.push("start timeframe");
  if (!values.experience) missing.push("experience");
  if (!values.channel) missing.push("delivery channel");
  if (!values.company.trim() || !values.role.trim()) missing.push("company and role");
  if (!values.uses.length) missing.push("what you would use Corner for");
  if (!values.consent) missing.push("consent");
  return missing;
}

export function EventCouponPage({
  campaign, isClosed,
}: {
  campaign: Campaign;
  isClosed: boolean;
}) {
  const [values, setValues] = useState<FormValues>(EMPTY_FORM);
  const [screen, setScreen] = useState<"form" | "otp" | "success">("form");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [couponCode, setCouponCode] = useState("");
  const [error, setError] = useState("");
  const [waitlistJoined, setWaitlistJoined] = useState(false);
  const [touched, setTouched] = useState({ name: false, email: false, phone: false });
  const otpInputs = useRef<Array<HTMLInputElement | null>>([]);
  const formMissing = getSignupFormMissing(values);
  const formIsValid = formMissing.length === 0;
  const nameError = touched.name
    ? values.name.trim().length < 2
      ? values.name.trim() ? "Enter at least 2 characters." : "Name is required."
      : ""
    : "";
  const emailError = touched.email
    ? !values.email.trim()
      ? "Email is required."
      : !/^\S+@\S+\.\S+$/.test(values.email.trim())
        ? "Enter a valid email address."
        : ""
    : "";
  const phoneError = touched.phone
    ? !values.phone.trim()
      ? "Phone number is required."
      : !/^\d{10}$/.test(values.phone.trim())
        ? "Enter exactly 10 digits."
        : ""
    : "";

  function update<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function toggleUse(use: string) {
    setValues((current) => ({
      ...current,
      uses: current.uses.includes(use) ? current.uses.filter((item) => item !== use) : [...current.uses, use],
    }));
  }

  function continueSignup() {
    setError("");
    setOtp(["", "", "", "", "", ""]);
    setScreen("otp");
  }

  function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const missing = getSignupFormMissing(values);

    if (missing.length) {
      setError(`Please add: ${[...new Set(missing)].join(", ")}.`);
      return;
    }

    setError("");
    continueSignup();
  }

  function updateOtp(index: number, input: string) {
    const digit = input.replace(/\D/g, "").slice(-1);
    setOtp((current) => current.map((value, i) => i === index ? digit : value));
    if (digit && index < 5) otpInputs.current[index + 1]?.focus();
  }

  function verifyOtp() {
    const couponSuffix = Array.from(
      { length: 5 },
      () => SAFE_CODE_CHARS[Math.floor(Math.random() * SAFE_CODE_CHARS.length)],
    ).join("");
    setCouponCode(`${campaign.prefix}-${couponSuffix}`);
    setError("");
    setScreen("success");
  }

  async function copyCoupon() {
    try {
      await navigator.clipboard.writeText(couponCode);
      setError("Copied");
    } catch {
      setError("Copy not allowed here");
    }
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
                  <label className={styles.fieldLabel} htmlFor="event-name">Full name <span className={styles.requiredMark} aria-hidden="true">*</span></label>
                  <input
                    className={nameError ? `${styles.textInput} ${styles.inputError}` : styles.textInput}
                    id="event-name"
                    autoComplete="name"
                    required
                    minLength={2}
                    value={values.name}
                    onBlur={() => setTouched((current) => ({ ...current, name: true }))}
                    onChange={(event) => update("name", event.target.value)}
                    aria-invalid={Boolean(nameError)}
                    aria-describedby={nameError ? "event-name-error" : undefined}
                  />
                  {nameError && <p className={styles.error} id="event-name-error">{nameError}</p>}

                  <label className={styles.fieldLabel} htmlFor="event-phone">WhatsApp number <span className={styles.requiredMark} aria-hidden="true">*</span></label>
                  <input
                    className={phoneError ? `${styles.textInput} ${styles.inputError}` : styles.textInput}
                    id="event-phone"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    placeholder="9876543210"
                    required
                    minLength={10}
                    maxLength={10}
                    pattern="[0-9]{10}"
                    value={values.phone}
                    onBlur={() => setTouched((current) => ({ ...current, phone: true }))}
                    onChange={(event) => update("phone", event.target.value)}
                    aria-invalid={Boolean(phoneError)}
                    aria-describedby={phoneError ? "event-phone-error" : undefined}
                  />
                  {phoneError && <p className={styles.error} id="event-phone-error">{phoneError}</p>}

                  <label className={styles.fieldLabel} htmlFor="event-email">Email <span className={styles.requiredMark} aria-hidden="true">*</span></label>
                  <input
                    className={emailError ? `${styles.textInput} ${styles.inputError}` : styles.textInput}
                    id="event-email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    required
                    value={values.email}
                    onBlur={() => setTouched((current) => ({ ...current, email: true }))}
                    onChange={(event) => update("email", event.target.value)}
                    aria-invalid={Boolean(emailError)}
                    aria-describedby={emailError ? "event-email-error" : undefined}
                  />
                  {emailError && <p className={styles.error} id="event-email-error">{emailError}</p>}

                  <ChoiceGroup title="What do you do?" name="profession" options={professions} value={values.profession} onChange={(value) => update("profession", value)} />

                  <label className={styles.fieldLabel} htmlFor="event-company">Company or college name <span className={styles.requiredMark} aria-hidden="true">*</span></label>
                  <input className={styles.textInput} id="event-company" required value={values.company} onChange={(event) => update("company", event.target.value)} />

                  <label className={styles.fieldLabel} htmlFor="event-role">Your role or course <span className={styles.requiredMark} aria-hidden="true">*</span></label>
                  <input className={styles.textInput} id="event-role" required value={values.role} onChange={(event) => update("role", event.target.value)} />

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
                    <span>Corner Coworks can contact me about offers and events <span className={styles.requiredMark} aria-hidden="true">*</span></span>
                  </label>

                  <button className={styles.primaryButton} type="submit" disabled={!formIsValid}>Get my coupon</button>
                  {!formIsValid && <p className={styles.formHint}>Still needed: {formMissing.join(", ")}.</p>}
                  {error && <p className={styles.error} role="alert">{error}</p>}
                </form>
              </section>
            ) : screen === "otp" ? (
              <section className={`${styles.section} ${styles.formSection}`}>
                <h2>Enter the 6-digit code</h2>
                <p className={styles.otpCopy}>
                  Continue to view your coupon. Code entry is not required in this flow.
                </p>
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
                <button className={styles.primaryButton} type="button" onClick={verifyOtp}>Verify and get coupon</button>
                <button className={styles.secondaryButton} type="button" onClick={() => { setError(""); setScreen("form"); }}>Change number or email</button>
                {error && <p className={styles.error} role="alert">{error}</p>}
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
                <p className={styles.successCopy}>Delivery preference: {values.channel === "WhatsApp" ? "WhatsApp" : "email"}. Show this code at reception or enter it when you pay online.</p>
                {error && <p className={styles.statusMessage} role="status">{error}</p>}
              </section>
            )}
          </div>

          {!isClosed && <aside className={styles.infoColumn}>
            <section className={styles.section}>
              <h2>How it works</h2>
              <div className={styles.howList}>
                <HowStep number="1">Fill the form below</HowStep>
                <HowStep number="2">Continue from the verification screen</HowStep>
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
      <legend>{title} <span className={styles.requiredMark} aria-hidden="true">*</span></legend>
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
