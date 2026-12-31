import type { KeyTypeId } from "./types";
import { useSound } from "./state";

type Output = { audio: AudioContext; noise: AudioBuffer; master: AudioNode };
let output: Output | undefined;

function createOutput(): Output {
  const audio = new AudioContext({ latencyHint: "interactive" });
  const noise = audio.createBuffer(1, audio.sampleRate * 0.4, audio.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

  const master = audio.createDynamicsCompressor();
  master.threshold.value = -10;
  master.ratio.value = 6;
  master.attack.value = 0.001;
  master.release.value = 0.08;
  const volume = audio.createGain();
  volume.gain.value = 0.75; // leaves headroom, so loud keys do not crackle
  master.connect(volume).connect(audio.destination);

  // An inaudible hum keeps speakers and headphones awake; many sleep and miss short sounds.
  const awake = audio.createOscillator();
  awake.frequency.value = 30;
  const awakeGain = audio.createGain();
  awakeGain.gain.value = 0.0005;
  awake.connect(awakeGain).connect(audio.destination);
  awake.start();
  return { audio, noise, master };
}

/** How each type differs: overall pitch and volume, then how much sharp click, hollow ring and knock it has. */
const VOICES: Record<KeyTypeId, { pitch: number; level: number; click: number; ring: number; knock: number }> = {
  mechanical: { pitch: 1, level: 1, click: 1, ring: 1, knock: 1 },
  optical: { pitch: 1.4, level: 0.9, click: 1.9, ring: 0.6, knock: 0.35 },
  magnetic: { pitch: 0.74, level: 1, click: 0.45, ring: 1.15, knock: 1.1 },
  membrane: { pitch: 0.55, level: 0.5, click: 0.1, ring: 0.55, knock: 0.9 },
};

/** A synthesized key: a sharp click, then the hollow ring of the case. Bigger keys sound deeper. */
function strike({ audio, noise, master }: Output, width: number, down: boolean, type: KeyTypeId) {
  const voice = VOICES[type];
  const now = audio.currentTime + 0.008;
  const pitch = (0.95 + Math.random() * 0.1) * (1.14 - Math.min(width, 4) * 0.1) * (down ? 1 : 1.35) * voice.pitch;
  const level = (down ? 1 : 0.35) * voice.level;

  const burst = (frequency: number, q: number, gain: number, length: number) => {
    const source = audio.createBufferSource();
    source.buffer = noise;
    const filter = audio.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = frequency * pitch;
    filter.Q.value = q;
    const envelope = audio.createGain();
    envelope.gain.setValueAtTime(gain * level, now);
    envelope.gain.exponentialRampToValueAtTime(0.0005, now + length);
    source.connect(filter).connect(envelope).connect(master);
    source.start(now, Math.random() * 0.2, length + 0.02);
  };
  burst(3200, 0.8, 0.9 * voice.click, 0.022);
  burst(1050, 4, 2.6 * voice.ring, 0.08);
  burst(480, 5, 4.2 * voice.ring, 0.13);

  const knock = audio.createOscillator();
  knock.type = "triangle";
  knock.frequency.setValueAtTime(330 * pitch, now);
  knock.frequency.exponentialRampToValueAtTime(190 * pitch, now + 0.09);
  const envelope = audio.createGain();
  envelope.gain.setValueAtTime(0.75 * voice.knock * level, now);
  envelope.gain.exponentialRampToValueAtTime(0.0005, now + 0.11);
  knock.connect(envelope).connect(master);
  knock.start(now);
  knock.stop(now + 0.13);
}

export function playKey(width: number, down: boolean, type: KeyTypeId = "mechanical") {
  if (!useSound.getState().sound) return;
  output ??= createOutput();
  const current = output;
  const play = () => strike(current, width, down, type);
  if (current.audio.state === "running") play();
  else if (down) void current.audio.resume().then(play);
}
