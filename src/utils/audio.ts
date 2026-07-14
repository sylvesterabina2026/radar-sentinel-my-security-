/**
 * Aegis-20K Tactical Audio Synthesizer.
 * Uses Web Audio API to generate procedural sonar pings, alert tones,
 * and ambience sounds for the simulation HUD.
 */

let audioCtx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let ambienceNode: OscillatorNode | null = null;
let ambienceGain: GainNode | null = null;
let initialized = false;

function getCtx(): AudioContext {
  if (!audioCtx) {
    audioCtx = new AudioContext();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.3;
    masterGain.connect(audioCtx.destination);
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }
  return audioCtx;
}

function getMaster(): GainNode {
  getCtx();
  return masterGain!;
}

export function initAudio() {
  if (initialized) return;
  getCtx();
  initialized = true;
}

export function playSonarPing(freq = 800, duration = 0.2) {
  const ctx = getCtx();
  const master = getMaster();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(freq * 0.5, ctx.currentTime + duration);
  gain.gain.setValueAtTime(0.4, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  osc.connect(gain);
  gain.connect(master);
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + duration);
}

export function playAlert(freq = 1200, duration = 0.15) {
  const ctx = getCtx();
  const master = getMaster();
  for (let i = 0; i < 3; i++) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.value = freq;
    const t = ctx.currentTime + i * (duration * 1.5);
    gain.gain.setValueAtTime(0.3, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t);
    osc.stop(t + duration);
  }
}

export function playLockOn() {
  const ctx = getCtx();
  const master = getMaster();
  const dur = 0.6;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(200, ctx.currentTime);
  osc.frequency.linearRampToValueAtTime(600, ctx.currentTime + dur * 0.5);
  osc.frequency.linearRampToValueAtTime(900, ctx.currentTime + dur);
  gain.gain.setValueAtTime(0.2, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(0.4, ctx.currentTime + dur * 0.5);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + dur);
}

export function playIntercept() {
  const ctx = getCtx();
  const master = getMaster();
  const dur = 0.8;
  for (let i = 0; i < 4; i++) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    const t = ctx.currentTime + i * 0.15;
    osc.frequency.setValueAtTime(400 + i * 200, t);
    gain.gain.setValueAtTime(0.3, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t);
    osc.stop(t + 0.12);
  }
}

export function startAmbience() {
  if (ambienceNode) return;
  const ctx = getCtx();
  const master = getMaster();
  ambienceNode = ctx.createOscillator();
  ambienceGain = ctx.createGain();
  ambienceNode.type = "sine";
  ambienceNode.frequency.value = 45;
  ambienceGain.gain.value = 0.04;
  ambienceNode.connect(ambienceGain);
  ambienceGain.connect(master);
  ambienceNode.start();
}

export function stopAmbience() {
  if (ambienceNode) {
    ambienceNode.stop();
    ambienceNode.disconnect();
    ambienceNode = null;
  }
  if (ambienceGain) {
    ambienceGain.disconnect();
    ambienceGain = null;
  }
}

export function setMasterVolume(v: number) {
  if (masterGain) {
    masterGain.gain.value = Math.max(0, Math.min(1, v));
  }
}

export function playThreatSpotted() {
  playAlert(1000, 0.1);
  setTimeout(() => playAlert(1400, 0.1), 120);
  setTimeout(() => playAlert(1800, 0.1), 240);
}