#!/usr/bin/env node

import puppeteer from "puppeteer-core";

// Gracefully close Chrome via CDP so cookies/session data flush to disk
try {
	const browser = await puppeteer.connect({
		browserURL: "http://localhost:9222",
		defaultViewport: null,
	});

	// Get the CDP session and call Browser.close for a clean shutdown
	const pages = await browser.pages();
	if (pages.length > 0) {
		const client = await pages[0].createCDPSession();
		await client.send("Browser.close");
	} else {
		await browser.close();
	}

	// Wait for Chrome to actually exit
	for (let i = 0; i < 20; i++) {
		try {
			await fetch("http://localhost:9222/json/version");
			await new Promise((r) => setTimeout(r, 250));
		} catch {
			break;
		}
	}

	console.log("✓ Chrome stopped gracefully (cookies saved)");
} catch (e) {
	if (e.message?.includes("fetch failed") || e.message?.includes("ECONNREFUSED")) {
		console.log("✓ Chrome is not running");
	} else {
		console.error("✗ Error stopping Chrome:", e.message);
		process.exit(1);
	}
}
