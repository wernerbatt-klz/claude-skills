---
name: gdcli
description: Google Drive via Chrome browser automation. List files, search, navigate folders, download. Uses browser-tools (CDP on :9222) when Google Drive API is not available.
---

# Google Drive via Browser

Access Google Drive via Chrome DevTools Protocol using browser-tools. Useful when the Google Drive API is unavailable (e.g. restricted by org policy).

## Prerequisites

Chrome must be running with remote debugging on `:9222`. Start with:
```bash
{baseDir}/browser-tools/browser-start.js --profile
```

## Open Drive

```bash
{baseDir}/browser-tools/browser-nav.js https://drive.google.com
```

## List Files (Home / My Drive)

```bash
{baseDir}/browser-tools/browser-eval.js '(() => {
  const items = document.querySelectorAll("[data-tooltip]");
  const files = [];
  items.forEach(item => {
    const name = item.getAttribute("data-tooltip");
    if (name && name.length > 0) files.push(name);
  });
  return [...new Set(files)];
})()'
```

## Search Files

Navigate to Drive search results:
```bash
{baseDir}/browser-tools/browser-nav.js "https://drive.google.com/drive/search?q=SEARCH_TERM"
```

Then extract results. **Note:** The `[data-tooltip]` selector does NOT work for search results. Use `[data-target="doc"]` instead to get file names and IDs:

```bash
{baseDir}/browser-tools/browser-eval.js '(() => {
  const items = document.querySelectorAll("[data-target=\"doc\"]");
  return Array.from(items).slice(0, 15).map(e => ({
    text: e.textContent?.trim()?.substring(0, 120),
    dataId: e.getAttribute("data-id")
  }));
})()'
```

The `dataId` is the Google Drive file ID, usable in export URLs.

## Navigate to a Folder

```bash
{baseDir}/browser-tools/browser-eval.js '(() => {
  const items = document.querySelectorAll("[data-tooltip]");
  for (const item of items) {
    if (item.getAttribute("data-tooltip") === "FOLDER_NAME") {
      item.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
      return "Opened FOLDER_NAME";
    }
  }
  return "Not found";
})()'
```

## Open a Specific File

Double-click to open in viewer/editor:
```bash
{baseDir}/browser-tools/browser-eval.js '(() => {
  const items = document.querySelectorAll("[data-tooltip]");
  for (const item of items) {
    if (item.getAttribute("data-tooltip").includes("FILE_NAME")) {
      item.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
      return "Opened";
    }
  }
  return "Not found";
})()'
```

## Read Google Doc Content

Google Docs uses canvas rendering, so DOM text extraction doesn't work. Use the export URL instead:

```bash
{baseDir}/browser-tools/browser-eval.js '(async () => {
  var docId = window.location.pathname.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (!docId) return "Not a Google Doc";
  var resp = await fetch("https://docs.google.com/document/d/" + docId[1] + "/export?format=txt");
  if (resp.ok) return await resp.text();
  return "Export failed: " + resp.status;
})()'
```

This fetches the full document as plain text, including all tabs (Notes + Transcript for Gemini meeting docs). Works reliably regardless of rendering mode. Output can be large (50KB+), so it may be saved to a file automatically.

## Read Google Sheet Content

After opening a Google Sheet, extract visible cells:
```bash
{baseDir}/browser-tools/browser-eval.js '(() => {
  const cells = document.querySelectorAll(".cell-input");
  const data = [];
  cells.forEach(cell => { if (cell.textContent.trim()) data.push(cell.textContent.trim()); });
  return data.slice(0, 200);
})()'
```

## Download a File

Select the file first, then trigger download via keyboard shortcut:
```bash
# Select the file
{baseDir}/browser-tools/browser-eval.js '(() => {
  const items = document.querySelectorAll("[data-tooltip]");
  for (const item of items) {
    if (item.getAttribute("data-tooltip").includes("FILE_NAME")) {
      item.click();
      return "Selected";
    }
  }
  return "Not found";
})()'

# Then trigger download via keyboard (Shift+D in Drive)
{baseDir}/browser-tools/browser-eval.js '(() => {
  const event = new KeyboardEvent("keypress", { key: "d", code: "KeyD", keyCode: 68, which: 68, shiftKey: false, bubbles: true, cancelable: true });
  document.body.dispatchEvent(event);
  return "Download triggered";
})()'
```

## Navigate to Shared Drives

```bash
{baseDir}/browser-tools/browser-nav.js https://drive.google.com/drive/shared-drives
```

## Navigate to Recent Files

```bash
{baseDir}/browser-tools/browser-nav.js https://drive.google.com/drive/recent
```

## Navigate to Shared With Me

```bash
{baseDir}/browser-tools/browser-nav.js https://drive.google.com/drive/shared-with-me
```

## Screenshot

```bash
{baseDir}/browser-tools/browser-screenshot.js
```

## Open in New Tab (preserve current page)

`browser-eval.js` only targets the most recently active page. To open Drive without navigating away from the current tab, use `window.open()`:

```bash
{baseDir}/browser-tools/browser-eval.js '(() => { window.open("https://drive.google.com/drive/search?q=SEARCH_TERM", "_blank"); return "Opened in new tab"; })()'
```

Then use the puppeteer multi-tab pattern below to interact with the new tab.

## Search and Export Google Doc (multi-tab pattern)

Standard workflow for fetching a Google Doc transcript without leaving the current page. Uses puppeteer directly since `browser-eval.js` only targets the active page.

```javascript
// Run via: node -e '...' 2>&1 > /tmp/output.txt
const puppeteer = require('puppeteer-core');
(async () => {
  const browser = await puppeteer.connect({ browserURL: 'http://localhost:9222' });
  const page = await browser.newPage();

  // Step 1: Search Drive
  await page.goto('https://drive.google.com/drive/search?q=SEARCH_TERM', { waitUntil: 'networkidle2', timeout: 20000 });
  const results = await page.evaluate(() => {
    const items = document.querySelectorAll('[data-target="doc"]');
    return Array.from(items).slice(0, 10).map(e => ({
      text: e.textContent?.trim()?.substring(0, 120),
      dataId: e.getAttribute('data-id')
    }));
  });
  // Pick the right dataId from results...

  // Step 2: Open and export the doc
  const docId = 'TARGET_DOC_ID';
  await page.goto('https://docs.google.com/document/d/' + docId + '/edit', { waitUntil: 'networkidle2', timeout: 20000 });
  const text = await page.evaluate(async () => {
    var m = window.location.pathname.match(/\/d\/([a-zA-Z0-9_-]+)/);
    if (!m) return 'Not a Google Doc';
    var resp = await fetch('https://docs.google.com/document/d/' + m[1] + '/export?format=txt');
    if (resp.ok) return await resp.text();
    return 'Export failed: ' + resp.status;
  });
  console.log(text);

  // Step 3: Clean up
  await page.close();
  browser.disconnect();
})();
```

## Notes

- Chrome must be started with `--profile` flag to preserve Drive login session.
- Google Docs/Sheets DOM selectors may change with updates. Screenshot first to verify state if extraction fails.
- For large spreadsheets, only visible cells are extracted. Scroll or switch sheets as needed.
- Drive keyboard shortcuts must be enabled (Settings > Keyboard shortcuts).
- `browser-eval.js` only targets the most recently active page. For multi-tab work, use the puppeteer pattern above.
