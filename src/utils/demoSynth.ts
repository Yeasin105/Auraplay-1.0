import type { Track } from '../types';

export const DEMO_TRACKS: Track[] = [
  {
    id: 'demo-morning',
    title: 'সকালের আলাপ (নমুনা)',
    artist: 'সুর স্টুডিও',
    album: 'অফলাইন প্রিভিউ',
    duration: 28,
    favorite: false,
    source: 'demo',
    mediaKind: 'audio',
    addedAt: 3,
    demoKey: 'morning',
  },
  {
    id: 'demo-rain',
    title: 'বৃষ্টির ছন্দ (নমুনা)',
    artist: 'সুর স্টুডিও',
    album: 'অফলাইন প্রিভিউ',
    duration: 28,
    favorite: false,
    source: 'demo',
    mediaKind: 'audio',
    addedAt: 2,
    demoKey: 'rain',
  },
  {
    id: 'demo-flute',
    title: 'রাতের বাঁশি (নমুনা)',
    artist: 'সুর স্টুডিও',
    album: 'অফলাইন প্রিভিউ',
    duration: 28,
    favorite: false,
    source: 'demo',
    mediaKind: 'audio',
    addedAt: 1,
    demoKey: 'flute',
  },
];

function writeString(view: DataView, offset: number, str: string) {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

/**
 * Generates a real playable WAV Blob entirely in-memory so the built-in
 * preview tracks support full seeking, EQ, visualizer, and offline playback.
 */
export function synthesizeDemoWav(demoKey: 'morning' | 'rain' | 'flute', durationSec = 28): Blob {
  const sampleRate = 22050;
  const numSamples = Math.floor(sampleRate * durationSec);
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(view, 36, 'data');
  view.setUint32(40, numSamples * 2, true);

  let noiseState = 1337;
  const rand = () => {
    noiseState = (noiseState * 16807) % 2147483647;
    return (noiseState - 1073741823.5) / 1073741823.5;
  };

  let lp1 = 0;
  let lp2 = 0;

  // Pentatonic-inspired rag frequencies (Hz)
  const morningNotes = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 440.0, 392.0];
  const fluteNotes = [293.66, 349.23, 392.0, 440.0, 523.25, 587.33, 440.0, 349.23];

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const fadeIn = Math.min(1, t / 1.5);
    const fadeOut = Math.min(1, (durationSec - t) / 2.0);
    const masterEnv = fadeIn * fadeOut;

    let sample = 0;

    if (demoKey === 'morning') {
      // Warm harmonic tanpura-like drone + gentle plucked melody
      const drone =
        0.16 * Math.sin(2 * Math.PI * 130.81 * t) +
        0.1 * Math.sin(2 * Math.PI * 196.0 * t + 0.4) +
        0.05 * Math.sin(2 * Math.PI * 261.63 * t + 0.9);
      const dronePulse = 0.72 + 0.28 * Math.sin(2 * Math.PI * 0.25 * t);

      const stepLen = 1.75;
      const idx = Math.floor(t / stepLen) % morningNotes.length;
      const localT = t % stepLen;
      const freq = morningNotes[idx];
      const env = Math.min(1, localT / 0.08) * Math.exp(-localT * 1.45);
      const pluck =
        0.26 * Math.sin(2 * Math.PI * freq * t) +
        0.1 * Math.sin(2 * Math.PI * freq * 2 * t) * Math.exp(-localT * 2.5);

      sample = drone * dronePulse + pluck * env;
    } else if (demoKey === 'rain') {
      // Soft filtered rain ambience + occasional warm chord swell
      const raw = rand();
      lp1 += 0.08 * (raw - lp1);
      lp2 += 0.03 * (lp1 - lp2);
      const rainNoise = (lp1 - lp2) * 1.55;
      const droplet = Math.max(0, Math.sin(2 * Math.PI * 0.35 * t)) * 0.1;
      const warmChord =
        (0.08 * Math.sin(2 * Math.PI * 196.0 * t) +
          0.07 * Math.sin(2 * Math.PI * 246.94 * t) +
          0.05 * Math.sin(2 * Math.PI * 293.66 * t)) *
        (0.55 + 0.45 * Math.sin(2 * Math.PI * 0.14 * t));
      sample = rainNoise * (0.45 + droplet) + warmChord;
    } else {
      // Expressive night flute melody over soft bass pad
      const stepLen = 2.0;
      const idx = Math.floor(t / stepLen) % fluteNotes.length;
      const localT = t % stepLen;
      const baseFreq = fluteNotes[idx];
      const vibrato = 1 + 0.006 * Math.sin(2 * Math.PI * 5.2 * t);
      const env = Math.min(1, localT / 0.22) * Math.exp(-localT * 0.85);
      const flute =
        0.3 * Math.sin(2 * Math.PI * baseFreq * vibrato * t) +
        0.06 * Math.sin(2 * Math.PI * baseFreq * 2 * vibrato * t);
      const breath = (rand() * 0.025) * env;
      const pad =
        0.11 * Math.sin(2 * Math.PI * 146.83 * t) +
        0.07 * Math.sin(2 * Math.PI * 220.0 * t);
      sample = flute * env + breath + pad;
    }

    const clamped = Math.max(-0.92, Math.min(0.92, sample * masterEnv));
    view.setInt16(44 + i * 2, Math.round(clamped * 32767), true);
  }

  return new Blob([buffer], { type: 'audio/wav' });
}
