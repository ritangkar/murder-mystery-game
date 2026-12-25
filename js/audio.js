// All sound is synthesised with the Web Audio API.
import { store } from "./ui.js";

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
const NOTES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** "Bb4:2" -> [midi, beats]; "-:1" is a rest. */
export function parse(line) {
  return line.trim().split(/\s+/).map((tok) => {
    const [n, len = "1"] = tok.split(":");
    if (n === "-") return [null, Number(len)];
    const m = n.match(/^([A-G])([#b]?)(\d)$/);
    return [12 * (Number(m[3]) + 1) + NOTES[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0), Number(len)];
  });
}

// Public-domain carols as note lists (beat = one second).
export const CAROLS = {
  // Gruber, 1818. B flat major, 3/4.
  "carillon-silent-night": {
    beat: 1,
    notes: parse(`F4:1.5 G4:.5 F4:1 D4:3  F4:1.5 G4:.5 F4:1 D4:3  C5:2 C5:1 A4:3  Bb4:2 Bb4:1 F4:3
      G4:2 G4:1 Bb4:1.5 A4:.5 G4:1 F4:1.5 G4:.5 F4:1 D4:3  G4:2 G4:1 Bb4:1.5 A4:.5 G4:1 F4:1.5 G4:.5 F4:1 D4:3
      C5:2 C5:1 Eb5:1.5 C5:.5 A4:1 Bb4:3 D5:3  Bb4:1 F4:1 D4:1 F4:1.5 Eb4:.5 C4:1 Bb3:6`),
  },
  // Adam, 1847. C major, 6/8, first two phrases.
  "carillon-o-holy-night": {
    beat: 0.55,
    notes: parse(`E4:3 E4:2 E4:1 G4:3 -:2 G4:1 A4:3 F4:2 A4:1 C5:6
      G4:2 G4:1 E4:2 F4:1 G4:3 F4:2 D4:1 C4:6
      E4:3 E4:2 E4:1 G4:3 -:2 G4:1 A4:3 F4:2 A4:1 C5:6
      G4:2 G4:1 F#4:2 E4:1 B4:3 F#4:2 A4:1 G4:6`),
  },
};

// Short original loops. Each voice: [instrument, volume, notes].
const loop = (bpm, ...voices) => ({ beat: 60 / bpm, voices: voices.map(([inst, vol, line]) => ({ inst, vol, notes: parse(line) })) });
const THEME = "D5:2 F5:1 E5:2 C#5:1 D5:2 A4:1 -:3 Bb4:2 D5:1 C5:2 A4:1 G#4:2 A4:1 -:3";
const THEME_BASS = "D3:3 A2:3 D3:3 F3:3 G2:3 A2:3 E3:3 A2:3";
export const THEMES = {
  MU1: loop(66, ["piano", 0.5, THEME], ["piano", 0.22, THEME_BASS]),
  MU1major: loop(72, ["piano", 0.5, "D5:2 F#5:1 E5:2 C#5:1 D5:2 A4:1 -:3 B4:2 D5:1 C#5:2 A4:1 B4:2 C#5:1 D5:3"], ["piano", 0.22, "D3:3 A2:3 D3:3 F#3:3 G2:3 A2:3 G2:3 D3:3"]),
  MU1reverse: loop(56, ["celesta", 0.18, THEME.split(" ").reverse().join(" ")]),
  MU2: loop(92, ["piano", 0.3, "A4:1.5 C5:.5 F5:2 E5:1.5 D5:.5 C5:2 D5:1 F5:1 A4:2 G4:3 -:1"], ["bass", 0.45, "F2 A2 C3 D3 A2 C3 E3 C3 Bb2 D3 F3 D3 C3 E3 G2 C2"], ["brush", 0.12, "C4 C4:.66 C4:.34 C4 C4:.66 C4:.34"]),
  MU2slow: loop(46, ["piano", 0.3, "A4:1.5 C5:.5 F5:2 E5:1.5 D5:.5 C5:2 D5:1 F5:1 A4:2 G4:3 -:1"], ["pad", 0.12, "F3:4 C3:4 Bb2:4 C3:4"]),
  MU3: loop(60, ["celesta", 0.3, "D5:1 F5:1 Bb5:2 A5:1 F5:3 G5:1 Eb5:1 D5:2 C5:4"], ["pad", 0.16, "Bb3:4 F3:4 Eb3:4 F3:4"]),
  MU4: loop(80, ["bass", 0.5, "A1 A1 -:1 A1 A1 A1 -:1 C2"], ["pluck", 0.22, "-:2 E4 -:3 C4 -:1 -:2 D4 E4 -:4"]),
  MU5: loop(72, ["pluck", 0.3, "E3 -:1 B3 -:1 G3 -:2 -:1 C4 -:1 B3 A3 -:2"], ["cello", 0.12, "E2:8 C2:8"]),
  MU6: loop(60, ["lead", 0.14, "G4:2 Eb4:1 D4:1 C4:3 -:1 Ab4:2 G4:2 F4:1 D4:3 -:2"], ["pad", 0.14, "C3:8 C3:8"]),
  MU7: loop(40, ["cello", 0.09, "A1:8 G1:8"]),
  cello: loop(30, ["cello", 0.16, "D2:8"]),
  confirm0: loop(30, ["cello", 0.18, "C2:4"]),
  confirm1: loop(30, ["cello", 0.2, "C#2:4"]),
  confirm2: loop(30, ["cello", 0.22, "D2:4"]),
};

export const SCENE_MUSIC = {
  "1.1": "MU1", "1.2": "MU2", "1.5": "MU3", "1.6": "MU1reverse", "1.7": "MU4", "2.1": "MU4", "2.2": "MU5", "2.3": "MU5",
  "2.4": "MU6", "3.1": "MU5", "3.2": "MU7", "3.3": "MU6", "3.4": "MU3", "4.2": "cello", "4.3": "MU4", "4.5": "MU1reverse",
  "4.6": "MU3", "5.2": "confirm0", "5.3": "MU4", "5.4": "MU2slow", "5.6": "MU3", "5.7": "MU1", "5.9": "MU1major", "5.10": "MU2",
};
export const INTERVIEW_TONES = { haruka: 74, toru: 67, ashworth: 62, reiko: 77, kuze: 50, mizuno: 57 };

export function createAudio(muteKey = "xa:mute") {
  let ctx = null;
  let master, musicBus, sfxBus, noiseBuffer;
  let muted = !!store.get(muteKey, false);
  let current = null;
  let timer = 0;
  let live = new Set();

  function ensure() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return ctx; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 1;
    master.connect(ctx.destination);
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    buses();
    return ctx;
  }
  function buses() {
    musicBus = ctx.createGain();
    musicBus.gain.value = 0.35;
    musicBus.connect(master);
    sfxBus = ctx.createGain();
    sfxBus.connect(master);
  }

  function track(node, end) {
    live.add(node);
    node.onended = () => live.delete(node);
    node.stop(end);
  }

  function osc(bus, freq, t, dur, vol, type = "sine", attack = 0.01) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(bus);
    o.start(t);
    track(o, t + dur + 0.05);
  }

  function noise(bus, t, dur, vol, freq, type = "bandpass", attack = 0.01) {
    const s = ctx.createBufferSource();
    s.buffer = noiseBuffer;
    s.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(bus);
    s.start(t);
    track(s, t + dur + 0.05);
  }

  const instruments = {
    piano: (b, f, t, d, v) => { osc(b, f, t, d + 1.2, v, "triangle"); osc(b, f * 2, t, d * 0.6 + 0.3, v * 0.25); },
    celesta: (b, f, t, d, v) => { osc(b, f * 2, t, d + 0.8, v); osc(b, f * 6, t, 0.25, v * 0.2); },
    pluck: (b, f, t, d, v) => osc(b, f, t, 0.45, v, "triangle", 0.005),
    bass: (b, f, t, d, v) => osc(b, f, t, Math.min(d, 0.9) + 0.2, v, "triangle"),
    pad: (b, f, t, d, v) => { osc(b, f, t, d + 1, v, "sine", d * 0.35); osc(b, f * 1.503, t, d + 1, v * 0.5, "sine", d * 0.35); },
    cello: (b, f, t, d, v) => { osc(b, f * 2, t, d, v * 0.5, "sawtooth", d * 0.3); osc(b, f, t, d, v, "triangle", d * 0.3); },
    lead: (b, f, t, d, v) => osc(b, f, t, d, v, "square", 0.12),
    brush: (b, f, t, d, v) => noise(b, t, 0.12, v, 5000, "highpass"),
    // Bronze bell: inharmonic partials.
    bell: (b, f, t, d, v) => [[0.5, 0.35], [1, 1], [1.19, 0.4], [1.56, 0.25], [2, 0.35], [2.74, 0.2], [3.76, 0.1]]
      .forEach(([r, a]) => osc(b, f * r, t, (d + 2.5) / Math.sqrt(r), v * a * 0.22, "sine", 0.004)),
  };

  function playVoices(theme, start) {
    let longest = 0;
    for (const voice of theme.voices) {
      let t = start;
      for (const [midi, len] of voice.notes) {
        const d = len * theme.beat;
        if (midi != null) instruments[voice.inst](musicBus, hz(midi), t, d, voice.vol);
        t += d;
      }
      longest = Math.max(longest, t - start);
    }
    return longest;
  }

  function stopMusic() {
    clearTimeout(timer);
    current = null;
    if (!ctx) return;
    const old = musicBus;
    old.gain.setTargetAtTime(0, ctx.currentTime, 0.25);
    setTimeout(() => old.disconnect(), 1500);
    musicBus = ctx.createGain();
    musicBus.gain.value = 0.35;
    musicBus.connect(master);
  }

  const api = {
    unlock: ensure,
    get muted() { return muted; },
    setMuted(value) {
      muted = value;
      store.set(muteKey, value);
      if (ctx) master.gain.setValueAtTime(value ? 0 : 1, ctx.currentTime);
    },
    music(id) {
      if (current === (id || null) || !ensure()) return;
      stopMusic();
      const theme = THEMES[id];
      if (!theme) return;
      current = id;
      const again = (start) => {
        const len = playVoices(theme, start);
        timer = setTimeout(() => again(start + len), Math.max(100, (start + len - ctx.currentTime - 0.3) * 1000));
      };
      again(ctx.currentTime + 0.1);
    },
    /** Plays a named cue and returns its length in seconds. */
    cue(name) {
      if (!ensure()) return 0;
      const t = ctx.currentTime + 0.03;
      if (CAROLS[name]) {
        stopMusic();
        const { beat, notes } = CAROLS[name];
        let at = t;
        for (const [midi, len] of notes) {
          if (midi != null) instruments.bell(sfxBus, hz(midi + 12), at, len * beat, 0.9);
          at += len * beat;
        }
        return at - t + 1.5;
      }
      switch (name) {
        case "evidence-arrive":
          noise(sfxBus, t, 0.35, 0.12, 3200);
          instruments.bell(sfxBus, hz(76), t + 0.15, 0.5, 0.5);
          instruments.bell(sfxBus, hz(83), t + 0.42, 0.8, 0.45);
          return 1.5;
        case "phone-vibrate":
          for (const at of [0, 0.7]) { osc(sfxBus, 150, t + at, 0.45, 0.25, "sawtooth", 0.03); noise(sfxBus, t + at, 0.4, 0.05, 400); }
          return 1.3;
        case "rain-soft":
          noise(sfxBus, t, 10, 0.09, 1800, "lowpass", 1);
          return 10;
        case "lock-gold-card":
          noise(sfxBus, t, 0.08, 0.4, 2500);
          osc(sfxBus, 1760, t + 0.2, 0.12, 0.15, "square");
          osc(sfxBus, 2349, t + 0.34, 0.18, 0.12, "square");
          return 0.6;
        case "music-stops": api.silence(); return 0;
        case "lamp": noise(sfxBus, t, 0.05, 0.3, 3000); osc(sfxBus, 520, t, 0.25, 0.1); return 0.3;
        case "flourish": [72, 76, 79, 84].forEach((m, i) => instruments.celesta(sfxBus, hz(m), t + i * 0.12, 0.4, 0.2)); return 1.5;
        case "tone": return 1;
        default: return 0;
      }
    },
    tone(midi) { if (ensure()) instruments.cello(sfxBus, hz(midi), ctx.currentTime + 0.05, 2.5, 0.14); },
    /** Everything stops within 40 ms. */
    silence() {
      clearTimeout(timer);
      current = null;
      if (!ctx) return;
      const t = ctx.currentTime;
      for (const bus of [musicBus, sfxBus]) {
        bus.gain.setValueAtTime(bus.gain.value, t);
        bus.gain.linearRampToValueAtTime(0, t + 0.035);
      }
      live.forEach((n) => { try { n.stop(t + 0.04); } catch { /* already stopped */ } });
      live = new Set();
      buses();
    },
  };
  return api;
}
