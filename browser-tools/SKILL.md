---
name: browser-tools
description: Interactive browser automation via Chrome DevTools Protocol. Use when you need to interact with web pages, test frontends, or when user interaction with a visible browser is required.
---

# Browser Tools

Chrome DevTools Protocol tools for agent-assisted web automation. These tools connect to Chrome running on `:9222` with remote debugging enabled.

## Setup

Run once before first use:

```bash
cd {baseDir}/browser-tools
npm install
```

## Start Chrome

```bash
{baseDir}/browser-start.js              # Fresh profile
{baseDir}/browser-start.js --profile    # Reuse existing profile (or sync from main Chrome on first run)
{baseDir}/browser-start.js --profile --force-sync  # Re-sync from main Chrome (overwrites browser-tools profile)
```

Launch Chrome with remote debugging on `:9222`. Use `--profile` to preserve user's authentication state. If the browser-tools profile already has cookies (from a previous session), `--profile` skips re-syncing to preserve existing logins. Use `--force-sync` to overwrite with the main Chrome profile.

## Stop Chrome

```bash
{baseDir}/browser-stop.js
```

**Always use this to stop Chrome.** Gracefully closes via CDP so cookies and session data flush to disk. Do NOT `kill`/`pkill` Chrome directly as that risks losing session data (login state, cookies).

## Navigate

```bash
{baseDir}/browser-nav.js https://example.com
{baseDir}/browser-nav.js https://example.com --new
```

Navigate to URLs. Use `--new` flag to open in a new tab instead of reusing current tab.

## Evaluate JavaScript

```bash
{baseDir}/browser-eval.js 'document.title'
{baseDir}/browser-eval.js 'document.querySelectorAll("a").length'
```

Execute JavaScript in the active tab. Code runs in async context. Use this to extract data, inspect page state, or perform DOM operations programmatically.

## Screenshot

```bash
{baseDir}/browser-screenshot.js
```

Capture current viewport and return temporary file path. Use this to visually inspect page state or verify UI changes.

## Pick Elements

```bash
{baseDir}/browser-pick.js "Click the submit button"
```

**IMPORTANT**: Use this tool when the user wants to select specific DOM elements on the page. This launches an interactive picker that lets the user click elements to select them. The user can select multiple elements (Cmd/Ctrl+Click) and press Enter when done. The tool returns CSS selectors for the selected elements.

Common use cases:
- User says "I want to click that button" -> Use this tool to let them select it
- User says "extract data from these items" -> Use this tool to let them select the elements
- When you need specific selectors but the page structure is complex or ambiguous

## Cookies

```bash
{baseDir}/browser-cookies.js
```

Display all cookies for the current tab including domain, path, httpOnly, and secure flags. Use this to debug authentication issues or inspect session state.

## Extract Page Content

```bash
{baseDir}/browser-content.js https://example.com
```

Navigate to a URL and extract readable content as markdown. Uses Mozilla Readability for article extraction and Turndown for HTML-to-markdown conversion. Works on pages with JavaScript content (waits for page to load).

## Click Accept (Cookie Banners)

```bash
{baseDir}/click-accept.js
```

Automatically finds and clicks "Accept all" / "Allow all" cookie consent buttons on the current page. Checks both main page and iframes.

## When to Use

- Testing frontend code in a real browser
- Interacting with pages that require JavaScript
- When user needs to visually see or interact with a page
- Debugging authentication or session issues
- Scraping dynamic content that requires JS execution

## Session Lifecycle

1. **Start**: `browser-start.js --profile` (safe to call repeatedly; skips sync if profile exists)
2. **Use**: nav, eval, screenshot, etc.
3. **Stop**: `browser-stop.js` (graceful shutdown, saves cookies)

On next start, `--profile` detects the existing cookies and skips re-syncing, preserving login sessions across restarts.

## Notes

- `browser-start.js` defaults to `--profile-directory=Profile 1`. If your Chrome uses a different profile directory, edit the script or pass the desired profile name.
- On ChromeOS/Crostini, Chrome is typically at `/usr/bin/google-chrome`. On macOS, it's at `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`.
- The profile sync copies your main Chrome profile (cookies, logins) on first run. Subsequent runs reuse the copy without re-syncing, so your sessions persist across restarts.
