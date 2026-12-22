// Responsive check. Opens every page at common screen sizes in a real (headless) browser and reports:
//   1. the page scrolling sideways
//   2. table columns cut off (a table wider than a card that hides overflow)
//   3. anything sticking out past the screen edge
//
// One-time setup:   npm i -D playwright && npx playwright install chromium
// Run:              npm run build && npx next start -p 3000      (leave it running)
//                   node scripts/check-responsive.mjs            (in a second terminal)
// Other address:    BASE_URL=http://localhost:3001 node scripts/check-responsive.mjs
// Exit code is 1 when a problem is found, so it can run in CI.
import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const SIZES = [[320, 640], [375, 740], [414, 800], [768, 900], [1024, 768], [1280, 800], [1366, 768], [1440, 900], [1920, 1080]];
const ROUTES = ["/dashboard", "/students", "/classes", "/attendance", "/fees", "/overdue", "/messages", "/permissions", "/settings"];

function inspect() {
    const de = document.documentElement;
    const out = { pageScroll: de.scrollWidth > de.clientWidth + 1 ? `${de.scrollWidth}px wide in a ${de.clientWidth}px screen` : null, clipped: [], sticking: [], scrolls: [] };

    for (const t of document.querySelectorAll("table")) {
        if (t.offsetParent === null) continue; // hidden at this size (the card layout is showing)
        const tr = t.getBoundingClientRect();
        for (let el = t.parentElement; el && el !== document.body; el = el.parentElement) {
            const ox = getComputedStyle(el).overflowX;
            if (ox === "visible") continue;
            const wider = t.scrollWidth > el.clientWidth + 1 || tr.right > el.getBoundingClientRect().right + 1;
            if (wider) (ox === "hidden" || ox === "clip" ? out.clipped : out.scrolls).push(`table in <${el.tagName.toLowerCase()}> is ${t.scrollWidth}px wide, space is ${el.clientWidth}px`);
            break;
        }
    }

    for (const el of document.querySelectorAll("body *")) {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.right <= de.clientWidth + 1) continue;
        if (getComputedStyle(el).position === "fixed") continue;
        let inScroller = false;
        for (let a = el.parentElement; a; a = a.parentElement) {
            const ox = getComputedStyle(a).overflowX;
            if (ox === "auto" || ox === "scroll" || ox === "hidden" || ox === "clip") { inScroller = true; break; }
        }
        if (!inScroller && out.sticking.length < 3) out.sticking.push(`<${el.tagName.toLowerCase()} class="${String(el.className).slice(0, 50)}">`);
    }
    return out;
}

const browser = await chromium.launch();
const problems = [];
const notes = [];
for (const [w, h] of SIZES) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    const page = await ctx.newPage();
    await page.goto(`${BASE}/login`);
    await page.getByRole("button", { name: "Sign in" }).click();
    await page.waitForURL("**/dashboard");
    for (const route of ROUTES) {
        await page.goto(BASE + route, { waitUntil: "networkidle" });
        await page.waitForTimeout(400);
        const r = await page.evaluate(inspect);
        const where = `${w}px ${route}`;
        if (r.pageScroll) problems.push(`${where}: page scrolls sideways (${r.pageScroll})`);
        for (const c of r.clipped) problems.push(`${where}: columns cut off, ${c}`);
        for (const s of r.sticking) problems.push(`${where}: sticks out past the screen edge: ${s}`);
        for (const s of r.scrolls) notes.push(`${where}: ${s} (scrolls inside its card)`);
    }
    await ctx.close();
}
await browser.close();

if (notes.length) console.log("Notes (not failures):\n  " + notes.join("\n  ") + "\n");
if (problems.length) {
    console.log(`FAILED, ${problems.length} problem(s):\n  ` + problems.join("\n  "));
    process.exit(1);
}
console.log(`OK: ${ROUTES.length} pages x ${SIZES.length} screen sizes, no sideways scrolling and no cut-off tables.`);