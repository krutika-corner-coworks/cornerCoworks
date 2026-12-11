"use client";

import Image from "next/image";
import { useState, type FormEvent, type ReactNode } from "react";
import {
  Armchair,
  CalendarDays,
  CreditCard,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  SlidersHorizontal,
  Users,
  X,
} from "lucide-react";
import styles from "./admin-workspace.module.css";

type AdminPage = "dash" | "leads" | "members" | "bookings" | "spaces" | "rules" | "roc" | "payments";
type Lead = { id: string; name: string; phone: string; source: string; stage: number; note: string };
type Booking = { name: string; account: string; cabin: string; when: string; paid: string; source: string; status: string };

const stages = ["New", "Called", "Video sent", "Form filled", "Visit booked", "Member", "Waitlist"];
const nextActions = ["Mark called", "Send video", "Form filled", "Book visit", "Convert"];
const navigation = [
  { id: "dash", label: "Dashboard", icon: LayoutDashboard },
  { id: "leads", label: "Leads", icon: Users },
  { id: "members", label: "Members", icon: Users },
  { id: "bookings", label: "Bookings", icon: CalendarDays },
  { id: "spaces", label: "Spaces and seats", icon: Armchair },
  { id: "rules", label: "Plans and rules", icon: SlidersHorizontal },
  { id: "roc", label: "ROC register", icon: FileText },
  { id: "payments", label: "Payments", icon: CreditCard },
] satisfies { id: AdminPage; label: string; icon: typeof LayoutDashboard }[];

const initialLeads: Lead[] = [
  { id: "l1", name: "Sanjay Rathore", phone: "98271 55210", source: "Website form", stage: 0, note: "GST consultant" },
  { id: "l2", name: "Meera Iyer", phone: "99819 03344", source: "BNI list", stage: 0, note: "HR consultant" },
  { id: "l3", name: "Vikas Dubey", phone: "97540 11908", source: "Instagram", stage: 1, note: "Wants 2 hrs a day" },
  { id: "l4", name: "Farhan Ali", phone: "98933 20871", source: "BNI list", stage: 2, note: "Video sent Tue" },
  { id: "l5", name: "Kirti Jain", phone: "94068 77311", source: "Website form", stage: 3, note: "Team of 3, ROC needed" },
  { id: "l6", name: "Deepak Soni", phone: "99266 41027", source: "Referral: Rohan", stage: 4, note: "Visit Sat 11 am" },
  { id: "l7", name: "Ankita Raghuvanshi", phone: "98261 90455", source: "WhatsApp", stage: 1, note: "Asked about plans" },
];

const memberRows = [
  { company: "Mehta & Associates", type: "LLP", people: ["Rohan Mehta", "Sunil Mehta"], plan: "Premium", price: "₹7,000", used: 5.5, total: 20, bookings: 5, roc: "W1" },
  { company: "Priya Shrivastava", type: "Individual", people: ["Priya Shrivastava"], plan: "Essential", price: "₹2,500", used: 3, total: 5, bookings: 3, roc: "" },
  { company: "Joshi Wealth", type: "Sole proprietor", people: ["Anil Joshi"], plan: "Plus", price: "₹3,500", used: 2, total: 10, bookings: 4, roc: "W2" },
  { company: "Kapoor Labs", type: "Private limited", people: ["Neha Kapoor", "Arjun Rao", "Meenal Das"], plan: "Ultimate", price: "On request", used: 8, total: 30, bookings: 4, roc: "W3" },
  { company: "Tiwari Finserv", type: "Sole proprietor", people: ["Rakesh Tiwari"], plan: "Essential", price: "₹2,500", used: 1, total: 5, bookings: 1, roc: "" },
];

