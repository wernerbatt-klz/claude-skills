import puppeteer from "puppeteer-core";

const b = await puppeteer.connect({
  browserURL: "http://localhost:9222",
  defaultViewport: null,
});

const p = (await b.pages()).at(-1);

// Click on the doc body to focus it
await p.click(".kix-appview-editor");
await new Promise(r => setTimeout(r, 1000));

// Ctrl+A to select all
await p.keyboard.down("Control");
await p.keyboard.press("a");
await p.keyboard.up("Control");
await new Promise(r => setTimeout(r, 500));

// Ctrl+C to copy
await p.keyboard.down("Control");
await p.keyboard.press("c");
await p.keyboard.up("Control");
await new Promise(r => setTimeout(r, 500));

// Read clipboard
const text = await p.evaluate(async () => {
  try {
    return await navigator.clipboard.readText();
  } catch (e) {
    return "clipboard error: " + e.message;
  }
});

console.log(text);

await b.disconnect();
