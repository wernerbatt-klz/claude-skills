---
name: gmcli
description: Gmail via Chrome browser automation. Read inbox, extract emails, select and archive. Uses browser-tools (CDP on :9222) when Gmail API is not available.
---

# Gmail via Browser

Access Gmail via Chrome DevTools Protocol using browser-tools. Useful when the Gmail API is unavailable (e.g. restricted by org policy).

## Prerequisites

Chrome must be running with remote debugging on `:9222`. Start with:
```bash
{baseDir}/browser-tools/browser-start.js --profile
```

## Open Gmail

```bash
{baseDir}/browser-tools/browser-nav.js https://mail.google.com
```

## Read Inbox

Extract all visible emails (sender, subject, snippet, date, unread status):

```bash
{baseDir}/browser-tools/browser-eval.js '(() => { const rows = document.querySelectorAll("tr.zA"); const emails = []; rows.forEach(row => { const sender = (row.querySelector(".yW") || {}).textContent || ""; const subject = (row.querySelector(".bog span") || {}).textContent || ""; const snippet = (row.querySelector(".y2") || {}).textContent || ""; const date = (row.querySelector(".xW span") || {}).textContent || ""; const unread = row.classList.contains("zE"); emails.push({ sender: sender.trim(), subject: subject.trim(), snippet: snippet.trim(), date: date.trim(), unread: unread }); }); return emails; })()'
```

## Read All Email Bodies (batch)

For reading full content of all emails, use the batch reader script at `{baseDir}/browser-tools/read-all-emails.mjs`. Run from the browser-tools directory:

```bash
cd {baseDir}/browser-tools && node read-all-emails.mjs 2>/tmp/email-progress.log > /tmp/all-emails.json
```

Output is JSON array. Each email has `subject` and `messages` (array of `{sender, date, text}`). Text is truncated to 2000 chars per message. Run in background for large inboxes (~2.5s per email).

## Select Emails

Select by subject match:
```bash
{baseDir}/browser-tools/browser-eval.js '(() => {
  const rows = document.querySelectorAll("tr.zA");
  rows.forEach(row => {
    const subject = (row.querySelector(".bog span") || {}).textContent || "";
    if (subject.includes("SEARCH_TERM")) {
      const cb = row.querySelector("div[role=\"checkbox\"]");
      if (cb && cb.getAttribute("aria-checked") !== "true") cb.click();
    }
  });
  return "Selected";
})()'
```

## Archive Selected

Gmail keyboard shortcut `e` archives selected emails. Dispatch via:

```bash
{baseDir}/browser-tools/browser-eval.js '(() => {
  const event = new KeyboardEvent("keypress", { key: "e", code: "KeyE", keyCode: 69, which: 69, bubbles: true, cancelable: true });
  document.body.dispatchEvent(event);
  return "Archived";
})()'
```

## Select and Archive in One Step

**Important:** The keyboard dispatch (`e`) silently fails ~20% of the time and adjacent emails can get accidentally selected. Always verify the archive landed by re-reading the inbox afterwards.

```bash
{baseDir}/browser-tools/browser-eval.js '(() => {
  const rows = document.querySelectorAll("tr.zA");
  let selected = 0;
  rows.forEach(row => {
    const subject = (row.querySelector(".bog span") || {}).textContent || "";
    if (subject.includes("SEARCH_TERM")) {
      const cb = row.querySelector("div[role=\"checkbox\"]");
      if (cb && cb.getAttribute("aria-checked") !== "true") { cb.click(); selected++; }
    }
  });
  if (selected === 0) return "No matching emails found";
  setTimeout(() => {
    const event = new KeyboardEvent("keypress", { key: "e", code: "KeyE", keyCode: 69, which: 69, bubbles: true, cancelable: true });
    document.body.dispatchEvent(event);
  }, 500);
  return "Selected " + selected + " and archiving";
})()'
```

## Click Into an Email

```bash
{baseDir}/browser-tools/browser-eval.js '(() => {
  const rows = document.querySelectorAll("tr.zA");
  if (rows[INDEX]) { rows[INDEX].click(); return "Opened email " + INDEX; }
  return "Not found";
})()'
```

## Read Open Email Content

```bash
{baseDir}/browser-tools/browser-eval.js '(() => {
  const subject = (document.querySelector("h2.hP") || {}).textContent || "";
  const sender = document.querySelector(".gD");
  const body = (document.querySelector(".a3s.aiL") || {}).innerText || "";
  return JSON.stringify({ subject: subject.trim(), sender: sender ? sender.getAttribute("name") : "", body: body.substring(0, 3000) });
})()'
```

## Screenshot

```bash
{baseDir}/browser-tools/browser-screenshot.js
```

## Triage Workflow

When the user asks to go through emails:

1. List inbox (Read Inbox)
2. Read all bodies (batch reader)
3. Present each email one by one with a summary
4. Action each email as directed (process, reply, skip, etc.)
5. Archive immediately after each email is handled
6. **After each archive, re-read the inbox rows** to confirm the email is gone. Gmail removes DOM rows on archive, so prior row references go stale. Re-querying `tr.zA` after each archive prevents selecting the wrong email next time.
7. Only leave emails in the inbox if the user explicitly asks
8. At the end of triage, do a final inbox check to confirm only expected emails remain

## Stopping Chrome (preserve session)

Always stop Chrome gracefully so cookies and login sessions are saved to disk:

```bash
{baseDir}/browser-tools/browser-stop.js
```

Do NOT `kill` or `pkill` Chrome as that risks losing session data.

## Notes

- Archive via keyboard dispatch (`e`) is more reliable than clicking the archive button.
- Gmail keyboard shortcuts must be enabled in Gmail settings (Settings > General > Keyboard shortcuts > On).
- The `read-all-emails.mjs` script must run from the browser-tools directory for module resolution (puppeteer-core).
- For large inboxes (>20 emails), run the batch reader in background. For smaller inboxes, foreground is fine.
- Chrome must be started with `--profile` flag to preserve Gmail login session.
- Always use `browser-stop.js` when done with Chrome to ensure cookies flush to disk.