const bookingRows: Booking[] = [
  { name: "Rohan Mehta", account: "Mehta & Associates", cabin: "F2", when: "Today, 10 am to 12 pm", paid: "2 cr", source: "web", status: "confirmed" },
  { name: "Priya Shrivastava", account: "Priya Shrivastava", cabin: "Q1", when: "Today, 9 am to 12 pm", paid: "3 cr", source: "whatsapp", status: "checked in" },
  { name: "Anil Joshi", account: "Joshi Wealth", cabin: "F3", when: "Today, 11 am to 1 pm", paid: "2 cr", source: "web", status: "confirmed" },
  { name: "Arjun Rao", account: "Kapoor Labs", cabin: "S5", when: "Today, 2 pm to 5 pm", paid: "3 cr", source: "whatsapp", status: "confirmed" },
  { name: "Rakesh Tiwari", account: "Tiwari Finserv", cabin: "F1", when: "Today, 12 pm to 1 pm", paid: "1 cr", source: "web", status: "confirmed" },
  { name: "Priya Shrivastava", account: "Priya Shrivastava", cabin: "Q2", when: "Today, 3 pm to 5 pm", paid: "2 cr", source: "whatsapp", status: "confirmed" },
  { name: "Neha Kapoor", account: "Kapoor Labs", cabin: "S2", when: "Today, 8:30 am to 10 am", paid: "1.5 cr", source: "web", status: "checked in" },
  { name: "Kirti Jain", account: "Guest", cabin: "F4", when: "Today, 4 pm to 6 pm", paid: "₹900", source: "whatsapp", status: "awaiting entry" },
  { name: "Sunil Mehta", account: "Mehta & Associates", cabin: "S1", when: "Tomorrow, 10 am to 12 pm", paid: "2 cr", source: "web", status: "confirmed" },
  { name: "Meenal Das", account: "Kapoor Labs", cabin: "S3", when: "Tomorrow, 9 am to 1 pm", paid: "4 cr", source: "whatsapp", status: "confirmed" },
  { name: "Anil Joshi", account: "Joshi Wealth", cabin: "F4", when: "Sat, 17 Jan, 5 pm to 6 pm", paid: "1 cr", source: "web", status: "confirmed" },
  { name: "Rohan Mehta", account: "Mehta & Associates", cabin: "F2", when: "Sun, 18 Jan, 11 am to 1 pm", paid: "2 cr", source: "whatsapp", status: "confirmed" },
  { name: "Priya Shrivastava", account: "Priya Shrivastava", cabin: "Q1", when: "Sat, 17 Jan, 10 am to 12 pm", paid: "2 cr", source: "web", status: "completed" },
];

const floorRows = [
  {
    name: "First floor",
    spaces: [
      { code: "Q1", type: "Open cubicle", note: "No privacy", seats: 2, credits: "1", access: "All plans", status: "Open" },
      { code: "Q2", type: "Open cubicle", note: "No privacy", seats: 2, credits: "1", access: "All plans", status: "Open" },
      { code: "Q3", type: "Open cubicle", note: "No privacy", seats: 2, credits: "1", access: "All plans", status: "Open" },
      { code: "F1", type: "Cabin", note: "1+2, private", seats: 3, credits: "1", access: "All plans", status: "Open" },
      { code: "F2", type: "Cabin", note: "1+2, private", seats: 3, credits: "1", access: "All plans", status: "Open" },
      { code: "F3", type: "Cabin", note: "1+2, private", seats: 3, credits: "1", access: "All plans", status: "Open" },
      { code: "F4", type: "Cabin", note: "1+2, private", seats: 3, credits: "1", access: "All plans", status: "Open" },
      { code: "F5", type: "Large cabin", note: "Bigger teams", seats: 5, credits: "1.5", access: "Premium and up", status: "Open" },
      { code: "HALL", type: "Events hall", note: "Weekend events", seats: 15, credits: "Not hourly", access: "Admin only", status: "Events" },
    ],
  },
  {
    name: "Second floor",
    spaces: [
      { code: "S1", type: "Cabin", note: "1+2, private", seats: 3, credits: "1", access: "Premium and up", status: "Open" },
      { code: "S2", type: "Cabin", note: "1+2, private", seats: 3, credits: "1", access: "Premium and up", status: "Open" },
      { code: "S3", type: "Cabin", note: "1+2, private", seats: 3, credits: "1", access: "Premium and up", status: "Open" },
      { code: "S4", type: "Cabin", note: "1+2, private", seats: 3, credits: "1", access: "Premium and up", status: "Open" },
      { code: "S5", type: "Large cabin", note: "Bigger teams", seats: 5, credits: "1.5", access: "Ultimate", status: "Open" },
    ],
  },
  {
    name: "Third floor",
    spaces: [
      { code: "E1", type: "Enterprise cabin", note: "Monthly lease", seats: 6, credits: "Not hourly", access: "Verma Associates", status: "Leased" },
      { code: "E2", type: "Enterprise cabin", note: "Monthly lease", seats: 6, credits: "Not hourly", access: "Admin only", status: "Leased" },
    ],
  },
];

const rocRows = [
  { company: "Mehta & Associates", type: "LLP", gst: "23ABCPM1234K1Z5", seat: "W1", people: "Rohan Mehta, Sunil Mehta", months: 11, board: "Shown" },
  { company: "Joshi Wealth", type: "Sole proprietor", gst: "23AAKPJ5521L1Z2", seat: "W2", people: "Anil Joshi", months: 11, board: "Shown" },
  { company: "Kapoor Labs", type: "Private limited", gst: "23AAHCK4410P1Z3", seat: "W3", people: "Neha Kapoor, Arjun Rao, Meenal Das", months: 9, board: "Shown" },
  { company: "Verma Associates", type: "Address only", gst: "23AAFFV3321M1Z1", seat: "W4", people: "-", months: 8, board: "Shown" },
  { company: "Nirmal Exports", type: "Address only", gst: "23AAHCN7740R1Z4", seat: "W5", people: "-", months: 10, board: "Shown" },
  { company: "Sharma Infra", type: "Address only", gst: "23ABRFS2290K1Z7", seat: "W6", people: "-", months: 6, board: "Shown" },
];

