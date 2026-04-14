#!/usr/bin/env node

import { spawn, execSync } from "node:child_process";
import puppeteer from "puppeteer-core";

const useProfile = process.argv[2] === "--profile";

if (process.argv[2] && process.argv[2] !== "--profile") {
	console.log("Usage: browser-start.js [--profile]");
	console.log("\nOptions:");
	console.log("  --profile  Copy your default Chrome profile (cookies, logins)");
	process.exit(1);
}

const SCRAPING_DIR = `${process.env.HOME}/.cache/browser-tools`;

// Check if already running on :9222
try {
	const browser = await puppeteer.connect({
		browserURL: "http://localhost:9222",
		defaultViewport: null,
	});
	await browser.disconnect();
	console.log("✓ Chrome already running on :9222");
	process.exit(0);
} catch {}

// Setup profile directory
execSync(`mkdir -p "${SCRAPING_DIR}"`, { stdio: "ignore" });

// Remove SingletonLock to allow new instance
try {
	execSync(`rm -f "${SCRAPING_DIR}/SingletonLock" "${SCRAPING_DIR}/SingletonSocket" "${SCRAPING_DIR}/SingletonCookie"`, { stdio: "ignore" });
} catch {}

if (useProfile) {
	let sourceDir = "";
	if (process.platform === "darwin") {
		sourceDir = `${process.env.HOME}/Library/Application Support/Google/Chrome/`;
	} else if (process.platform === "linux") {
		sourceDir = `${process.env.HOME}/.config/google-chrome/`;
	}

	// Skip re-sync if the browser-tools profile already has cookies (user signed in previously)
	const { existsSync } = await import("node:fs");
	const hasExistingProfile = existsSync(`${SCRAPING_DIR}/Profile 1/Cookies`) || existsSync(`${SCRAPING_DIR}/Default/Cookies`);

	if (hasExistingProfile) {
		console.log("Existing profile with cookies found, skipping sync (use --force-sync to override)");
	} else if (sourceDir) {
		console.log("Syncing profile...");
		execSync(
			`rsync -a --delete \
				--exclude='SingletonLock' \
				--exclude='SingletonSocket' \
				--exclude='SingletonCookie' \
				--exclude='*/Sessions/*' \
				--exclude='*/Current Session' \
				--exclude='*/Current Tabs' \
				--exclude='*/Last Session' \
				--exclude='*/Last Tabs' \
				"${sourceDir}" "${SCRAPING_DIR}/"`,
			{ stdio: "pipe" },
		);
	} else {
		console.warn("Warning: Could not determine profile path for this platform. Skipping profile sync.");
	}
}

// --force-sync: re-sync even if profile exists (e.g. after main Chrome login changes)
if (process.argv.includes("--force-sync")) {
	let sourceDir = "";
	if (process.platform === "darwin") {
		sourceDir = `${process.env.HOME}/Library/Application Support/Google/Chrome/`;
	} else if (process.platform === "linux") {
		sourceDir = `${process.env.HOME}/.config/google-chrome/`;
	}
	if (sourceDir) {
		console.log("Force syncing profile...");
		execSync(
			`rsync -a --delete \
				--exclude='SingletonLock' \
				--exclude='SingletonSocket' \
				--exclude='SingletonCookie' \
				--exclude='*/Sessions/*' \
				--exclude='*/Current Session' \
				--exclude='*/Current Tabs' \
				--exclude='*/Last Session' \
				--exclude='*/Last Tabs' \
				"${sourceDir}" "${SCRAPING_DIR}/"`,
			{ stdio: "pipe" },
		);
	}
}

// Start Chrome with flags to force new instance
const platform = process.platform;
let executablePath = "";

if (platform === "darwin") {
	executablePath = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
} else if (platform === "linux") {
	executablePath = "/usr/bin/google-chrome";
} else if (platform === "win32") {
	executablePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
}

if (!executablePath) {
	console.error(`Unsupported platform: ${platform}`);
	process.exit(1);
}

spawn(
	executablePath,
	[
		"--remote-debugging-port=9222",
		`--user-data-dir=${SCRAPING_DIR}`,
		"--profile-directory=Profile 1",
		"--no-first-run",
		"--no-default-browser-check",
		"--start-maximized",
	],
	{ detached: true, stdio: "ignore" },
).unref();

// Wait for Chrome to be ready
let connected = false;
for (let i = 0; i < 30; i++) {
	try {
		const browser = await puppeteer.connect({
			browserURL: "http://localhost:9222",
			defaultViewport: null,
		});
		await browser.disconnect();
		connected = true;
		break;
	} catch {
		await new Promise((r) => setTimeout(r, 500));
	}
}

if (!connected) {
	console.error("✗ Failed to connect to Chrome");
	process.exit(1);
}

console.log(`✓ Chrome started on :9222${useProfile ? " with your profile" : ""}`);
