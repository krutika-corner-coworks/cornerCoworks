"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent, type FormEvent } from "react";
import { ArrowDownUp, Bell, CalendarDays, CheckCircle2, Clock3, Download, LayoutDashboard, LogOut, Mail, MapPin, Phone, RefreshCw, Search, ShieldCheck, Users, X } from "lucide-react";
import Image from "next/image";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";

type Status = "New" | "Contacted" | "Activated" | "Waitlist" | "Visited";
type Enquiry = { id: number; name: string; phone: string; email: string; interest: string; message: string | null; ip_location: string | null; newsletter_consent: boolean; created_at: string; status: Status | null };
type EventStatus = "New" | "Activated" | "Closed";
type AdminEvent = { id: number; title: string; starts_at: string; location: string; link: string; status: EventStatus; created_at: string };
const statuses: Status[] = ["New", "Contacted", "Activated", "Waitlist", "Visited"];
const initialColumnLimit = 6;
const nextActions: Partial<Record<Status, string>> = {
  New: "Mark contacted",
  Contacted: "Activate",
  Activated: "Add to waitlist",
  Waitlist: "Mark visited",
};

function dateLabel(value: string) { return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value)); }
function normalizeStatus(status: string | null): Status {
  if (!status || status === "New") return "New";
  if (status === "Active" || status === "Qualified") return "Contacted";
  if (status === "InActive" || status === "Closed") return "Waitlist";
  const knownStatus = statuses.find((stage) => stage === status);
  if (knownStatus) return knownStatus;
  throw new Error(`Unsupported enquiry status: ${status}`);
}

async function readApiResponse<T>(response: Response): Promise<T> {
  const body = await response.text();
  try {
    return JSON.parse(body) as T;
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error(`Admin API returned HTTP ${response.status}: ${body || response.statusText}`);
    }
    throw error;
  }
}

function clockLabel(value: Date) {
  const weekday = new Intl.DateTimeFormat("en-US", { weekday: "short" }).format(value);
  const day = new Intl.DateTimeFormat("en-US", { day: "2-digit" }).format(value);
  const month = new Intl.DateTimeFormat("en-US", { month: "short" }).format(value);
  const hour24 = value.getHours();
  const hour = hour24 % 12 || 12;
  const minute = String(value.getMinutes()).padStart(2, "0");
  const period = hour24 >= 12 ? "pm" : "am";
  return `${weekday}, ${day} ${month}, ${hour}:${minute} ${period}`;
}

