// Picks Firebase when a config exists, otherwise the in-browser demo transport.
export const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function makeCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
}

export const cleanCode = (s) =>
  String(s || "").toUpperCase().split("").filter((c) => ALPHABET.includes(c)).join("").slice(0, 6);

export async function createTransport({ demo = false, storyVersion = "1" } = {}) {
  let config = null;
  if (!demo) {
    try { ({ firebaseConfig: config } = await import("../config.js")); } catch { config = null; }
  }
  if (!config) return (await import("./local.js")).createLocalTransport({ storyVersion, makeCode });
  return (await import("./firebase.js")).createFirebaseTransport({ config, storyVersion, makeCode });
}
