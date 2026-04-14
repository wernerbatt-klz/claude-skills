# Claude Code Skills: Google Workspace via Browser Automation

A collection of [Claude Code](https://claude.ai/claude-code) skills that give your agent access to Google Workspace apps (Drive, Gmail, Calendar) through Chrome browser automation. No API keys or OAuth setup required.

## Why?

Many organisations restrict Google Workspace API access. These skills bypass that by automating Chrome via the DevTools Protocol (CDP), using your existing browser session for authentication.

## Skills

| Skill | What it does |
|-------|-------------|
| **browser-tools** | Core CDP primitives: navigate, evaluate JS, screenshot, pick elements, extract content. Foundation for all other skills. |
| **gdcli** | Google Drive: search files, list folders, read Docs/Sheets, download files. |
| **gmcli** | Gmail: read inbox, extract email bodies, select and archive messages. |
| **gccli** | Google Calendar: view events, create events, check availability. |

## Requirements

- **Chrome** (or Chromium) installed
- **Node.js** 18+
- **Claude Code** CLI

## Setup

### 1. Install browser-tools

```bash
cd browser-tools
npm install
```

### 2. Copy skill files into Claude Code

Each skill has a `SKILL.md` file that tells Claude Code how to use it. Copy these into your Claude Code skills directory:

```bash
# Create skill directories
mkdir -p ~/.claude/skills/{browser-tools,gdcli,gmcli,gccli}

# Copy SKILL.md files
cp browser-tools/SKILL.md ~/.claude/skills/browser-tools/
cp gdcli/SKILL.md ~/.claude/skills/gdcli/
cp gmcli/SKILL.md ~/.claude/skills/gmcli/
cp gccli/SKILL.md ~/.claude/skills/gccli/
```

### 3. Link browser-tools scripts

The SKILL.md files reference scripts via `{baseDir}`. Claude Code resolves `{baseDir}` to the skill's directory, so the JS scripts need to be accessible from `~/.claude/skills/browser-tools/`:

```bash
# Option A: Symlink (recommended)
ln -s /path/to/this/repo/browser-tools/*.js ~/.claude/skills/browser-tools/
ln -s /path/to/this/repo/browser-tools/*.mjs ~/.claude/skills/browser-tools/

# Option B: Copy everything
cp browser-tools/*.js browser-tools/*.mjs browser-tools/package*.json ~/.claude/skills/browser-tools/
cd ~/.claude/skills/browser-tools && npm install
```

### 4. Start Chrome

```bash
~/.claude/skills/browser-tools/browser-start.js --profile
```

This launches Chrome with remote debugging on port 9222. The `--profile` flag syncs your existing Chrome profile (cookies, logins) on first run, then preserves the session across restarts.

## Usage

Once set up, the skills are available in Claude Code. Examples:

- "Check my calendar for tomorrow"
- "Search Google Drive for the Q4 report"
- "Read my unread emails"
- "Archive all emails from notifications@example.com"
- "Create a meeting with Alice next Tuesday at 2pm"

## How it works

1. `browser-start.js` launches Chrome with `--remote-debugging-port=9222` using a copy of your Chrome profile
2. Other scripts connect via Puppeteer to that Chrome instance
3. SKILL.md files teach Claude Code which scripts to run and how to interpret the output
4. `browser-stop.js` gracefully shuts down Chrome, preserving session data for next time

## Notes

- **Chrome profile**: `browser-start.js` defaults to `Profile 1`. Edit the script if your Chrome uses a different profile directory.
- **DOM selectors**: Google frequently updates their web apps. If extraction breaks, use `browser-screenshot.js` to check the current state and adjust selectors.
- **Gmail keyboard shortcuts**: Must be enabled in Gmail settings for archive/select operations.
- **Drive keyboard shortcuts**: Must be enabled in Drive settings for download operations.

## License

MIT