function EventsPanel({ events, setEvents, accessToken }: { events: AdminEvent[]; setEvents: React.Dispatch<React.SetStateAction<AdminEvent[]>>; accessToken: string }) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const eventColumns = [
    { key: "New", label: "New", className: "pipeline-column--new" },
    { key: "Activated", label: "Activated", className: "pipeline-column--activated" },
    { key: "Closed", label: "Closed", className: "pipeline-column--waitlist" },
  ] as const;
  const groupedEvents = {
    New: events.filter((item) => item.status === "New"),
    Activated: events.filter((item) => item.status === "Activated"),
    Closed: events.filter((item) => item.status === "Closed"),
  };

  useEffect(() => {
    let active = true;
    async function loadEvents() {
      setLoading(true);
      setError("");
      try {
        const response = await fetch("/api/admin/events", {
          headers: { Authorization: `Bearer ${accessToken}` },
          cache: "no-store",
        });
        const result = await readApiResponse<{ error?: string; events: AdminEvent[] }>(response);
        if (!response.ok) throw new Error(result.error || "Could not load events.");
        if (active) setEvents(result.events);
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : "Could not load events.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadEvents();
    return () => { active = false; };
  }, [accessToken, setEvents]);

  function addEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    setSaving(true);
    setError("");
    void (async () => {
      try {
        const response = await fetch("/api/admin/events", {
          method: "POST",
          headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            title: String(formData.get("eventTitle")).trim(),
            startsAt: new Date(String(formData.get("startsAt"))).toISOString(),
            location: String(formData.get("location")).trim(),
            link: String(formData.get("eventLink")).trim(),
          }),
        });
        const result = await readApiResponse<{ error?: string; event: AdminEvent }>(response);
        if (!response.ok) throw new Error(result.error || "Could not add event.");
        setEvents((current) => [...current, result.event].sort((a, b) => a.starts_at.localeCompare(b.starts_at)));
        form.reset();
        setIsModalOpen(false);
      } catch (saveError) {
        setError(saveError instanceof Error ? saveError.message : "Could not add event.");
      } finally {
        setSaving(false);
      }
    })();
  }

  async function updateEventStatus(item: AdminEvent, status: EventStatus) {
    setUpdatingId(item.id);
    setError("");
    try {
      const response = await fetch("/api/admin/events", {
        method: "PATCH",
        headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id, status }),
      });
      const result = await readApiResponse<{ error?: string; event: AdminEvent }>(response);
      if (!response.ok) throw new Error(result.error || "Could not update event.");
      setEvents((current) => current.map((event) => event.id === item.id ? result.event : event));
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Could not update event.");
    } finally {
      setUpdatingId(null);
    }
  }

  return <>
    <div className="admin-welcome"><div><span className="admin-welcome-dot" /> EVENT MANAGEMENT</div><p>Add and review upcoming events.</p></div>
    <section className="admin-leads-panel">
      <div className="admin-panel-heading">
        <div><p className="admin-eyebrow">EVENTS</p><h2>Event board <span>{events.length}</span></h2></div>
        <button className="admin-primary-btn admin-event-add-btn" type="button" onClick={() => setIsModalOpen(true)}>Add Event</button>
      </div>
      {error && <div className="admin-alert admin-alert-wide">{error}</div>}
      <div className="pipeline-scroll admin-event-scroll">
        <div className="pipeline-board admin-event-board">
          {eventColumns.map((column) => <section className={`pipeline-column ${column.className}`} key={column.key} aria-label={`${column.label} events`}>
            <header className="pipeline-column-heading"><h3>{column.label}</h3><span>{groupedEvents[column.key].length}</span></header>
            <div className="pipeline-cards">
              {loading && !events.length ? <p className="pipeline-empty">Loading events…</p> : groupedEvents[column.key].length ? groupedEvents[column.key].map((item) => <article className="pipeline-card admin-event-card" key={item.id}>
                <h4 className="pipeline-card-title">{item.title}</h4>
                <small className="pipeline-card-date">{new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(item.starts_at))}</small>
                {item.location && <p className="pipeline-card-contact">{item.location}</p>}
                <a className="admin-event-link" href={item.link} target="_blank" rel="noreferrer">Open event link ↗</a>
                <div className="pipeline-card-actions">
                  {item.status === "New" && <button className="pipeline-next-btn" type="button" disabled={updatingId === item.id} onClick={() => { void updateEventStatus(item, "Activated"); }}>Activate</button>}
                  {item.status === "Activated" && <button className="pipeline-next-btn" type="button" disabled={updatingId === item.id} onClick={() => { void updateEventStatus(item, "Closed"); }}>Close event</button>}
                  {item.status === "Closed" && <button className="pipeline-next-btn" type="button" disabled={updatingId === item.id} onClick={() => { void updateEventStatus(item, "Activated"); }}>Reactivate</button>}
                </div>
              </article>) : <p className="pipeline-empty">No events</p>}
            </div>
          </section>)}
        </div>
      </div>
    </section>
    {isModalOpen && <div className="admin-modal-backdrop" onClick={() => setIsModalOpen(false)}>
      <section className="admin-detail-modal admin-event-modal" role="dialog" aria-modal="true" aria-labelledby="admin-event-modal-title" onClick={(event) => event.stopPropagation()}>
        <div className="admin-modal-head">
          <div><p className="admin-eyebrow">EVENT DETAILS</p><h2 id="admin-event-modal-title">Add <em>event</em></h2></div>
          <button className="admin-icon-btn" type="button" aria-label="Close event form" onClick={() => setIsModalOpen(false)}><X size={18} /></button>
        </div>
        <form className="admin-event-form" onSubmit={addEvent}>
          <label>Event title<input name="eventTitle" type="text" maxLength={150} placeholder="Enter event title" required /></label>
          <label>Starts at<input name="startsAt" type="datetime-local" required /></label>
          <label>Location (optional)<input name="location" type="text" maxLength={250} placeholder="Event venue or online" /></label>
          <label>Event link<input name="eventLink" type="url" placeholder="https://example.com/event" required /></label>
          <div className="admin-event-form-actions">
            <button className="admin-close-btn" type="button" onClick={() => setIsModalOpen(false)}>Cancel</button>
            <button className="admin-primary-btn" type="submit" disabled={saving}>{saving ? "Saving…" : "Submit"}</button>
          </div>
        </form>
      </section>
    </div>}
  </>;
}

