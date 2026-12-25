// Small DOM helpers shared by the TV and phone screens.
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const JA = /([\u3000-\u30ff\u3400-\u9fff\uff01-\uff60]+(?:[ 　、。・〜!?]*[\u3000-\u30ff\u3400-\u9fff\uff01-\uff60]+)*)/g;
/** Escaped text with Japanese runs marked lang="ja". */
export const rich = (s) => esc(s).replace(JA, '<span lang="ja">$1</span>');

export const sentences = (text) => text.match(/[^.!?…]+(?:[.!?…]+["'’”]*\s*|$)/g) || [text];

export const store = {
  get(key, fallback = null) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
  },
  set(key, value) {
    try { value == null ? localStorage.removeItem(key) : localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage full or blocked */ }
  },
};

/** Replaces an element's HTML only when it changes, keeping focus, typing and scroll. */
export function paint(el, html) {
  if (el._html === html) return false;
  const active = el.contains(document.activeElement) ? document.activeElement : null;
  const key = active?.dataset.key;
  const typing = active && /^(INPUT|TEXTAREA)$/.test(active.tagName) && active.type !== "range";
  const value = typing ? active.value : null;
  const caret = typing ? [active.selectionStart, active.selectionEnd] : null;
  const scroll = el.scrollTop;
  el.innerHTML = html;
  el._html = html;
  el.scrollTop = scroll;
  if (key) {
    const next = el.querySelector(`[data-key="${CSS.escape(key)}"]`);
    if (next) {
      if (typing) next.value = value;
      next.focus({ preventScroll: true });
      if (caret) try { next.setSelectionRange(...caret); } catch { /* not a text field */ }
    }
  }
  return true;
}

export async function keepAwake() {
  const request = async () => {
    try { await navigator.wakeLock?.request("screen"); } catch { /* not allowed */ }
  };
  await request();
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") request(); });
}

export function registerServiceWorker({ activate = false } = {}) {
  if (!("serviceWorker" in navigator)) return;
  navigator.serviceWorker.register(new URL("../sw.js", import.meta.url)).then((reg) => {
    if (!activate) return;
    // Only the landing page lets a new version take over, never a game in progress.
    const skip = (w) => w?.postMessage("skip-waiting");
    skip(reg.waiting);
    reg.addEventListener("updatefound", () => {
      const w = reg.installing;
      w?.addEventListener("statechange", () => { if (w.state === "installed") skip(w); });
    });
  }).catch(() => { /* private browsing or insecure origin */ });
}