const payments = [
  { date: "1 Jan", from: "Mehta & Associates", for: "Premium, January", mode: "Auto-renew", amount: 7000 },
  { date: "1 Jan", from: "Mehta & Associates", for: "ROC 12 month lock-in", mode: "Razorpay", amount: 30000 },
  { date: "3 Jan", from: "Priya Shrivastava", for: "Essential, January", mode: "UPI", amount: 2500 },
  { date: "4 Jan", from: "Joshi Wealth", for: "Plus, January", mode: "Auto-renew", amount: 3500 },
  { date: "2 Jan", from: "Verma Associates", for: "Enterprise cabin E1, January", mode: "Bank transfer", amount: 32000 },
  { date: "2 Jan", from: "Open Labs", for: "Fixed seats W10, W11", mode: "Razorpay", amount: 10000 },
  { date: "15 Jan", from: "Kirti Jain", for: "Guest F4, 2 hr", mode: "UPI link", amount: 900 },
];

const seatOccupants: Record<string, string> = {
  W7: "Aakash Verma",
  W8: "Ritu Sen",
  W9: "Deep Malviya",
  W10: "Open Labs",
  W11: "Open Labs",
  W14: "Harsh Patel",
  W20: "Ishita Rao",
  W21: "Ishita Rao",
};

const formatInr = (amount: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);

function PageHeader({ title, description, children }: { title: string; description: string; children?: ReactNode }) {
  return (
    <div className={styles.pageHeader}>
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {children}
    </div>
  );
}

function DataTable({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`${styles.card} ${styles.tableCard} ${className}`}>
      <div className={styles.tableWrap}>
        <table className={styles.table}>{children}</table>
      </div>
    </div>
  );
}

