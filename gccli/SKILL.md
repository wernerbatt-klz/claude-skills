---
name: gccli
description: Google Calendar via Chrome browser automation. List calendars, view/create/update events, and check availability. Uses browser-tools (CDP on :9222) when Google Calendar API is not available.
---

# Google Calendar via Browser

Access Google Calendar via Chrome DevTools Protocol using browser-tools. Useful when the Google Calendar API is unavailable (e.g. restricted by org policy).

## Dependencies

Requires the `browser-tools` skill. Chrome must be running on `:9222` with the user's profile loaded.

## Setup

```bash
{baseDir}/browser-tools/browser-start.js --profile
```

Then navigate to Google Calendar:

```bash
{baseDir}/browser-tools/browser-nav.js "https://calendar.google.com"
```

## Reading Events

### Get the current week view (default)

Navigate to calendar and extract events from the DOM:

```bash
{baseDir}/browser-tools/browser-nav.js "https://calendar.google.com"
```

Then extract events:

```bash
{baseDir}/browser-tools/browser-eval.js '(() => { const events = document.querySelectorAll("[data-eventid]"); const seen = new Set(); const results = []; for (const e of events) { const id = e.getAttribute("data-eventid"); if (seen.has(id)) continue; seen.add(id); const label = e.getAttribute("aria-label") || ""; if (label.length > 5) results.push({ label: label.substring(0, 250) }); } return results; })()'
```

### Navigate to a specific date

Use the URL format to jump to a date:

```bash
# Day view for a specific date
{baseDir}/browser-tools/browser-nav.js "https://calendar.google.com/calendar/r/day/2026/3/25"

# Week view for a specific week
{baseDir}/browser-tools/browser-nav.js "https://calendar.google.com/calendar/r/week/2026/3/25"

# Month view
{baseDir}/browser-tools/browser-nav.js "https://calendar.google.com/calendar/r/month/2026/3/1"
```

### Filter today's events

After extracting events, filter by today's date string in the label text.

## Creating Events

### Quick add via URL

```bash
# Pre-filled event creation form
{baseDir}/browser-tools/browser-nav.js "https://calendar.google.com/calendar/r/eventedit?text=Meeting+Title&dates=20260325T100000/20260325T110000&details=Description+here&location=Room+1"
```

URL parameters:
- `text` — event title
- `dates` — start/end in `YYYYMMDDTHHMMSS` format (local time), separated by `/`
- `details` — event description (URL-encoded)
- `location` — event location (URL-encoded)
- `add` — comma-separated email addresses to invite

Then save by clicking the Save button:

```bash
{baseDir}/browser-tools/browser-eval.js 'document.querySelector("[data-key=\"save\"] button, button[aria-label=\"Save\"]").click()'
```

### For all-day events

Use date-only format: `dates=20260325/20260326` (end date is exclusive).

## Checking Availability

Navigate to the day view for the target date and extract events to identify free slots:

```bash
{baseDir}/browser-tools/browser-nav.js "https://calendar.google.com/calendar/r/day/2026/3/25"
```

Then extract and identify gaps between events.

## Tips

- The `aria-label` attribute on event elements contains: time range, title, attendee, RSVP status, location, and date.
- Events appear on multiple calendars (personal + team). Deduplicate by event ID.
- Use screenshot (`{baseDir}/browser-tools/browser-screenshot.js`) for visual confirmation when needed.
- The calendar must be in English for reliable DOM extraction.
- Working location events have IDs starting with `_WL_`. Filter these out when listing meetings.
