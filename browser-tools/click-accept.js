#!/usr/bin/env node

import puppeteer from "puppeteer-core";

const b = await puppeteer.connect({
    browserURL: "http://localhost:9222",
    defaultViewport: null,
});

const pages = await b.pages();
const page = pages[pages.length - 1];

console.log(`Checking page: ${await page.title()}`);

let clicked = false;

// Function to find and click button in a context (page or frame)
async function tryClick(context, name) {
    try {
        const result = await context.evaluate(() => {
            const targets = ['Accept all', 'Yes, I’m happy', "Yes, I'm happy", 'Allow all', 'Agree'];
            // Look for buttons, links, and divs that might be buttons
            const buttons = Array.from(document.querySelectorAll('button, a, div, span'));
            
            for (const btn of buttons) {
                // Check direct text
                const text = btn.innerText || btn.textContent || '';
                // Check title or aria-label
                const label = btn.getAttribute('aria-label') || btn.getAttribute('title') || '';
                
                if (targets.some(t => text.toLowerCase().includes(t.toLowerCase()) || label.toLowerCase().includes(t.toLowerCase()))) {
                    // Check if it looks clickable (cursor pointer) or is a button/link
                    const style = window.getComputedStyle(btn);
                    const isClickable = btn.tagName === 'BUTTON' || btn.tagName === 'A' || style.cursor === 'pointer' || btn.getAttribute('role') === 'button';
                    
                    if (isClickable && style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0') {
                        // Scroll into view first
                        btn.scrollIntoView({block: 'center', inline: 'center'});
                        btn.click();
                        return text.trim() || label.trim() || 'Button';
                    }
                }
            }
            return null;
        });
        
        if (result) {
            console.log(`✓ Clicked "${result}" in ${name}`);
            return true;
        }
    } catch (e) {
        // Ignore errors
    }
    return false;
}

// Try main page
if (await tryClick(page, "main page")) {
    clicked = true;
} else {
    // Try all frames
    for (const frame of page.frames()) {
        if (await tryClick(frame, `frame: ${frame.url()}`)) {
            clicked = true;
            break;
        }
    }
}

if (!clicked) {
    console.log("✗ Could not find 'Accept all' button");
    // List frames to debug
    // console.log("\nFrames found:");
    // for (const frame of page.frames()) {
    //     console.log(`- ${frame.url()}`);
    // }
}

await b.disconnect();
