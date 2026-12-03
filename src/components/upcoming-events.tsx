"use client";

import { useEffect, useState } from "react";
import { ArrowRight, CalendarDays } from "lucide-react";

type PublicEvent = {
  id: number;
  title: string;
  starts_at: string;
  location: string;
  link: string;
};

export function UpcomingEvents() {
  const [events, setEvents] = useState<PublicEvent[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    let requestInFlight = false;

    async function refreshEvents() {
      if (requestInFlight) return;
      requestInFlight = true;
      try {
        const response = await fetch("/api/events", { cache: "no-store" });
        const result = await response.json() as { error?: string; events?: PublicEvent[] };
        if (!response.ok) throw new Error(result.error || "Unable to load upcoming events.");
        if (active) {
          setEvents(result.events ?? []);
          setError("");
        }
      } catch (loadError) {
        if (active) {
          console.error("Upcoming events could not be loaded:", loadError);
          setError("Upcoming events are temporarily unavailable. Please try again later.");
        }
      } finally {
        requestInFlight = false;
      }
    }

    void refreshEvents();
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") void refreshEvents();
    }, 15_000);
    window.addEventListener("focus", refreshEvents);
    return () => {
      active = false;
      window.clearInterval(intervalId);
      window.removeEventListener("focus", refreshEvents);
    };
  }, []);

  if (!events.length && !error) return null;

  return <section className="public-events-section section-pad" id="upcoming-events" aria-labelledby="upcoming-events-title">
    <div className="section-kicker">UPCOMING EVENTS</div>
    <div className="public-events-heading">
      <h2 id="upcoming-events-title">Meet, learn,<br /><em>move forward.</em></h2>
      <p>Join the Corner CoWorks community at our upcoming events.</p>
    </div>
    {error && <p className="public-events-error" role="status">{error}</p>}
    {events.length > 0 && <div className="public-event-grid">
      {events.map((event) => <article className="public-event-card" key={event.id}>
        <div className="public-event-date"><CalendarDays size={17} /><time dateTime={event.starts_at}>{new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeStyle: "short" }).format(new Date(event.starts_at))}</time></div>
        <h3>{event.title}</h3>
        {event.location && <p className="public-event-location">{event.location}</p>}
        <div className="public-event-actions">
          <a className="button public-event-more-btn" href={event.link} target="_blank" rel="noopener noreferrer">More details <ArrowRight size={15} /></a>
          <a className="button button-primary public-event-register-btn" href={event.link} target="_blank" rel="noopener noreferrer">Register now <ArrowRight size={15} /></a>
        </div>
      </article>)}
    </div>}
  </section>;
}
