// Writes js/config.js from environment variables; null (demo mode) if any is missing.
import fs from "node:fs";
const names = {
  apiKey: "FIREBASE_API_KEY", authDomain: "FIREBASE_AUTH_DOMAIN", databaseURL: "FIREBASE_DATABASE_URL",
  projectId: "FIREBASE_PROJECT_ID", appId: "FIREBASE_APP_ID",
};
const values = Object.fromEntries(Object.entries(names).map(([k, v]) => [k, (process.env[v] || "").trim()]));
const missing = Object.entries(values).filter(([, v]) => !v).map(([k]) => names[k]);
const out = process.argv[2] || "js/config.js";
fs.writeFileSync(out, missing.length
  ? "export const firebaseConfig = null;\n"
  : `export const firebaseConfig = ${JSON.stringify(values, null, 2)};\n`);
console.log(missing.length ? `Demo mode: missing ${missing.join(", ")}` : "Firebase config written");
