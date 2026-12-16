import { useEffect, useState } from 'react'
import { loadEventsFeed } from './firebase.js'

// Shared, cached fetch of the public events feed. null = still loading / unavailable.
let cache = null
let pending = null

export function useEventsFeed() {
  const [events, setEvents] = useState(cache)
  useEffect(() => {
    if (cache) return undefined
    let live = true
    pending = pending || loadEventsFeed().then((e) => { cache = e; return e })
    pending.then((e) => live && setEvents(e)).catch(() => { pending = null })
    return () => { live = false }
  }, [])
  return events
}

export function ymdLocal(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// Does a feed event happen on this date?
export function happensOn(e, date) {
  const key = ymdLocal(date)
  if (e.repeat === 'weekly') return key >= e.date && date.getDay() === e.weekday
  return e.date === key
}

export function timeLabel(e) {
  const t = (s) => {
    if (!s) return ''
    const [h, m] = s.split(':').map(Number)
    const hr = h % 12 || 12
    return m ? `${hr}:${String(m).padStart(2, '0')}${h < 12 ? 'am' : 'pm'}` : `${hr}${h < 12 ? 'am' : 'pm'}`
  }
  return e.start ? (e.end ? `${t(e.start)}–${t(e.end)}` : t(e.start)) : ''
}

// Poster cards on the homepage: feed events that have a poster and happen in the next `days` days.
// Each result carries `on`, the first matching date, for the back-of-card label.
export function posterEvents(feed, days = 7, today = new Date()) {
  if (!feed) return []
  const out = []
  for (let i = 0; i < days; i++) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i)
    for (const e of feed) {
      if (e.posterUrl && happensOn(e, d) && !out.some((x) => x.id === e.id)) out.push({ ...e, on: d })
    }
  }
  return out
}

// "Every Monday" for weekly events, "Mon 21 Dec" for one-offs — used on cards and the spotlight.
// Poster events split into the spotlight group (everything happening on the soonest
// day) and the rest, which fill the card grid below.
export function spotlightSplit(feed, days = 7, today = new Date()) {
  const all = posterEvents(feed, days, today)
  if (!all.length) return { spot: [], rest: [] }
  const first = ymdLocal(all[0].on)
  return { spot: all.filter((e) => ymdLocal(e.on) === first), rest: all.filter((e) => ymdLocal(e.on) !== first) }
}

export function eventDayLabel(e) {
  return e.repeat === 'weekly'
    ? `Every ${e.on.toLocaleDateString('en-GB', { weekday: 'long' })}`
    : e.on.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
}

export function eventWhen(e) {
  return [eventDayLabel(e), timeLabel(e)].filter(Boolean).join(' · ')
}

// The week calendar asks a card to flip open and scroll into view with this event.
export const SHOW_EVENT_CARD = 'ws:show-event-card'
export const eventCardId = (id) => `event-card-${id}`
export function showEventCard(id) {
  window.dispatchEvent(new CustomEvent(SHOW_EVENT_CARD, { detail: id }))
}