export default function AdminWorkspace({ onSignOut }: { onSignOut: () => Promise<void> }) {
  const [activePage, setActivePage] = useState<AdminPage>("dash");
  const [leads, setLeads] = useState<Lead[]>(initialLeads);
  const [leadMode, setLeadMode] = useState<"pre" | "post">("pre");
  const [bookingFilter, setBookingFilter] = useState("all");
  const [toastMessage, setToastMessage] = useState("");
  const [addLeadOpen, setAddLeadOpen] = useState(false);
  const [newLeadName, setNewLeadName] = useState("");
  const [newLeadPhone, setNewLeadPhone] = useState("");
  const [newLeadSource, setNewLeadSource] = useState("BNI list");
  const [spaceStatus, setSpaceStatus] = useState<Record<string, boolean>>({});
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const showToast = (message: string) => {
    setToastMessage(message);
    window.setTimeout(() => setToastMessage(""), 3000);
  };

  const signOut = async () => {
    try {
      await onSignOut();
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not sign out.");
    }
  };

  const moveLead = (id: string, delta: number) => {
    setLeads((current) =>
      current.map((lead) =>
        lead.id === id ? { ...lead, stage: Math.max(0, Math.min(5, lead.stage + delta)) } : lead,
      ),
    );
    const lead = leads.find((item) => item.id === id);
    if (lead && delta > 0) showToast(`${lead.name} moved to ${stages[Math.min(5, lead.stage + delta)]}.`);
  };

  const sendToWaitlist = (lead: Lead) => {
    setLeads((current) => current.map((item) => (item.id === lead.id ? { ...item, stage: 6 } : item)));
    showToast(`${lead.name} added to the waitlist.`);
  };

  const addLead = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = newLeadName.trim();
    if (!name) return;
    setLeads((current) => [
      { id: `l${Date.now()}`, name, phone: newLeadPhone.trim() || "-", source: newLeadSource, stage: 0, note: "Added by admin" },
      ...current,
    ]);
    setNewLeadName("");
    setNewLeadPhone("");
    setNewLeadSource("BNI list");
    setAddLeadOpen(false);
    showToast(`${name} added to the lead pipeline.`);
  };

  const exportRoc = () => {
    const csvRows = [
      "Company,Type,GSTIN,Address seat,Address line,Lock-in month,Authorized people",
      ...rocRows.map((row) =>
        [row.company, row.type, row.gst, row.seat, `"${row.seat}, First floor, Corner Coworks, MP Nagar, Bhopal"`, `${12 - row.months} of 12`, `"${row.people}"`].join(","),
      ),
    ];
    const blob = new Blob([csvRows.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "corner-coworks-roc-register.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const renderDashboard = () => {
    const totalCash = payments.reduce((sum, payment) => sum + payment.amount, 0);
    const people = memberRows.reduce((sum, account) => sum + account.people.length, 0);
    const bookedHours = 27.5;
    const activeSeats = Object.keys(seatOccupants).length;
    const chartBars = [1, 3, 5, 2, 1, 4, 5, 3, 4, 2, 2, 1, 2, 1, 1];
    const hourLabels = ["8a", "9a", "10a", "11a", "12p", "1p", "2p", "3p", "4p", "5p", "6p", "7p", "8p", "9p", "10p"];
    const stageCounts = stages.map((_, index) => leads.filter((lead) => lead.stage === index).length);
    const rocCount = rocRows.length;

    return (
      <>
        <PageHeader title="Dashboard" description="Soft opening week · Fri, 15 Jan 2027" />
        <div className={`${styles.grid} ${styles.fourColumns}`}>
          <article className={`${styles.card} ${styles.cardPadding} ${styles.kpi}`}>
            <div className={styles.metricLabel}>Hours booked, 7 days</div>
            <div className={styles.metricValue}>{bookedHours.toFixed(1)}</div>
            <div className={styles.metricSub}>2% of cabin hours</div>
          </article>
          <article className={`${styles.card} ${styles.cardPadding} ${styles.kpi}`}>
            <div className={styles.metricLabel}>Active members</div>
            <div className={styles.metricValue}>{memberRows.length}</div>
            <div className={styles.metricSub}>{people} people with access</div>
          </article>
          <article className={`${styles.card} ${styles.cardPadding} ${styles.kpi}`}>
            <div className={styles.metricLabel}>Cash collected, Jan</div>
            <div className={styles.metricValue}>{formatInr(totalCash)}</div>
            <div className={styles.metricSub}>Plans, ROC, seats, guests</div>
          </article>
          <article className={`${styles.card} ${styles.cardPadding} ${styles.kpi}`}>
            <div className={styles.metricLabel}>ROC registered</div>
            <div className={styles.metricValue}>{rocCount} / 80</div>
            <Meter value={(rocCount / 80) * 100} />
          </article>
        </div>

        <div className={`${styles.grid} ${styles.twoColumns} ${styles.sectionSpacing}`}>
          <section className={`${styles.card} ${styles.cardPadding}`}>
            <h2 className={styles.cardTitle}>When people book</h2>
            <div className={styles.bars}>
              {chartBars.map((value, index) => (
                <div className={styles.bar} key={hourLabels[index]}>
                  <i className={index < 3 || index > 11 ? styles.happyBar : ""} style={{ height: `${(value / 5) * 100}%` }} />
                  <span>{hourLabels[index]}</span>
                </div>
              ))}
            </div>
            <div className={styles.legend}>
              <span><i className={styles.legendHappy} />Happy hours</span>
              <span><i className={styles.legendRegular} />Regular</span>
            </div>
          </section>
          <section className={`${styles.card} ${styles.cardPadding}`}>
            <h2 className={styles.cardTitle}>Lead pipeline</h2>
            {stages.map((stage, index) => (
              <div className={styles.pipelineRow} key={stage}>
                <span>{stage}</span>
                <Meter value={(stageCounts[index] / Math.max(1, leads.length)) * 100} variant={index === 5 ? "green" : index === 6 ? "gold" : "navy"} />
                <b>{stageCounts[index]}</b>
              </div>
            ))}
          </section>
        </div>

        <div className={`${styles.grid} ${styles.twoColumns} ${styles.sectionSpacing}`}>
          <article className={`${styles.card} ${styles.cardPadding} ${styles.kpi}`}>
            <div className={styles.metricLabel}>Credits outstanding</div>
            <div className={styles.metricValue}>50.5</div>
            <div className={styles.metricSub}>Unused across members. Refunds are credits, never cash.</div>
          </article>
          <article className={`${styles.card} ${styles.cardPadding} ${styles.kpi}`}>
            <div className={styles.metricLabel}>Seats W1 to W40</div>
            <div className={styles.metricValue}>{activeSeats} / 40</div>
            <div className={styles.metricSub}>Fixed seats taken · ROC addresses use the same codes</div>
          </article>
        </div>
      </>
    );
  };

  const renderLeads = () => (
    <>
      <PageHeader title="Leads" description="Website form, BNI list, WhatsApp and walk-ins land here.">
        <div className={styles.headerActions}>
          <div className={styles.segment}>
            <button className={leadMode === "pre" ? styles.segmentActive : ""} onClick={() => setLeadMode("pre")}>Before opening</button>
            <button className={leadMode === "post" ? styles.segmentActive : ""} onClick={() => setLeadMode("post")}>After opening</button>
          </div>
          <button className={`${styles.button} ${styles.primary}`} onClick={() => setAddLeadOpen(true)}>Add lead</button>
        </div>
      </PageHeader>
      {leadMode === "post" ? (
        <div className={styles.alert}><b>After opening:</b> no calls for every lead. A welcome email goes out, they send details, and once cabins are full new people join the waitlist (target 50 to 70).</div>
      ) : (
        <p className={styles.note}>Before opening: call every lead, send the founder video in one click, then the form and a visit.</p>
      )}
      <div className={styles.kanban}>
        {stages.map((stage, index) => {
          const columnLeads = leads.filter((lead) => lead.stage === index);
          const heading = leadMode === "post" && index === 1 ? "Email sent" : stage;
          return (
            <section className={styles.leadColumn} key={stage}>
              <h2 className={styles.leadColumnTitle}>{heading}<span>{columnLeads.length}</span></h2>
              {columnLeads.map((lead) => (
                <article className={styles.leadCard} key={lead.id}>
                  <b>{lead.name}</b>
                  <small>{lead.phone} · {lead.source}</small>
                  <small>{lead.note}</small>
                  <div className={styles.leadActions}>
                    {index > 0 && index < 6 && <button className={styles.buttonSmall} onClick={() => moveLead(lead.id, -1)} aria-label={`Move ${lead.name} back`}>←</button>}
                    {index < 5 && <button className={`${styles.buttonSmall} ${styles.primary} ${styles.pushRight}`} onClick={() => moveLead(lead.id, 1)}>{leadMode === "post" && index === 0 ? "Send email" : nextActions[index]}</button>}
                    {index === 5 && <span className={`${styles.tag} ${styles.tagGreen} ${styles.pushRight}`}>Member</span>}
                    {index === 6 && <button className={`${styles.buttonSmall} ${styles.pushRight}`} onClick={() => showToast(`Seat offer prepared for ${lead.name}.`)}>Offer a seat</button>}
                    {index < 5 && <button className={styles.buttonSmall} title="Move to waitlist" onClick={() => sendToWaitlist(lead)}>⏸</button>}
                  </div>
                </article>
              ))}
            </section>
          );
        })}
      </div>
    </>
  );

  const renderMembers = () => (
    <>
      <PageHeader title="Members" description={`${memberRows.length} accounts. Credits belong to the company; people are authorized on day one.`} />
      <DataTable>
        <thead><tr><th>Account</th><th>People</th><th>Plan</th><th>Credits used</th><th>Bookings</th><th>ROC</th></tr></thead>
        <tbody>
          {memberRows.map((account) => (
            <tr key={account.company}>
              <td><b>{account.company}</b><div className={styles.mutedSmall}>{account.type}</div></td>
              <td className={styles.small}>{account.people.map((person) => <span className={styles.personLine} key={person}>{person}</span>)}</td>
              <td>{account.plan}<div className={styles.mutedSmall}>{account.price}</div></td>
              <td><span className={styles.progressBar}><i style={{ width: `${Math.min(100, (account.used / account.total) * 100)}%` }} /></span><span className={styles.inlineSmall}>{account.used}/{account.total} cr</span></td>
              <td>{account.bookings}</td>
              <td>{account.roc ? <span className={`${styles.tag} ${styles.tagGreen}`}>{account.roc}</span> : <button className={`${styles.buttonSmall}`} onClick={() => showToast(`ROC offer prepared for ${account.company}.`)}>Pitch ROC</button>}</td>
            </tr>
          ))}
        </tbody>
      </DataTable>
    </>
  );

  const renderBookings = () => {
    const filters = ["all", "confirmed", "checkedin", "completed", "cancelled"];
    const filteredBookings = bookingRows.filter((booking) => bookingFilter === "all" || booking.status.replace(" ", "") === bookingFilter);
    return (
      <>
        <PageHeader title="Bookings" description="Every channel in one list.">
          <div className={styles.chips}>
            {filters.map((filter) => (
              <button className={`${styles.chip} ${bookingFilter === filter ? styles.chipActive : ""}`} key={filter} onClick={() => setBookingFilter(filter)}>
                {filter === "checkedin" ? "checked in" : filter}
              </button>
            ))}
          </div>
        </PageHeader>
        <DataTable>
          <thead><tr><th>For</th><th>Account</th><th>Cabin</th><th>When</th><th>Paid</th><th>Source</th><th>Status</th></tr></thead>
          <tbody>
            {filteredBookings.map((booking, index) => (
              <tr key={`${booking.name}-${booking.cabin}-${index}`}>
                <td><b>{booking.name}</b></td><td className={styles.small}>{booking.account}</td><td>{booking.cabin}</td><td>{booking.when}</td><td>{booking.paid}</td>
                <td><span className={styles.tag}>{booking.source}</span></td>
                <td><span className={`${styles.tag} ${booking.status === "awaiting entry" ? styles.tagWarn : booking.status === "checked in" || booking.status === "completed" ? styles.tagGreen : ""}`}>{booking.status}</span></td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      </>
    );
  };

  const renderSpaces = () => (
    <>
      <PageHeader title="Spaces and seats" description="Hourly booking runs on cabins only. Layout is a sample until the floor plan is final." />
      {floorRows.map((floor) => (
        <section key={floor.name}>
          <h2 className={styles.sectionTitle}>{floor.name}</h2>
          <DataTable className={styles.floorTable}>
            <thead><tr><th>Code</th><th>Type</th><th>Seats</th><th>Credits per hour</th><th>Who can book</th><th>Status</th></tr></thead>
            <tbody>
              {floor.spaces.map((space) => {
                const isHourly = space.credits !== "Not hourly";
                const isOpen = spaceStatus[space.code] ?? true;
                return (
                  <tr key={space.code}>
                    <td><b>{space.code}</b></td><td>{space.type}<div className={styles.mutedSmall}>{space.note}</div></td><td>{space.seats}</td><td>{isHourly ? <input className={styles.inlineInput} type="number" step="0.25" defaultValue={space.credits} aria-label={`${space.code} credits per hour`} /> : <span className={styles.muted}>Not hourly</span>}</td><td>{space.access}</td>
                    <td>{isHourly ? <button className={`${styles.buttonSmall} ${!isOpen ? styles.dangerButton : ""}`} onClick={() => setSpaceStatus((current) => ({ ...current, [space.code]: !isOpen }))}>{isOpen ? "Open" : "Closed"}</button> : <span className={`${styles.tag} ${styles.tagMuted}`}>{space.status}</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </DataTable>
        </section>
      ))}
      <h2 className={styles.sectionTitle}>Open workspace W1 to W40</h2>
      <section className={`${styles.card} ${styles.cardPadding}`}>
        <p className={styles.mutedSmall}>Monthly fixed seats (₹5,000) and the seat each ROC company&apos;s address points to. Not bookable by the hour.</p>
        <div className={styles.desks}>
          {Array.from({ length: 40 }, (_, index) => {
            const seat = `W${index + 1}`;
            const roc = rocRows.find((company) => company.seat === seat);
            const occupant = seatOccupants[seat];
            return <div className={`${styles.desk} ${roc ? styles.deskRoc : occupant ? styles.deskOccupied : ""}`} key={seat} title={roc ? `ROC: ${roc.company}` : occupant || "Free"}>{seat}</div>;
          })}
        </div>
        <div className={styles.legend}>
          <span><i className={styles.legendRoc} />ROC address</span><span><i className={styles.legendOccupied} />Fixed seat taken</span><span><i className={styles.legendFree} />Free</span>
        </div>
      </section>
    </>
  );

  const renderRules = () => (
    <>
      <PageHeader title="Plans and rules" description="Change a number and the app and the bot use it right away.">
        <button className={`${styles.button} ${styles.greenButton}`} onClick={() => showToast("Plans and prices published to the website.")}>Publish to website</button>
      </PageHeader>
      <div className={`${styles.grid} ${styles.twoColumns}`}>
        <section className={`${styles.card} ${styles.cardPadding}`}>
          <h2 className={styles.cardTitle}>Happy hours</h2>
          {[["8 am", "11 am"], ["8 pm", "11 pm"]].map((window, index) => (
            <div className={styles.row} key={window.join("-")}><span className={`${styles.tag} ${styles.tagGreen}`}>Window {index + 1}</span><select className={styles.ruleSelect} defaultValue={window[0]}><option>{window[0]}</option><option>9 am</option><option>10 am</option></select><span>to</span><select className={styles.ruleSelect} defaultValue={window[1]}><option>{window[1]}</option><option>10 pm</option><option>11 pm</option></select></div>
          ))}
          <div className={styles.field}><label>Credits per happy hour</label><input type="number" step="0.05" defaultValue="0.75" /></div>
          <div className={styles.field}><label>Booking opens (days ahead)</label><input type="number" defaultValue="7" /></div>
        </section>
        <section className={`${styles.card} ${styles.cardPadding}`}>
          <h2 className={styles.cardTitle}>Cancellation, reminders, extensions</h2>
          <div className={`${styles.grid} ${styles.twoColumns} ${styles.tightGrid}`}>
            <div className={styles.field}><label>All credits back if cancelled (hours before)</label><input type="number" defaultValue="24" /></div>
            <div className={styles.field}><label>Credits back after that <span className={`${styles.tag} ${styles.tagWarn}`}>50% or 70%?</span></label><select defaultValue="50%"><option>50%</option><option>70%</option></select></div>
            <div className={styles.field}><label>Morning reminder at</label><select defaultValue="8 am"><option>7 am</option><option>8 am</option><option>9 am</option></select></div>
            <div className={styles.field}><label>End-of-slot alert (minutes)</label><input type="number" defaultValue="15" /></div>
            <div className={styles.field}><label>Extension step (minutes)</label><input type="number" step="30" defaultValue="30" /></div>
            <div className={styles.field}><label>Rollover %</label><input type="number" defaultValue="10" /></div>
            <div className={styles.field}><label>Guest rate ₹/hr <span className={`${styles.tag} ${styles.tagWarn}`}>sample</span></label><input type="number" defaultValue="450" /></div>
            <div className={styles.field}><label>Top-up ₹/credit <span className={`${styles.tag} ${styles.tagWarn}`}>sample</span></label><input type="number" defaultValue="400" /></div>
          </div>
          <p className={styles.note}>Refunds are always credits to the wallet, never cash.</p>
        </section>
      </div>
      <h2 className={styles.sectionTitle}>Plans</h2>
      <DataTable>
        <thead><tr><th>Plan</th><th>₹ a month</th><th>Credits</th><th>People</th><th>Cabins</th></tr></thead>
        <tbody>
          {[
            ["Essential", "2500", "5", "1", "First floor"],
            ["Plus", "3500", "10", "2", "First floor"],
            ["Premium", "7000", "20", "3", "Both floors"],
            ["Ultimate", "", "30", "5", "All"],
          ].map((plan) => (
            <tr key={plan[0]}><td><b>{plan[0]}</b></td><td><input className={styles.inlineInput} type="number" defaultValue={plan[1]} placeholder="TBD" aria-label={`${plan[0]} monthly price`} /></td><td><input className={styles.inlineInput} type="number" defaultValue={plan[2]} aria-label={`${plan[0]} credits`} /></td><td><input className={styles.inlineInput} type="number" defaultValue={plan[3]} aria-label={`${plan[0]} people`} /></td><td>{plan[4]}</td></tr>
          ))}
        </tbody>
      </DataTable>
      <h2 className={styles.sectionTitle}>Monthly products</h2>
      <DataTable>
        <tbody>
          <tr><td><b>Fixed seat</b><div className={styles.mutedSmall}>Your seat in the open workspace, 9 am to 7 pm, registered under GST</div></td><td className={styles.alignRight}>₹5,000 /month</td></tr>
          <tr><td><b>Dedicated desk</b><div className={styles.mutedSmall}>Your own corner desk, kept for you only</div></td><td className={styles.alignRight}>₹9,000 /month</td></tr>
          <tr><td><b>Enterprise cabin</b><div className={styles.mutedSmall}>Third floor cabin for a whole team</div></td><td className={styles.alignRight}>On request</td></tr>
        </tbody>
      </DataTable>
    </>
  );

  const renderRoc = () => (
    <>
      <PageHeader title="ROC register" description="Companies using Corner Coworks as their registered office. Each points to one seat, W1 to W40. Capped at 80.">
        <button className={`${styles.button} ${styles.primary}`} onClick={exportRoc}>Export for CA / CS</button>
      </PageHeader>
      <section className={`${styles.card} ${styles.cardPadding} ${styles.rocSummary}`}>
        <div className={styles.row}><b>{rocRows.length} of 80 used</b><span className={`${styles.mutedSmall} ${styles.pushRight}`}>12 month lock-in, paid in advance, one agreement per seat</span></div>
        <Meter value={(rocRows.length / 80) * 100} />
      </section>
      <DataTable>
        <thead><tr><th>Company</th><th>GSTIN</th><th>Address seat</th><th>Lock-in</th><th>Board</th></tr></thead>
        <tbody>
          {rocRows.map((row) => (
            <tr key={row.company}>
              <td><b>{row.company}</b><div className={styles.mutedSmall}>{row.type}</div></td>
              <td className={styles.mutedSmall}>{row.gst}</td>
              <td><span className={`${styles.tag} ${styles.tagGreen}`}>{row.seat}</span><span className={styles.mutedInline}>{row.seat}, First floor, Corner Coworks</span></td>
              <td><span className={styles.progressBar}><i style={{ width: `${((12 - row.months) / 12) * 100}%` }} /></span><span className={styles.inlineSmall}>{row.months} months left</span></td>
              <td><span className={`${styles.tag} ${row.board === "Shown" ? styles.tagGreen : styles.tagMuted}`}>{row.board}</span></td>
            </tr>
          ))}
        </tbody>
      </DataTable>
      <p className={styles.note}><span className={`${styles.tag} ${styles.tagWarn}`}>To confirm</span>Exact fields come from the company secretary.</p>
    </>
  );

  const renderPayments = () => (
    <>
      <PageHeader title="Payments" description="Through Razorpay. GST invoices go out automatically. Refunds are issued as credits, never cash." />
      <DataTable>
        <thead><tr><th>Date</th><th>From</th><th>For</th><th>Mode</th><th className={styles.alignRight}>Amount</th><th className={styles.alignRight}>GST 18%</th></tr></thead>
        <tbody>
          {payments.map((payment) => (
            <tr key={`${payment.date}-${payment.from}-${payment.for}`}><td className={styles.muted}>{payment.date}</td><td><b>{payment.from}</b></td><td>{payment.for}</td><td><span className={styles.tag}>{payment.mode}</span></td><td className={styles.alignRight}><b>{formatInr(payment.amount)}</b></td><td className={`${styles.alignRight} ${styles.muted}`}>{formatInr(payment.amount * 0.18)}</td></tr>
          ))}
        </tbody>
      </DataTable>
    </>
  );

  const pageContent: Record<AdminPage, () => React.ReactNode> = {
    dash: renderDashboard,
    leads: renderLeads,
    members: renderMembers,
    bookings: renderBookings,
    spaces: renderSpaces,
    rules: renderRules,
    roc: renderRoc,
    payments: renderPayments,
  };

  return (
    <div className={styles.app}>
      <header className={styles.top}>
        <Image className={styles.logo} src="/images/logo-color.png" alt="Corner Coworks" width={155} height={34} priority />
        <span className={styles.clock}>Fri 15 Jan 2027, 9:40 am · Happy hours</span>
      </header>
      <div className={styles.shell}>
        <aside className={`${styles.sidebar} ${mobileMenuOpen ? styles.sidebarOpen : ""}`}>
          <button
            className={styles.menuToggle}
            type="button"
            aria-label={mobileMenuOpen ? "Close admin menu" : "Open admin menu"}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((open) => !open)}
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            <span>{mobileMenuOpen ? "Close menu" : "Menu"}</span>
          </button>
          <div className={styles.profile}>
            <div className={styles.avatar}>T</div>
            <div className={styles.profileText}><b>Tanul</b><small>Founder · Admin</small></div>
          </div>
          <nav className={styles.navigation} aria-label="Admin sections">
            {navigation.map((item) => (
              <button
                className={`${styles.nav} ${activePage === item.id ? styles.navActive : ""}`}
                key={item.id}
                title={item.label}
                aria-label={item.label}
                aria-current={activePage === item.id ? "page" : undefined}
                onClick={() => {
                  setActivePage(item.id);
                  setMobileMenuOpen(false);
                }}
              >
                <item.icon className={styles.navIcon} size={18} aria-hidden="true" />
                <span className={styles.navLabel}>{item.label}</span>
                {item.id === "leads" && leads.filter((lead) => lead.stage === 0).length > 0 && <span className={styles.navCount}>{leads.filter((lead) => lead.stage === 0).length}</span>}
              </button>
            ))}
          </nav>
          <button className={styles.signOut} title="Sign out" onClick={() => void signOut()}>
            <LogOut className={styles.navIcon} size={18} aria-hidden="true" />
            <span className={styles.navLabel}>Sign out</span>
          </button>
        </aside>
        <main className={styles.main}>
          <div className={styles.fade} key={activePage}>{pageContent[activePage]()}</div>
        </main>
      </div>

      {addLeadOpen && (
        <div className={styles.modalMask} onClick={() => setAddLeadOpen(false)}>
          <form className={styles.modal} onClick={(event) => event.stopPropagation()} onSubmit={addLead}>
            <h2>Add a lead</h2>
            <div className={styles.field}><label htmlFor="lead-name">Name</label><input id="lead-name" value={newLeadName} onChange={(event) => setNewLeadName(event.target.value)} required /></div>
            <div className={styles.field}><label htmlFor="lead-phone">Phone</label><input id="lead-phone" value={newLeadPhone} onChange={(event) => setNewLeadPhone(event.target.value)} /></div>
            <div className={styles.field}><label htmlFor="lead-source">Source</label><select id="lead-source" value={newLeadSource} onChange={(event) => setNewLeadSource(event.target.value)}><option>BNI list</option><option>Referral</option><option>Instagram</option><option>Walk-in</option></select></div>
            <div className={styles.modalActions}><button type="button" className={styles.button} onClick={() => setAddLeadOpen(false)}>Cancel</button><button type="submit" className={`${styles.button} ${styles.primary}`}>Add lead</button></div>
          </form>
        </div>
      )}

      {toastMessage && <div className={styles.toast}>{toastMessage}</div>}
    </div>
  );
}

function Meter({ value, variant = "green" }: { value: number; variant?: "green" | "navy" | "gold" }) {
  const variantClass = variant === "navy" ? styles.meterNavy : variant === "gold" ? styles.meterGold : "";
  return <div className={styles.meter}><i className={variantClass} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} /></div>;
}
