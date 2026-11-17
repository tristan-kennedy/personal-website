let context: AudioContext | null = null;
let muted = false;

export const toggleMute = () => (muted = !muted);
export const isMuted = () => muted;

export function wake() {
  if (!context) {
    try {
      context = new AudioContext();
    } catch {
      return;
    }
  }
  if (context.state === "suspended") void context.resume();
}

function blip(
  frequency: number,
  length: number,
  volume: number,
  type: OscillatorType,
) {
  if (!context || muted) return;
  const now = context.currentTime;
  const osc = context.createOscillator();
  const gain = context.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);
  osc.frequency.exponentialRampToValueAtTime(frequency * 0.5, now + length);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + length);
  osc.connect(gain).connect(context.destination);
  osc.start(now);
  osc.stop(now + length);
}

function hiss(length: number, volume: number, cutoff: number) {
  if (!context || muted) return;
  const now = context.currentTime;
  const samples = Math.floor(context.sampleRate * length);
  const buffer = context.createBuffer(1, samples, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < samples; i++)
    data[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / samples);
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();
  source.buffer = buffer;
  filter.type = "bandpass";
  filter.frequency.value = cutoff;
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(context.destination);
  source.start(now);
}

export const sounds = {
  hit: () => blip(520, 0.07, 0.25, "square"),
  bounce: () => blip(260, 0.05, 0.12, "triangle"),
  net: () => blip(120, 0.12, 0.2, "sawtooth"),
  cheer: () => hiss(0.7, 0.35, 1400),
  point: () => blip(880, 0.18, 0.12, "square"),
};