export default function AdminPage() {
  const [session, setSession] = useState<{ access_token: string; user: { email?: string } } | null>(null);
  const [ready, setReady] = useState(false);
  const [activeSection, setActiveSection] = useState<"enquiries" | "events">("enquiries");
  const [events, setEvents] = useState<AdminEvent[]>([]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [leads, setLeads] = useState<Enquiry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [visibleCounts, setVisibleCounts] = useState<Record<Status, number>>({
    New: initialColumnLimit,
    Contacted: initialColumnLimit,
    Activated: initialColumnLimit,
    Waitlist: initialColumnLimit,
    Visited: initialColumnLimit,
  });
  const [draggedLeadId, setDraggedLeadId] = useState<number | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<Status | null>(null);
  const [selected, setSelected] = useState<Enquiry | null>(null);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [notifications, setNotifications] = useState<Enquiry[]>([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const knownLeadIds = useRef<Set<number>>(new Set());
  const initialLeadsLoaded = useRef(false);

  useEffect(() => {
    let alive = true;
    let timeout: ReturnType<typeof setTimeout> | null = null;
    try {
      timeout = setTimeout(() => {
        if (!alive) return;
        setLoginError("Supabase session check timed out. Check your connection and browser Supabase configuration, then reload.");
        setReady(true);
      }, 10_000);
      void getSupabaseBrowserClient().auth.getSession()
        .then(({ data, error }) => {
          if (error) throw error;
          if (!alive) return;
          setSession(data.session ? { access_token: data.session.access_token, user: data.session.user } : null);
          setLoginError("");
        })
        .catch((error: unknown) => {
          if (!alive) return;
          setSession(null);
          setLoginError(error instanceof Error ? error.message : "Could not restore the Supabase session.");
        })
        .finally(() => {
          if (timeout) clearTimeout(timeout);
          if (alive) setReady(true);
        });
    } catch (error) {
      setLoginError(error instanceof Error ? error.message : "Supabase login is not configured.");
      setReady(true);
    }
    return () => {
      alive = false;
      if (timeout) clearTimeout(timeout);
    };
  }, []);

  const loadLeads = useCallback(async (token: string, showLoading = true) => {
    if (showLoading) setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/enquiries", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
      const result = await readApiResponse<{ error?: string; enquiries: Enquiry[] }>(response);
      if (!response.ok) throw new Error(result.error || "Could not load enquiries.");
      const currentLeads = (result.enquiries as Enquiry[]).map((lead) => ({ ...lead, status: normalizeStatus(lead.status) }));
      if (initialLeadsLoaded.current) {
        const newLeads = currentLeads.filter((lead) => !knownLeadIds.current.has(lead.id));
        if (newLeads.length) {
          newLeads.forEach((lead) => knownLeadIds.current.add(lead.id));
          setNotifications((current) => [...newLeads, ...current].slice(0, 8));
          setUnreadNotifications((count) => count + newLeads.length);
        }
      } else {
        currentLeads.forEach((lead) => knownLeadIds.current.add(lead.id));
        initialLeadsLoaded.current = true;
      }
      setLeads(currentLeads);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not load enquiries."); }
    finally { if (showLoading) setLoading(false); }
  }, []);

  useEffect(() => {
    if (!session) return;
    const token = session.access_token;
    void loadLeads(token);

    // Realtime gives an immediate bell update when enabled for the enquiries table.
    const supabase = getSupabaseBrowserClient();
    const channel = supabase
      .channel("admin-enquiry-notifications")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "enquiries" }, () => {
        void loadLeads(token, false);
      })
      .subscribe();

    // Polling is a fallback if Realtime is not enabled for this Supabase table.
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") void loadLeads(token, false);
    }, 15000);
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") void loadLeads(token, false);
    };
    window.addEventListener("focus", refreshWhenVisible);
    document.addEventListener("visibilitychange", refreshWhenVisible);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", refreshWhenVisible);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
      void supabase.removeChannel(channel);
    };
  }, [session, loadLeads]);

  async function signIn(event: FormEvent) {
    event.preventDefault(); setLoginError("");
    try {
      const { data, error: authError } = await getSupabaseBrowserClient().auth.signInWithPassword({ email: email.trim(), password });
      if (authError) throw authError;
      if (!data.session) throw new Error("Login could not be completed.");
      setSession({ access_token: data.session.access_token, user: data.session.user }); setPassword("");
    } catch (e) { setLoginError(e instanceof Error ? e.message : "Unable to sign in."); }
  }

  async function signOut() { await getSupabaseBrowserClient().auth.signOut(); setSession(null); setLeads([]); setEvents([]); setSelected(null); setNotifications([]); setUnreadNotifications(0); setNotificationsOpen(false); initialLeadsLoaded.current = false; knownLeadIds.current.clear(); }

  async function updateStatus(lead: Enquiry, status: Status) {
    if (!session) return;
    setUpdatingId(lead.id); setError("");
    let token = session.access_token;

    const patchStatus = () => fetch("/api/admin/enquiries", {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ id: lead.id, status }),
    });

    try {
      let response = await patchStatus();
      if (response.status === 401) {
        const refreshed = await getSupabaseBrowserClient().auth.refreshSession();
        if (!refreshed.error && refreshed.data.session) {
          token = refreshed.data.session.access_token;
          setSession({ access_token: token, user: refreshed.data.session.user });
          response = await patchStatus();
        }
      }
      const result = await readApiResponse<{ error?: string }>(response);
      if (!response.ok) throw new Error(result.error || "Could not update status.");
      setLeads((items) => items.map((item) => item.id === lead.id ? { ...item, status } : item));
      setSelected((item) => item?.id === lead.id ? { ...item, status } : item);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not update status."); }
    finally { setUpdatingId(null); }
  }

  function dropLead(event: DragEvent<HTMLElement>, status: Status) {
    event.preventDefault();
    const id = Number(event.dataTransfer.getData("text/plain"));
    const lead = leads.find((item) => item.id === id);
    setDraggedLeadId(null);
    setDragOverStatus(null);
    if (lead && lead.status !== status) void updateStatus(lead, status);
  }

  const filtered = useMemo(() => leads.filter((lead) => {
    const haystack = [lead.name, lead.email, lead.phone, lead.interest, lead.message, lead.status].join(" ").toLowerCase();
    return haystack.includes(query.toLowerCase());
  }), [leads, query]);
  const counts = useMemo(() => ({
    total: leads.length,
    fresh: leads.filter((lead) => lead.status === "New").length,
    contacted: leads.filter((lead) => lead.status === "Contacted").length,
    activated: leads.filter((lead) => lead.status === "Activated").length,
    waitlist: leads.filter((lead) => lead.status === "Waitlist").length,
    visited: leads.filter((lead) => lead.status === "Visited").length,
  }), [leads]);

  function exportCsv() {
    const columns = ["id", "name", "phone", "email", "interest", "message", "newsletter_consent", "status", "created_at"] as const;
    const csv = [columns.join(","), ...filtered.map((lead) => columns.map((key) => `"${String(lead[key] ?? "").replace(/"/g, '""')}"`).join(","))].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = "corner-coworks-enquiries.csv"; a.click(); URL.revokeObjectURL(url);
  }

  if (!ready) return <div className="admin-loading">Preparing secure admin access…</div>;
  if (!session) return <main className="admin-login-shell"><div className="admin-login-card"><div className="admin-login-brand"><Image className="brand-logo brand-logo-color" src="/images/logo-color.png" alt="Corner Coworks" width={140} height={44} priority /></div><div className="admin-login-icon"><ShieldCheck size={25} /></div><p className="admin-eyebrow">SECURE ADMIN ACCESS</p><h1>Welcome <em>back.</em></h1><p className="admin-login-copy">Sign in with your authorised administrator account to manage website enquiries.</p><form onSubmit={signIn} className="admin-login-form"><label>Email address<input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@yourdomain.com" required /></label><label>Password<input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" required /></label>{loginError && <p className="admin-alert">{loginError}</p>}<button className="admin-primary-btn" type="submit">Sign in to dashboard <span>↗</span></button></form><p className="admin-login-foot"><ShieldCheck size={13} /> Protected administrator area</p></div></main>;

  return <main className="admin-shell">
    <header className="admin-appbar">
      <div className="admin-appbar-brand"><Image src="/images/logo-color.png" alt="Corner Coworks" width={118} height={38} priority /></div>
      <div className="admin-appbar-right"><time>{clockLabel(new Date())}</time></div>
    </header>
    <aside className="admin-sidebar"><div className="admin-side-brand"><span className="admin-profile-avatar">{(session.user.email || "A").slice(0, 1).toUpperCase()}</span><div><strong>{session.user.email?.split("@")[0] || "Admin"}</strong><small>Founder · Admin</small></div></div><button type="button" className={activeSection === "enquiries" ? "admin-side-active" : "admin-side-muted"} aria-current={activeSection === "enquiries" ? "page" : undefined} onClick={() => setActiveSection("enquiries")}><LayoutDashboard size={17} /> Enquiry</button><button type="button" className={activeSection === "events" ? "admin-side-active" : "admin-side-muted"} aria-current={activeSection === "events" ? "page" : undefined} onClick={() => setActiveSection("events")}><CalendarDays size={17} /> Events</button><div className="admin-side-bottom"><button onClick={signOut}><LogOut size={16} /> Sign out</button></div></aside>
    <section className="admin-main">
      <header className="admin-topbar">
        <div>
          <h1>{activeSection === "events" ? "Events" : "Dashboard"}</h1>
          <p className="admin-dashboard-subtitle">{activeSection === "events" ? "Manage your upcoming events." : "Soft opening week · Fri, 15 Jan"}</p>
        </div>
        <div className="admin-top-actions">
          <span className="admin-user-pill"><span className="admin-avatar">{(session.user.email || "A").slice(0, 1).toUpperCase()}</span>{session.user.email}</span>
          <div className="admin-notification-wrap">
            <button className="admin-icon-btn admin-notification-btn" type="button" onClick={() => { setNotificationsOpen((open) => !open); setUnreadNotifications(0); }} aria-label={`Notifications${unreadNotifications ? `, ${unreadNotifications} unread` : ""}`} aria-expanded={notificationsOpen} title="Notifications">
              <Bell size={18} />{unreadNotifications > 0 && <span className="admin-notification-count">{unreadNotifications > 99 ? "99+" : unreadNotifications}</span>}
            </button>
            {notificationsOpen && <div className="admin-notification-menu" role="region" aria-label="Recent enquiry notifications">
              <div className="admin-notification-heading"><strong>Notifications</strong><span>{notifications.length ? `${notifications.length} recent` : "Live updates on"}</span></div>
              {notifications.length ? <ul>{notifications.map((lead) => <li key={lead.id}><span className="admin-notification-dot" /><div><strong>{lead.name}</strong><p>{lead.interest}</p><small>{dateLabel(lead.created_at)}</small></div></li>)}</ul> : <p className="admin-notification-empty">New enquiries will appear here automatically.</p>}
            </div>}
          </div>
          <button className="admin-icon-btn" onClick={() => loadLeads(session.access_token)} title="Refresh"><RefreshCw size={17} className={loading ? "spin" : ""} /></button>
        </div>
      </header>
      {activeSection === "events" ? <EventsPanel events={events} setEvents={setEvents} accessToken={session.access_token} /> : <>
      <div className="admin-welcome"><div><span className="admin-welcome-dot" /> LIVE LEAD MONITORING</div><p>Here’s what’s happening with your website enquiries.</p></div>
      {error && <div className="admin-alert admin-alert-wide">{error}</div>}
      <div className="admin-stats">
        <article><div className="admin-stat-top"><span>Total enquiries</span><Users size={17} /></div><strong>{counts.total}</strong><small>All captured website leads</small></article>
        <article><div className="admin-stat-top"><span>New</span><Clock3 size={17} /></div><strong>{counts.fresh}</strong><small>Awaiting first response</small></article>
        <article><div className="admin-stat-top"><span>Contacted</span><ArrowDownUp size={17} /></div><strong>{counts.contacted}</strong><small>In conversation</small></article>
        <article><div className="admin-stat-top"><span>Activated</span><CheckCircle2 size={17} /></div><strong>{counts.activated}</strong><small>Activated contacts</small></article>
      </div>
      <section className="admin-leads-panel">
        <div className="admin-panel-heading"><div><p className="admin-eyebrow">LEAD MANAGEMENT</p><h2>Enquiry pipeline <span>{filtered.length}</span></h2></div><button className="admin-export-btn" onClick={exportCsv} disabled={!filtered.length}><Download size={15} /> Export CSV</button></div>
        <div className="admin-toolbar"><div className="admin-search"><Search size={16} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, email, phone…" /></div></div>
        <div className="pipeline-scroll" aria-label="Enquiry pipeline stages">
          <div className="pipeline-board">
            {statuses.map((status, statusIndex) => {
              const stageLeads = filtered.filter((lead) => (lead.status || "New") === status);
              const visibleLeads = stageLeads.slice(0, visibleCounts[status]);
              return <section
                className={`pipeline-column pipeline-column--${status.toLowerCase()}${dragOverStatus === status ? " pipeline-column--dragover" : ""}`}
                key={status}
                aria-labelledby={`pipeline-${status}`}
                onDragOver={(event) => {
                  if (draggedLeadId !== null) {
                    event.preventDefault();
                    event.dataTransfer.dropEffect = "move";
                  }
                }}
                onDragEnter={() => { if (draggedLeadId !== null) setDragOverStatus(status); }}
                onDragLeave={(event) => {
                  const target = event.relatedTarget;
                  if (dragOverStatus === status && (!(target instanceof Node) || !event.currentTarget.contains(target))) {
                    setDragOverStatus(null);
                  }
                }}
                onDrop={(event) => dropLead(event, status)}
              >
                <header className="pipeline-column-heading"><h3 id={`pipeline-${status}`}>{status}</h3><span>{stageLeads.length}</span></header>
                <div className="pipeline-cards">
                  {loading && !leads.length ? <p className="pipeline-empty">Loading enquiries…</p> : stageLeads.length ? visibleLeads.map((lead) => {
                    const nextStatus = statuses[statusIndex + 1];
                    const previousStatus = statuses[statusIndex - 1];
                    return <article
                      className={`pipeline-card${draggedLeadId === lead.id ? " pipeline-card--dragging" : ""}`}
                      key={lead.id}
                      draggable={updatingId !== lead.id}
                      onDragStart={(event) => {
                        event.dataTransfer.effectAllowed = "move";
                        event.dataTransfer.setData("text/plain", String(lead.id));
                        setDraggedLeadId(lead.id);
                      }}
                      onDragEnd={() => { setDraggedLeadId(null); setDragOverStatus(null); }}
                    >
                      <button className="pipeline-card-title" type="button" onClick={() => setSelected(lead)}>{lead.name}</button>
                      <p className="pipeline-card-contact">{lead.phone} · {lead.interest}</p>
                      {lead.message && <p className="pipeline-card-message">{lead.message}</p>}
                      <small>{dateLabel(lead.created_at)}</small>
                      <div className="pipeline-card-actions">
                        {previousStatus && <button className="pipeline-back-btn" type="button" aria-label={`Move ${lead.name} to ${previousStatus}`} title={`Move to ${previousStatus}`} disabled={updatingId === lead.id} onClick={() => { void updateStatus(lead, previousStatus); }}>←</button>}
                        {nextStatus && <button className="pipeline-next-btn" type="button" disabled={updatingId === lead.id} onClick={() => { void updateStatus(lead, nextStatus); }}>{nextActions[status]}</button>}
                        {!nextStatus && <span className="pipeline-current-stage">Current stage</span>}
                      </div>
                    </article>;
                  }) : <p className="pipeline-empty">No enquiries</p>}
                  {stageLeads.length > visibleLeads.length && <button className="pipeline-load-more" type="button" onClick={() => setVisibleCounts((current) => ({ ...current, [status]: current[status] + initialColumnLimit }))}>Load more</button>}
                </div>
              </section>;
            })}
          </div>
        </div>
        <div className="admin-table-foot">Showing {filtered.length} of {leads.length} enquiries <span>Latest 500 records</span></div>
      </section>
      </>}
      <footer className="admin-footer">CORNER COWORKS MANAGEMENT PORTAL <span>PRIVATE &amp; SECURE</span></footer></section>
    {selected && <div className="admin-modal-backdrop" onClick={() => setSelected(null)}><section className="admin-detail-modal" onClick={(e) => e.stopPropagation()}><div className="admin-modal-head"><div><p className="admin-eyebrow">ENQUIRY #{selected.id}</p><h2>Lead <em>details</em></h2></div><button className="admin-icon-btn" onClick={() => setSelected(null)}><X size={18} /></button></div><div className="admin-detail-name"><div className="admin-detail-avatar">{selected.name.slice(0, 1).toUpperCase()}</div><div><strong>{selected.name}</strong><small>{dateLabel(selected.created_at)}</small></div></div><div className="admin-detail-grid"><div><small>EMAIL ADDRESS</small><a href={`mailto:${selected.email}`}><Mail size={15} />{selected.email}</a></div><div><small>PHONE NUMBER</small><a href={`tel:${selected.phone}`}><Phone size={15} />{selected.phone}</a></div><div><small>INTERESTED IN</small><strong>{selected.interest}</strong></div><div><small>APPROX. LOCATION</small><strong><MapPin size={14} />{selected.ip_location || "Not available"}</strong></div><div><small>NEWSLETTER CONSENT</small><strong>{selected.newsletter_consent ? "Opted in" : "Not opted in"}</strong></div></div><div className="admin-message-box"><small>MESSAGE</small><p>{selected.message || "No additional message provided."}</p></div><label className="admin-modal-status">LEAD STATUS<select value={selected.status || "New"} onChange={(e) => updateStatus(selected, e.target.value as Status)}>{statuses.map((s) => <option key={s}>{s}</option>)}</select></label><div className="admin-modal-actions"><a href={`https://wa.me/${selected.phone.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" className="admin-whatsapp-btn">Open WhatsApp ↗</a><button onClick={() => setSelected(null)} className="admin-close-btn">Close details</button></div></section></div>}
  </main>;
}
