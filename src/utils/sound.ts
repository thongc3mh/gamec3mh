let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  volume = 0.07,
  delay = 0,
  endFreq?: number
) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(35, endFreq), now + duration);
  }
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playClick(enabled: boolean) {
  if (!enabled) return;
  playTone(540, 0.05, 'triangle', 0.05);
}

export function playTick(enabled: boolean, pitch = 680) {
  if (!enabled) return;
  playTone(pitch, 0.035, 'square', 0.035);
}

export function playBounce(enabled: boolean, pitch = 440) {
  if (!enabled) return;
  playTone(pitch, 0.08, 'sine', 0.05, 0, pitch * 1.4);
}

export function playPop(enabled: boolean) {
  if (!enabled) return;
  playTone(320, 0.09, 'triangle', 0.06, 0, 110);
}

export function playBoing(enabled: boolean) {
  if (!enabled) return;
  playTone(190, 0.22, 'sine', 0.07, 0, 560);
  playTone(560, 0.16, 'triangle', 0.045, 0.14, 340);
}

export function playWhoosh(enabled: boolean) {
  if (!enabled) return;
  playTone(180, 0.18, 'triangle', 0.055, 0, 720);
}

export function playHeartbeat(enabled: boolean, intensity = 1) {
  if (!enabled) return;
  const vol = Math.min(0.11, 0.055 + intensity * 0.035);
  playTone(92, 0.09, 'sine', vol, 0, 48);
  playTone(84, 0.11, 'sine', vol * 0.85, 0.13, 44);
}

export function playStart(enabled: boolean) {
  if (!enabled) return;
  playTone(440, 0.09, 'triangle', 0.07, 0);
  playTone(554.37, 0.09, 'triangle', 0.07, 0.08);
  playTone(659.25, 0.14, 'triangle', 0.08, 0.16);
}

export function playFanfare(enabled: boolean) {
  if (!enabled) return;
  const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
  notes.forEach((n, idx) => {
    playTone(n, idx >= 3 ? 0.45 : 0.14, 'triangle', 0.085, idx * 0.08);
  });
  // Warm bass chord underneath
  playTone(261.63, 0.55, 'sine', 0.07, 0.24);
}

export function playWrong(enabled: boolean) {
  if (!enabled) return;
  playTone(210, 0.14, 'sawtooth', 0.045, 0, 140);
}
