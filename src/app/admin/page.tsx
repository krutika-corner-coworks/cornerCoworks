"use client";

import { useEffect, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { ArrowLeft, Download, Pause, Plus, X } from "lucide-react";
import "./admin.css";

type AdminPageKey = "dashboard" | "leads" | "members" | "bookings" | "spaces" | "rules" | "roc" | "payments";
type Lead = { id: string; name: string; phone: string; source: string; stage: number; note: string };

const navigation: { id: AdminPageKey; label: string }[] = [
  { id: "dashboard", label: "Dashboard" },
  { id: "leads", label: "Leads" },
  { id: "members", label: "Members" },
  { id: "bookings", label: "Bookings" },
  { id: "spaces", label: "Spaces and seats" },
  { id: "rules", label: "Plans and rules" },
  { id: "roc", label: "ROC register" },
  { id: "payments", label: "Payments" },
];

const stageNames = ["New", "Called", "Video sent", "Form filled", "Visit booked", "Member", "Waitlist"];
const nextActions = ["Mark called", "Send video", "Form filled", "Book visit", "Convert"];

const initialLeads: Lead[] = [
  { id: "l1", name: "Sanjay Rathore", phone: "98271 55210", source: "Website form", stage: 0, note: "GST consultant" },
  { id: "l2", name: "Meera Iyer", phone: "99819 03344", source: "BNI list", stage: 0, note: "HR consultant" },
  { id: "l3", name: "Vikas Dubey", phone: "97540 11908", source: "Instagram", stage: 1, note: "Wants 2 hrs a day" },
  { id: "l4", name: "Farhan Ali", phone: "98933 20871", source: "BNI list", stage: 2, note: "Video sent Tue" },
  { id: "l5", name: "Kirti Jain", phone: "94068 77311", source: "Website form", stage: 3, note: "Team of 3, ROC needed" },
  { id: "l6", name: "Deepak Soni", phone: "99266 41027", source: "Referral: Rohan", stage: 4, note: "Visit Sat 11 am" },
  { id: "l7", name: "Ankita Raghuvanshi", phone: "98261 90455", source: "WhatsApp", stage: 1, note: "Asked about plans" },
];

const accounts = [
  { company: "Mehta & Associates", type: "LLP", plan: "Premium", people: "Rohan Mehta, Sunil Mehta", credits: "5.5 / 20", bookings: 4, roc: "W1" },
  { company: "Priya Shrivastava", type: "Individual", plan: "Essential", people: "Priya Shrivastava", credits: "3 / 5", bookings: 4, roc: "" },
  { company: "Joshi Wealth", type: "Sole proprietor", plan: "Plus", people: "Anil Joshi", credits: "2 / 10", bookings: 3, roc: "W2" },
  { company: "Kapoor Labs", type: "Private limited", plan: "Ultimate", people: "Neha Kapoor, Arjun Rao, Meenal Das", credits: "8 / 30", bookings: 4, roc: "W3" },
  { company: "Tiwari Finserv", type: "Sole proprietor", plan: "Essential", people: "Rakesh Tiwari", credits: "1 / 5", bookings: 1, roc: "" },
];

const bookings = [
  { person: "Rohan Mehta", account: "Mehta & Associates", space: "F2", when: "Today, 10 am to 12 pm", paid: "2 cr", source: "web", status: "confirmed" },
  { person: "Priya Shrivastava", account: "Priya Shrivastava", space: "Q1", when: "Today, 9 am to 12 pm", paid: "2.25 cr", source: "whatsapp", status: "checked in" },
  { person: "Anil Joshi", account: "Joshi Wealth", space: "F3", when: "Today, 11 am to 1 pm", paid: "2 cr", source: "web", status: "confirmed" },
  { person: "Arjun Rao", account: "Kapoor Labs", space: "S5", when: "Today, 2 pm to 5 pm", paid: "4.5 cr", source: "whatsapp", status: "confirmed" },
  { person: "Rakesh Tiwari", account: "Tiwari Finserv", space: "F1", when: "Today, 12 pm to 1 pm", paid: "1 cr", source: "web", status: "confirmed" },
  { person: "Priya Shrivastava", account: "Priya Shrivastava", space: "Q2", when: "Today, 3 pm to 5 pm", paid: "1.5 cr", source: "whatsapp", status: "confirmed" },
  { person: "Neha Kapoor", account: "Kapoor Labs", space: "S2", when: "Today, 8:30 am to 10 am", paid: "2.25 cr", source: "web", status: "completed" },
  { person: "Sunil Mehta", account: "Mehta & Associates", space: "S1", when: "Tomorrow, 10 am to 12 pm", paid: "2 cr", source: "whatsapp", status: "confirmed" },
  { person: "Meenal Das", account: "Kapoor Labs", space: "S3", when: "Tomorrow, 9 am to 1 pm", paid: "4 cr", source: "web", status: "confirmed" },
  { person: "Anil Joshi", account: "Joshi Wealth", space: "F4", when: "Sun 17 Jan, 5 pm to 6 pm", paid: "1 cr", source: "whatsapp", status: "confirmed" },
  { person: "Rohan Mehta", account: "Mehta & Associates", space: "F2", when: "Mon 18 Jan, 11 am to 1 pm", paid: "2 cr", source: "web", status: "confirmed" },
  { person: "Priya Shrivastava", account: "Priya Shrivastava", space: "Q1", when: "Sun 17 Jan, 10 am to 12 pm", paid: "1.5 cr", source: "whatsapp", status: "confirmed" },
  { person: "Kirti Jain", account: "Guest", space: "F4", when: "Today, 4 pm to 6 pm", paid: "₹900", source: "whatsapp", status: "confirmed" },
];

const floors = [
  { name: "First floor", spaces: [
    { code: "Q1", type: "Open cubicle", seats: 2, credits: "1", access: "All plans", key: "cub" },
    { code: "Q2", type: "Open cubicle", seats: 2, credits: "1", access: "All plans", key: "cub" },
    { code: "Q3", type: "Open cubicle", seats: 2, credits: "1", access: "All plans", key: "cub" },
    { code: "F1", type: "Cabin", seats: 3, credits: "1", access: "All plans", key: "cab" },
    { code: "F2", type: "Cabin", seats: 3, credits: "1", access: "All plans", key: "cab" },
    { code: "F3", type: "Cabin", seats: 3, credits: "1", access: "All plans", key: "cab" },
    { code: "F4", type: "Cabin", seats: 3, credits: "1", access: "All plans", key: "cab" },
    { code: "F5", type: "Large cabin", seats: 5, credits: "1.5", access: "Premium and up", key: "big" },
    { code: "HALL", type: "Events hall", seats: 15, credits: "Not hourly", access: "Admin only", key: "hall" },
  ] },
  { name: "Second floor", spaces: [
    { code: "S1", type: "Cabin", seats: 3, credits: "1", access: "Premium and up", key: "cab" },
    { code: "S2", type: "Cabin", seats: 3, credits: "1", access: "Premium and up", key: "cab" },
    { code: "S3", type: "Cabin", seats: 3, credits: "1", access: "Premium and up", key: "cab" },
    { code: "S4", type: "Cabin", seats: 3, credits: "1", access: "Premium and up", key: "cab" },
    { code: "S5", type: "Large cabin", seats: 5, credits: "1.5", access: "Ultimate", key: "big" },
  ] },
  { name: "Third floor", spaces: [
    { code: "E1", type: "Enterprise cabin", seats: 6, credits: "Not hourly", access: "Verma Associates", key: "ent" },
    { code: "E2", type: "Enterprise cabin", seats: 6, credits: "Not hourly", access: "Vacant", key: "ent" },
  ] },
];

const rocRows = [
  { company: "Mehta & Associates", type: "LLP", gst: "23ABCPM1234K1Z5", seat: "W1", months: 12, board: true },
  { company: "Joshi Wealth", type: "Sole proprietor", gst: "23AAKPJ5521L1Z2", seat: "W2", months: 12, board: true },
  { company: "Kapoor Labs", type: "Private limited", gst: "23AAHCK4410P1Z3", seat: "W3", months: 10, board: true },
  { company: "Verma Associates", type: "Address only", gst: "23AAFFV3321M1Z1", seat: "W4", months: 9, board: true },
  { company: "Nirmal Exports", type: "Address only", gst: "23AAHCN7740R1Z4", seat: "W5", months: 11, board: true },
  { company: "Sharma Infra", type: "Address only", gst: "23ABRFS2290K1Z7", seat: "W6", months: 7, board: true },
];

const payments = [
  { date: "1 Jan", from: "Mehta & Associates", for: "Premium, January", mode: "Auto-renew", amount: 7000 },
  { date: "1 Jan", from: "Mehta & Associates", for: "ROC 12 month lock-in", mode: "Razorpay", amount: 30000 },
  { date: "3 Jan", from: "Priya Shrivastava", for: "Essential, January", mode: "UPI", amount: 2500 },
  { date: "4 Jan", from: "Joshi Wealth", for: "Plus, January", mode: "Auto-renew", amount: 3500 },
  { date: "2 Jan", from: "Verma Associates", for: "Enterprise cabin E1, January", mode: "Bank transfer", amount: 32000 },
  { date: "2 Jan", from: "Open Labs", for: "Fixed seats W10, W11", mode: "Razorpay", amount: 10000 },
];

const monthlyProducts = [
  ["Fixed seat", "Your seat in the open workspace, 9 am to 7 pm, registered under GST", "₹5,000"],
  ["Dedicated desk", "Your own corner desk, kept for you only", "₹9,000"],
  ["Enterprise cabin", "Third floor cabin for a whole team", "On request"],
];

const fmtInr = (amount: number) => `₹${Math.round(amount).toLocaleString("en-IN")}`;

export default function AdminPage() {
  const [activePage, setActivePage] = useState<AdminPageKey>("dashboard");
  const [leads, setLeads] = useState(initialLeads);
  const [leadPhase, setLeadPhase] = useState<"pre" | "post">("pre");
  const [bookingFilter, setBookingFilter] = useState("all");
  const [modal, setModal] = useState<"lead" | "export" | null>(null);
  const [notice, setNotice] = useState("");
  const [activeSpaces, setActiveSpaces] = useState<string[]>(floors.flatMap((floor) => floor.spaces.map((space) => space.code)));

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 3000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const newLeadCount = leads.filter((lead) => lead.stage === 0).length;
  const toast = (message: string) => setNotice(message);

  function moveLead(id: string, delta: number) {
    const lead = leads.find((item) => item.id === id);
    if (!lead) return;
    const stage = Math.max(0, Math.min(5, lead.stage + delta));
    setLeads((current) => current.map((item) => item.id === id ? { ...item, stage } : item));
    if (stage === 2 && delta > 0) toast(`Founder video sent to ${lead.name} on WhatsApp`);
    else if (stage === 3 && delta > 0) toast(`Form filled by ${lead.name}`);
    else if (stage === 5 && delta > 0) toast(`${lead.name} converted. Plan link sent.`);
  }

  function handleAddLead(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name") ?? "").trim();
    if (!name) return;
    const phone = String(formData.get("phone") ?? "").trim() || "-";
    const source = String(formData.get("source") ?? "BNI list");
    setLeads((current) => [{ id: `local-${Date.now()}`, name, phone, source, stage: 0, note: "Added by admin" }, ...current]);
    setModal(null);
    toast("Lead added");
  }

  function toggleSpace(code: string) {
    setActiveSpaces((current) => current.includes(code) ? current.filter((item) => item !== code) : [...current, code]);
  }

  const exportCsv = [
    "Company,Type,GSTIN,Address seat,Lock-in month,Authorized people",
    ...rocRows.map((row) => `${row.company},${row.type},${row.gst},${row.seat},${13 - row.months} of 12,`),
  ].join("\n");

  return (
    <div className="os-admin">
      <aside className="os-sidebar">
        <div className="os-profile">
          <span className="os-avatar">T</span>
          <span><strong>Tanul</strong><small>Founder · Admin</small></span>
        </div>
        <nav className="os-nav" aria-label="Admin dashboard">
          {navigation.map((item) => (
            <button
              type="button"
              key={item.id}
              className={`os-nav-item${activePage === item.id ? " is-active" : ""}`}
              aria-current={activePage === item.id ? "page" : undefined}
              onClick={() => setActivePage(item.id)}
            >
              {item.label}
              {item.id === "leads" && newLeadCount > 0 && <span className="os-nav-count">{newLeadCount}</span>}
            </button>
          ))}
        </nav>
      </aside>

      <main className="os-main">
        {activePage === "dashboard" && <Dashboard leads={leads} />}
        {activePage === "leads" && (
          <LeadsPage
            leads={leads}
            phase={leadPhase}
            setPhase={setLeadPhase}
            onAdd={() => setModal("lead")}
            onMove={moveLead}
            onWaitlist={(id, name) => {
              setLeads((current) => current.map((lead) => lead.id === id ? { ...lead, stage: 6 } : lead));
              toast(`${name} added to the waitlist`);
            }}
            onOfferSeat={(name) => toast(`Seat offered to ${name}`)}
          />
        )}
        {activePage === "members" && <MembersPage onPitch={(company) => toast(`ROC offer sent to ${company} on WhatsApp`)} />}
        {activePage === "bookings" && <BookingsPage filter={bookingFilter} setFilter={setBookingFilter} />}
        {activePage === "spaces" && <SpacesPage activeSpaces={activeSpaces} onToggle={toggleSpace} />}
        {activePage === "rules" && <RulesPage onPublish={() => toast("Plans and prices published to the website")} />}
        {activePage === "roc" && <RocPage onExport={() => setModal("export")} />}
        {activePage === "payments" && <PaymentsPage />}
      </main>

      {modal === "lead" && (
        <div className="os-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setModal(null); }}>
          <section className="os-modal" role="dialog" aria-modal="true" aria-labelledby="add-lead-title">
            <div className="os-modal-heading">
              <h2 id="add-lead-title">Add a lead</h2>
              <button type="button" className="os-icon-button" aria-label="Close dialog" onClick={() => setModal(null)}><X size={18} /></button>
            </div>
            <form onSubmit={handleAddLead}>
              <label className="os-field">Name<input name="name" autoFocus required /></label>
              <label className="os-field">Phone<input name="phone" /></label>
              <label className="os-field">Source
                <select name="source"><option>BNI list</option><option>Referral</option><option>Instagram</option><option>Walk-in</option></select>
              </label>
              <button className="os-button primary os-full-button" type="submit">Add</button>
            </form>
          </section>
        </div>
      )}

      {modal === "export" && (
        <div className="os-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setModal(null); }}>
          <section className="os-modal" role="dialog" aria-modal="true" aria-labelledby="roc-export-title">
            <div className="os-modal-heading">
              <h2 id="roc-export-title">ROC data for CA / CS</h2>
              <button type="button" className="os-icon-button" aria-label="Close dialog" onClick={() => setModal(null)}><X size={18} /></button>
            </div>
            <p className="os-muted os-small">One click in the real build. Copy and send.</p>
            <pre className="os-csv">{exportCsv}</pre>
            <button
              className="os-button primary os-full-button"
              type="button"
              onClick={() => {
                if (!navigator.clipboard) {
                  toast("Copy blocked here, select the text instead");
                  return;
                }
                void navigator.clipboard.writeText(exportCsv)
                  .then(() => toast("Copied"))
                  .catch(() => toast("Copy blocked here, select the text instead"));
              }}
            >Copy</button>
          </section>
        </div>
      )}

      {notice && <div className="os-toast" role="status">{notice}</div>}
    </div>
  );
}

function PageHeader({ title, description, children }: { title: string; description: string; children?: ReactNode }) {
  return (
    <header className="os-page-header">
      <div><h1>{title}</h1><p>{description}</p></div>
      {children && <div className="os-header-actions">{children}</div>}
    </header>
  );
}

function LeadsPage({
  leads, phase, setPhase, onAdd, onMove, onWaitlist, onOfferSeat,
}: {
  leads: Lead[];
  phase: "pre" | "post";
  setPhase: (phase: "pre" | "post") => void;
  onAdd: () => void;
  onMove: (id: string, delta: number) => void;
  onWaitlist: (id: string, name: string) => void;
  onOfferSeat: (name: string) => void;
}) {
  return (
    <>
      <PageHeader title="Leads" description="Website form, BNI list, WhatsApp and walk-ins land here.">
        <div className="os-segmented" role="group" aria-label="Opening phase">
          <button type="button" className={phase === "pre" ? "is-selected" : ""} aria-pressed={phase === "pre"} onClick={() => setPhase("pre")}>Before opening</button>
          <button type="button" className={phase === "post" ? "is-selected" : ""} aria-pressed={phase === "post"} onClick={() => setPhase("post")}>After opening</button>
        </div>
        <button type="button" className="os-button primary" onClick={onAdd}><Plus size={16} /> Add lead</button>
      </PageHeader>
      {phase === "post"
        ? <div className="os-alert"><b>After opening:</b> no calls for every lead. A welcome email goes out, they send details, and once cabins are full new people join the waitlist (target 50 to 70).</div>
        : <p className="os-note os-lead-note">Before opening: call every lead, send the founder video in one click, then the form and a visit.</p>}
      <div className="os-kanban" aria-label="Lead stages">
        {stageNames.map((name, stage) => {
          const stageLeads = leads.filter((lead) => lead.stage === stage);
          return (
            <section className="os-kanban-column" key={name} aria-label={`${name} leads`}>
              <h2>{phase === "post" && stage === 1 ? "Email sent" : name}<span>{stageLeads.length}</span></h2>
              {stageLeads.map((lead) => (
                <article className="os-lead-card" key={lead.id}>
                  <strong>{lead.name}</strong>
                  <small>{lead.phone} · {lead.source}</small>
                  <small>{lead.note}</small>
                  <div className="os-card-actions">
                    {stage > 0 && stage < 6 && <button type="button" className="os-button small" aria-label={`Move ${lead.name} to previous stage`} onClick={() => onMove(lead.id, -1)}><ArrowLeft size={14} /></button>}
                    {stage < 5
                      ? <button type="button" className="os-button primary small os-push" onClick={() => onMove(lead.id, 1)}>{phase === "post" && stage === 0 ? "Send email" : nextActions[stage]}</button>
                      : stage === 5
                        ? <span className="os-tag green os-push">Member</span>
                        : <button type="button" className="os-button small os-push" onClick={() => onOfferSeat(lead.name)}>Offer a seat</button>}
                    {stage < 5 && <button type="button" className="os-button small" title="Waitlist" aria-label={`Move ${lead.name} to waitlist`} onClick={() => onWaitlist(lead.id, lead.name)}><Pause size={14} /></button>}
                  </div>
                </article>
              ))}
            </section>
          );
        })}
      </div>
    </>
  );
}

function Dashboard({ leads }: { leads: Lead[] }) {
  const leadTotal = leads.length;
  return (
    <>
      <PageHeader title="Dashboard" description="Soft opening week · Fri, 15 Jan" />
      <div className="os-grid os-grid-four">
        <StatCard label="Hours booked, 7 days" value="27.5" detail="2% of cabin hours" />
        <StatCard label="Active members" value="5" detail="8 people with access" />
        <StatCard label="Cash collected, Jan" value="₹85,000" detail="Plans, ROC, seats, guests" />
        <StatCard label="ROC registered" value="6 / 80" detail="7.5% of available addresses" meter={7.5} />
      </div>
      <div className="os-grid os-grid-two os-section-gap">
        <section className="os-card os-pad">
          <h2 className="os-card-title">When people book</h2>
          <div className="os-bars" aria-label="Sample bookings by hour">
            {[["8a", 26], ["9a", 58], ["10a", 76], ["11a", 42], ["12p", 32], ["1p", 38], ["2p", 56], ["3p", 34], ["4p", 22], ["5p", 48], ["6p", 29], ["7p", 17]].map(([label, height], index) => (
              <div className="os-bar" key={label}><i className={index < 3 || index > 9 ? "happy" : ""} style={{ height: `${height}%` }} /><span>{label}</span></div>
            ))}
          </div>
          <div className="os-legend"><span><i className="happy" />Happy hours</span><span><i />Regular</span></div>
        </section>
        <section className="os-card os-pad">
          <h2 className="os-card-title">Lead pipeline</h2>
          {stageNames.map((stage, index) => {
            const count = leads.filter((lead) => lead.stage === index).length;
            return <div className="os-pipeline-row" key={stage}><span>{stage}</span><Meter value={count / Math.max(1, leadTotal) * 100} /><b>{count}</b></div>;
          })}
        </section>
      </div>
      <div className="os-grid os-grid-two os-section-gap">
        <StatCard label="Credits outstanding" value="50.5" detail="Unused across members. Refunds are credits, never cash." />
        <StatCard label="Seats W1 to W40" value="8 / 40" detail="Fixed seats taken · ROC addresses use the same codes" />
      </div>
    </>
  );
}

function StatCard({ label, value, detail, meter }: { label: string; value: string; detail: string; meter?: number }) {
  return <section className="os-card os-pad os-kpi"><div className="os-kpi-label">{label}</div><div className="os-kpi-value">{value}</div><div className="os-kpi-detail">{detail}</div>{meter !== undefined && <Meter value={meter} />}</section>;
}

function Meter({ value }: { value: number }) {
  return <div className="os-meter"><i style={{ width: `${Math.min(100, Math.max(0, value))}%` }} /></div>;
}

function MembersPage({ onPitch }: { onPitch: (company: string) => void }) {
  return (
    <>
      <PageHeader title="Members" description={`${accounts.length} accounts. Credits belong to the company; people are authorized on day one.`} />
      <div className="os-card os-table-wrap"><table className="os-table"><thead><tr><th>Account</th><th>People</th><th>Plan</th><th>Credits used</th><th>Bookings</th><th>ROC</th></tr></thead><tbody>
        {accounts.map((account) => {
          const [used, total] = account.credits.split(" / ").map(Number);
          return <tr key={account.company}>
            <td><b>{account.company}</b><small>{account.type}</small></td>
            <td>{account.people.split(", ").map((person) => <span className="os-person" key={person}>{person}</span>)}</td>
            <td>{account.plan}<small>{account.plan === "Ultimate" ? "On request" : fmtInr(({ Essential: 2500, Plus: 3500, Premium: 7000 } as Record<string, number>)[account.plan])}</small></td>
            <td><div className="os-credit-cell"><Meter value={used / total * 100} /><small>{account.credits}</small></div></td>
            <td>{account.bookings}</td>
            <td>{account.roc ? <span className="os-tag green">{account.roc}</span> : <button type="button" className="os-button small" onClick={() => onPitch(account.company)}>Pitch ROC</button>}</td>
          </tr>;
        })}
      </tbody></table></div>
    </>
  );
}

function BookingsPage({ filter, setFilter }: { filter: string; setFilter: (filter: string) => void }) {
  const filters = ["all", "confirmed", "checked in", "completed", "cancelled"];
  const visible = bookings.filter((booking) => filter === "all" || booking.status === filter);
  return (
    <>
      <PageHeader title="Bookings" description="Every channel in one list.">
        <div className="os-chips">{filters.map((item) => <button type="button" key={item} className={`os-chip${filter === item ? " is-active" : ""}`} onClick={() => setFilter(item)}>{item}</button>)}</div>
      </PageHeader>
      <div className="os-card os-table-wrap"><table className="os-table"><thead><tr><th>For</th><th>Account</th><th>Cabin</th><th>When</th><th>Paid</th><th>Source</th><th>Status</th></tr></thead><tbody>
        {visible.map((booking, index) => <tr key={`${booking.person}-${booking.space}-${index}`}>
          <td><b>{booking.person}</b></td><td>{booking.account}</td><td>{booking.space}</td><td>{booking.when}</td><td>{booking.paid}</td>
          <td><span className="os-tag">{booking.source}</span></td><td><span className={`os-tag ${booking.status === "completed" || booking.status === "checked in" ? "green" : ""}`}>{booking.status}</span></td>
        </tr>)}
      </tbody></table></div>
    </>
  );
}

function SpacesPage({ activeSpaces, onToggle }: { activeSpaces: string[]; onToggle: (code: string) => void }) {
  const occupiedSeats = new Set(["W7", "W8", "W9", "W10", "W11", "W14", "W20", "W21"]);
  const rocSeats = new Set(["W1", "W2", "W3", "W4", "W5", "W6"]);
  return (
    <>
      <PageHeader title="Spaces and seats" description="Hourly booking runs on cabins only. Layout is a sample until the floor plan is final." />
      {floors.map((floor) => <section key={floor.name}>
        <h2 className="os-section-title">{floor.name}</h2>
        <div className="os-card os-table-wrap os-floor-table"><table className="os-table"><thead><tr><th>Code</th><th>Type</th><th>Seats</th><th>Credits per hour</th><th>Who can book</th><th>Status</th></tr></thead><tbody>
          {floor.spaces.map((space) => <tr key={space.code}>
            <td><b>{space.code}</b></td><td>{space.type}<small>{space.key === "cub" ? "No privacy" : space.key === "cab" ? "1+2, private" : space.key === "big" ? "Bigger teams" : space.key === "hall" ? "Weekend events" : "Monthly lease"}</small></td><td>{space.seats}</td>
            <td>{space.credits === "Not hourly" ? <span className="os-muted">Not hourly</span> : <input className="os-inline-input" type="number" step="0.25" defaultValue={space.credits} aria-label={`${space.type} credits per hour`} />}</td>
            <td>{space.access}</td><td>{space.credits === "Not hourly" ? <span className="os-tag muted">{space.key === "hall" ? "Events" : "Leased"}</span> : <button type="button" className={`os-button small ${activeSpaces.includes(space.code) ? "green-button" : "danger-button"}`} onClick={() => onToggle(space.code)}>{activeSpaces.includes(space.code) ? "Open" : "Closed"}</button>}</td>
          </tr>)}
        </tbody></table></div>
      </section>)}
      <h2 className="os-section-title">Open workspace W1 to W40</h2>
      <section className="os-card os-pad">
        <p className="os-muted os-small os-seat-intro">Monthly fixed seats (₹5,000) and the seat each ROC company&apos;s address points to. Not bookable by the hour.</p>
        <div className="os-desks">{Array.from({ length: 40 }, (_, index) => {
          const code = `W${index + 1}`;
          return <div key={code} className={`os-desk${rocSeats.has(code) ? " roc" : occupiedSeats.has(code) ? " occupied" : ""}`} title={rocSeats.has(code) ? `ROC: ${code}` : occupiedSeats.has(code) ? "Fixed seat taken" : "Free"}>{code}</div>;
        })}</div>
        <div className="os-legend"><span><i className="roc" />ROC address</span><span><i className="occupied" />Fixed seat taken</span><span><i />Free</span></div>
      </section>
    </>
  );
}

function RulesPage({ onPublish }: { onPublish: () => void }) {
  const plans = [
    ["Essential", "₹2,500", "5", "1", "First floor"],
    ["Plus", "₹3,500", "10", "2", "First floor"],
    ["Premium", "₹7,000", "20", "3", "Both floors"],
    ["Ultimate", "On request", "30", "5", "All"],
  ];
  return (
    <>
      <PageHeader title="Plans and rules" description="Change a number and the app and the bot use it right away.">
        <button type="button" className="os-button success" onClick={onPublish}>Publish to website</button>
      </PageHeader>
      <div className="os-grid os-grid-two">
        <section className="os-card os-pad">
          <h2 className="os-card-title">Happy hours</h2>
          <div className="os-rule-window"><span className="os-tag green">Window 1</span><select defaultValue="8"><option value="8">8 am</option></select><span>to</span><select defaultValue="11"><option value="11">11 am</option></select></div>
          <div className="os-rule-window"><span className="os-tag green">Window 2</span><select defaultValue="20"><option value="20">8 pm</option></select><span>to</span><select defaultValue="23"><option value="23">11 pm</option></select></div>
          <Field label="Credits per happy hour" type="number" defaultValue="0.75" />
          <Field label="Booking opens (days ahead)" type="number" defaultValue="7" />
        </section>
        <section className="os-card os-pad">
          <h2 className="os-card-title">Cancellation, reminders, extensions</h2>
          <div className="os-form-grid">
            <Field label="All credits back if cancelled (hours before)" type="number" defaultValue="24" />
            <label className="os-field">Credits back after that <span className="os-tag orange">50% or 70%?</span><select defaultValue="0.5"><option value="0.5">50%</option><option value="0.7">70%</option></select></label>
            <label className="os-field">Morning reminder at<select defaultValue="8"><option>7 am</option><option>8 am</option><option>9 am</option></select></label>
            <Field label="End-of-slot alert (minutes)" type="number" defaultValue="15" />
            <Field label="Extension step (minutes)" type="number" defaultValue="30" />
            <Field label="Rollover %" type="number" defaultValue="10" />
            <label className="os-field">Guest rate ₹/hr <span className="os-tag orange">sample</span><input type="number" defaultValue="450" /></label>
            <label className="os-field">Top-up ₹/credit <span className="os-tag orange">sample</span><input type="number" defaultValue="400" /></label>
          </div>
          <p className="os-note">Refunds are always credits to the wallet, never cash.</p>
        </section>
      </div>
      <h2 className="os-section-title">Plans</h2>
      <div className="os-card os-table-wrap"><table className="os-table"><thead><tr><th>Plan</th><th>₹ a month</th><th>Credits</th><th>People</th><th>Cabins</th></tr></thead><tbody>{plans.map((plan) => <tr key={plan[0]}><td><b>{plan[0]}</b></td><td>{plan[1]}</td><td>{plan[2]}</td><td>{plan[3]}</td><td>{plan[4]}</td></tr>)}</tbody></table></div>
      <h2 className="os-section-title">Monthly products</h2>
      <div className="os-card os-table-wrap"><table className="os-table"><tbody>{monthlyProducts.map(([name, description, price]) => <tr key={name}><td><b>{name}</b><small>{description}</small></td><td className="os-price-cell">{price}{price !== "On request" && " /month"}</td></tr>)}</tbody></table></div>
    </>
  );
}

function Field({ label, type, defaultValue }: { label: string; type: string; defaultValue: string }) {
  return <label className="os-field">{label}<input type={type} defaultValue={defaultValue} /></label>;
}

function RocPage({ onExport }: { onExport: () => void }) {
  return (
    <>
      <PageHeader title="ROC register" description="Companies using Corner Coworks as their registered office. Each points to one seat, W1 to W40. Capped at 80.">
        <button type="button" className="os-button primary" onClick={onExport}><Download size={15} /> Export for CA / CS</button>
      </PageHeader>
      <section className="os-card os-pad os-roc-summary">
        <div><b>6 of 80 used</b><span>12 month lock-in, paid in advance, one agreement per seat</span></div>
        <Meter value={7.5} />
      </section>
      <div className="os-card os-table-wrap"><table className="os-table"><thead><tr><th>Company</th><th>GSTIN</th><th>Address seat</th><th>Lock-in</th><th>Board</th></tr></thead><tbody>
        {rocRows.map((row) => <tr key={row.company}>
          <td><b>{row.company}</b><small>{row.type}</small></td><td className="os-muted">{row.gst}</td>
          <td><span className="os-tag green">{row.seat}</span><span className="os-seat-address">{row.seat}, First floor, Corner Coworks</span></td>
          <td><div className="os-credit-cell"><Meter value={row.months / 12 * 100} /><small>{row.months} months left</small></div></td>
          <td><span className={`os-tag ${row.board ? "green" : "muted"}`}>{row.board ? "Shown" : "No"}</span></td>
        </tr>)}
      </tbody></table></div>
      <p className="os-note"><span className="os-tag orange">To confirm</span> Exact fields come from the company secretary.</p>
    </>
  );
}

function PaymentsPage() {
  return (
    <>
      <PageHeader title="Payments" description="Through Razorpay. GST invoices go out automatically. Refunds are issued as credits, never cash." />
      <div className="os-card os-table-wrap"><table className="os-table"><thead><tr><th>Date</th><th>From</th><th>For</th><th>Mode</th><th className="os-right">Amount</th><th className="os-right">GST 18%</th></tr></thead><tbody>
        {payments.map((payment) => <tr key={`${payment.from}-${payment.for}`}><td className="os-muted">{payment.date}</td><td><b>{payment.from}</b></td><td>{payment.for}</td><td><span className="os-tag">{payment.mode}</span></td><td className="os-right"><b>{fmtInr(payment.amount)}</b></td><td className="os-right os-muted">{fmtInr(payment.amount * 0.18)}</td></tr>)}
      </tbody></table></div>
    </>
  );
}
