import { store } from "../sauvegarde.js";
/* ---------- les sons (Web Audio) ---------- */
let AC = null,
  sonOn = store.get("tarsif-son", true),
  bruit = null;
const ac = () => {
  if (!AC) {
    try {
      AC = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {}
  }
  if (AC && AC.state === "suspended") AC.resume();
  return AC;
};
function ton(f, d, type = "sine", v = 0.1, f2 = 0, t0 = 0) {
  if (!sonOn) return;
  const a = ac();
  if (!a) return;
  const t = a.currentTime + t0,
    o = a.createOscillator(),
    g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + d);
  o.connect(g);
  g.connect(a.destination);
  o.start(t);
  o.stop(t + d + 0.02);
}
function frotte(d, v, freq) {
  if (!sonOn) return;
  const a = ac();
  if (!a) return;
  if (!bruit) {
    bruit = a.createBuffer(1, a.sampleRate * 0.4, a.sampleRate);
    const b = bruit.getChannelData(0);
    for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1;
  }
  const s = a.createBufferSource(),
    f = a.createBiquadFilter(),
    g = a.createGain(),
    t = a.currentTime;
  s.buffer = bruit;
  f.type = "bandpass";
  f.frequency.value = freq;
  f.Q.value = 1.2;
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + d);
  s.connect(f);
  f.connect(g);
  g.connect(a.destination);
  s.start(t);
  s.stop(t + d);
}
const SON = {
  pas() {
    frotte(0.05, 0.05, 900);
  },
  pousse() {
    frotte(0.2, 0.22, 320);
    ton(95, 0.12, "triangle", 0.1, 70);
  },
  bute() {
    ton(130, 0.09, "square", 0.04, 90);
  },
  tap() {
    ton(660, 0.05, "sine", 0.05);
  },
  range() {
    [659, 988].forEach((f, i) => ton(f, 0.22, "triangle", 0.1, 0, i * 0.09));
  },
  gagne() {
    [523, 659, 784, 1047, 1319].forEach((f, i) =>
      ton(f, 0.32, "triangle", 0.1, 0, i * 0.11),
    );
  },
  oups() {
    ton(330, 0.16, "sine", 0.07, 262);
    ton(262, 0.2, "sine", 0.07, 220, 0.15);
  },
};

export { ac, SON, sonOn };
export function changeSon() {
  sonOn = !sonOn;
  store.set("tarsif-son", sonOn);
}
