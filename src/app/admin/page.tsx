"use client";

import { useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import { ShieldCheck } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import AdminWorkspace from "./admin-workspace";

type AdminSession = {
  access_token: string;
  user: { email?: string };
};

export default function AdminPage() {
  const [session, setSession] = useState<AdminSession | null>(null);
  const [ready, setReady] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");

  useEffect(() => {
    let active = true;
    try {
      getSupabaseBrowserClient().auth.getSession()
        .then(({ data, error }) => {
          if (!active) return;
          if (error) setLoginError(error.message);
          setSession(data.session ? { access_token: data.session.access_token, user: data.session.user } : null);
          setReady(true);
        })
        .catch((error: unknown) => {
          if (!active) return;
          setLoginError(error instanceof Error ? error.message : "Could not check the administrator session.");
          setReady(true);
        });
    } catch (error) {
      setLoginError(error instanceof Error ? error.message : "Supabase login is not configured.");
      setReady(true);
    }

    return () => {
      active = false;
    };
  }, []);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoginError("");
    try {
      const { data, error } = await getSupabaseBrowserClient().auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) throw error;
      if (!data.session) throw new Error("Login could not be completed.");
      setSession({ access_token: data.session.access_token, user: data.session.user });
      setPassword("");
    } catch (error) {
      setLoginError(error instanceof Error ? error.message : "Unable to sign in.");
    }
  }

  async function signOut() {
    const { error } = await getSupabaseBrowserClient().auth.signOut();
    if (error) throw error;
    setSession(null);
  }

  if (!ready) return <div className="admin-loading">Preparing secure admin access…</div>;

  if (!session) {
    return (
      <main className="admin-login-shell">
        <div className="admin-login-card">
          <div className="admin-login-brand">
            <Image className="brand-logo brand-logo-color" src="/images/logo-color.png" alt="Corner Coworks" width={140} height={44} priority />
          </div>
          <div className="admin-login-icon"><ShieldCheck size={25} /></div>
          <p className="admin-eyebrow">SECURE ADMIN ACCESS</p>
          <h1>Welcome <em>back.</em></h1>
          <p className="admin-login-copy">Sign in with your authorised administrator account to manage Corner Coworks.</p>
          <form onSubmit={signIn} className="admin-login-form">
            <label>
              Email address
              <input type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="admin@yourdomain.com" required />
            </label>
            <label>
              Password
              <input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" required />
            </label>
            {loginError && <p className="admin-alert">{loginError}</p>}
            <button className="admin-primary-btn" type="submit">Sign in to dashboard <span>↗</span></button>
          </form>
          <p className="admin-login-foot"><ShieldCheck size={13} /> Protected administrator area</p>
        </div>
      </main>
    );
  }

  return <AdminWorkspace onSignOut={signOut} />;
}
