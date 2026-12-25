// Draws the app icons (a lamp in a window) with the Playwright browser: node tools/make-icons.mjs
import { chromium } from "@playwright/test";

const art = (pad) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" height="100%">
  <rect width="100" height="100" fill="#14151A"/>
  <g transform="translate(50 50) scale(${pad}) translate(-50 -50)">
    <defs><radialGradient id="g"><stop offset="0" stop-color="#ffd58a"/><stop offset="1" stop-color="#ffd58a" stop-opacity="0"/></radialGradient></defs>
    <path d="M24 88V40Q24 12 50 12t26 28v48z" fill="#4A1522" stroke="#C9B07A" stroke-width="3"/>
    <circle cx="50" cy="54" r="30" fill="url(#g)"/>
    <path d="M50 14v74M24 52h52" stroke="#C9B07A" stroke-width="2" opacity=".55"/>
    <path d="M50 40q9 12 0 19q-9-7 0-19z" fill="#fff2cf"/><rect x="45" y="60" width="10" height="17" fill="#F3ECDD"/>
  </g></svg>`;

const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, size, pad] of [["icon-192", 192, 1], ["icon-512", 512, 1], ["icon-maskable-512", 512, 0.72], ["apple-touch-icon", 180, 0.92]]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>body{margin:0;width:${size}px;height:${size}px}</style>${art(pad)}`);
  await page.screenshot({ path: `assets/icons/${name}.png` });
}
await browser.close();
