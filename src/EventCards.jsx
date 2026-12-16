import React, { useEffect, useRef, useState } from 'react'
import { useEventsFeed, spotlightSplit, timeLabel, eventDayLabel, SHOW_EVENT_CARD, eventCardId } from './useEventsFeed.js'
import { useContact } from './editables.js'
import { Edit } from './site.jsx'

const PHONE_ICON = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 4h4l2 5-2.5 1.5a12 12 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />
  </svg>
)

export function EventCard({ ev, spot }) {
  const [flipped, setFlipped] = useState(false)
  const ref = useRef(null)
  const contact = useContact()
  // The week calendar asks for this card by event id: flip it open and scroll to it.
  useEffect(() => {
    const on = (msg) => {
      if (msg.detail !== ev.id) return
      setFlipped(true)
      ref.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
    window.addEventListener(SHOW_EVENT_CARD, on)
    return () => window.removeEventListener(SHOW_EVENT_CARD, on)
  }, [ev.id])
  const flip = () => setFlipped((f) => !f)
  const onFront = (e) => { if (e.target.closest('.slide-ctl')) return; flip() }
  const onKey = (e) => {
    if (e.target !== e.currentTarget) return
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip() }
  }
  return (
    <div className={`flip-card event-card${spot ? ' event-spot' : ''}${flipped ? ' is-flipped' : ''}`} id={eventCardId(ev.id)} ref={ref}>
      <div className={`flip-inner${flipped ? ' flipped' : ''}`}>
        <div className="flip-face flip-front event-front" role="button" tabIndex={flipped ? -1 : 0} aria-label={`${ev.title}, show details`} onClick={onFront} onKeyDown={onKey} aria-hidden={flipped}>
          <div className="event-mat">
            <div className="event-photo">
              <img src={ev.posterUrl} alt={`Poster for ${ev.title}`} loading="lazy" />
            </div>
          </div>
        </div>
        <div className="flip-face flip-back" aria-hidden={!flipped}>
          <div className="event-mat event-mat-back">
            <div className="event-back-head">
              <span className="event-back-date">{eventDayLabel(ev)}</span>
              <h3>{ev.title}</h3>
              <p className="event-back-when">{[timeLabel(ev), ev.room].filter(Boolean).join(' · ')}</p>
            </div>
            <div className="flip-body event-back-body">
              {ev.price && <p className="event-price">{ev.price}</p>}
              {ev.description && (
                <div className="event-desc">
                  {ev.description.split('\n').map((l) => l.trim()).filter(Boolean).map((l, i) => <p key={i}>{l}</p>)}
                </div>
              )}
            </div>
            <div className="flip-actions">
              {ev.price && (
                <a className="pill event-phone" href={contact.phoneHref} tabIndex={flipped ? 0 : -1} onClick={(e) => e.stopPropagation()} aria-label={`Call about ${ev.title}: ${ev.price}`}>
                  {PHONE_ICON}<span>{contact.phone}</span>
                </a>
              )}
              <button className="flip-back-btn event-back-btn" tabIndex={flipped ? 0 : -1} onClick={(e) => { e.stopPropagation(); flip() }}>Back</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// Poster events from the staff app's events feed, next 7 days only, minus the ones
// already spotlighted on the What's on photo. Nothing renders until the feed loads,
// and nothing at all when no other upcoming event has a poster.
export default function EventCards() {
  const feed = useEventsFeed()
  const events = spotlightSplit(feed).rest
  if (typeof window === 'undefined' || !events.length) return null
  // Four or more posters hang as two even rows; fewer stay on one line.
  const mid = Math.ceil(events.length / 2)
  const rows = events.length >= 4 ? [events.slice(0, mid), events.slice(mid)] : [events]
  return (
    <section className="section events" id="events">
      <div className="wrap">
        <Edit k="home.events.heading" as="h2" className="reveal" heading>Upcoming events</Edit>
        <div className="event-rows">
          {rows.map((row, ri) => (
            <div className={`flip-grid event-row${ri ? ' event-row-lower' : ''}`} key={ri}>
              {row.map((e) => <EventCard key={e.id} ev={e} />)}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
