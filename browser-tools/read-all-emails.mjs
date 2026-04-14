import puppeteer from "puppeteer-core";

const b = await puppeteer.connect({ browserURL: "http://localhost:9222", defaultViewport: null });
const p = (await b.pages()).at(-1);

// Get count of emails
const count = await p.evaluate(() => document.querySelectorAll("tr.zA").length);
console.error(`Found ${count} emails`);

const emails = [];

for (let i = 0; i < count; i++) {
  // Click email i
  await p.evaluate((idx) => {
    const rows = document.querySelectorAll("tr.zA");
    if (rows[idx]) rows[idx].click();
  }, i);
  
  await new Promise(r => setTimeout(r, 1500));
  
  // Extract content
  const email = await p.evaluate(() => {
    const subject = document.querySelector("h2.hP");
    const senders = document.querySelectorAll(".gD");
    const dates = document.querySelectorAll(".g3");
    const bodies = document.querySelectorAll(".a3s.aiL");
    
    let allMessages = [];
    bodies.forEach((body, idx) => {
      const sender = senders[idx] ? (senders[idx].getAttribute("name") || senders[idx].textContent) : "";
      const date = dates[idx] ? dates[idx].textContent.trim() : "";
      allMessages.push({ sender, date, text: body.innerText.substring(0, 2000) });
    });
    
    return {
      subject: subject ? subject.textContent.trim() : "",
      messages: allMessages
    };
  });
  
  emails.push(email);
  console.error(`Read ${i + 1}/${count}: ${email.subject.substring(0, 60)}`);
  
  // Go back
  await p.evaluate(() => {
    const back = document.querySelector("[aria-label='Back to Inbox']") || 
                 document.querySelector("[aria-label='Back to Search results']") ||
                 document.querySelector(".TN.aHS-bnt");
    if (back) back.click();
  });
  
  await new Promise(r => setTimeout(r, 1000));
}

console.log(JSON.stringify(emails, null, 2));
await b.disconnect();
