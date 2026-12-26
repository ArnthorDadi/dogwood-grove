/**
 * The six sounds (design §8.6), made here and not loaded. Off until she turns
 * them on (FR-070); the choice stays on this device (FR-069). A sound is never
 * the only sign of anything, and none grows with the amount.
 */
export const SOUND_KEY = "dogwood-grove.sound";

export type SoundName = "planting" | "watering" | "blooming" | "telling" | "arriving" | "crafting";

export interface Sound {
  subscribe: (listener: () => void) => () => void;
  /** Whether sounds are on. */
  getSnapshot: () => boolean;
  toggle: () => void;
  play: (name: SoundName) => void;
}

interface Note {
  readonly from: number;
  readonly to?: number;
  readonly at?: number;
  readonly length: number;
  readonly volume: number;
  readonly type?: OscillatorType;
}

/** Phone speakers play little below 400 Hz, so each sound has a part above it. */
const NOTES: Record<SoundName, readonly Note[]> = {
  planting: [
    { from: 180, to: 70, length: 0.16, volume: 0.2 },
    { from: 660, to: 330, length: 0.1, volume: 0.16, type: "triangle" },
  ],
  watering: [0, 1, 2, 3].map((n) => ({
    from: 700 + ((n * 170) % 400),
    to: 1200 + ((n * 170) % 400),
    at: n * 0.045,
    length: 0.08,
    volume: 0.12,
  })),
  blooming: [{ from: 587, length: 0.4, volume: 0.14, type: "triangle" }],
  telling: [{ from: 1500, to: 900, length: 0.07, volume: 0.07, type: "triangle" }],
  arriving: [{ from: 900, to: 600, length: 0.05, volume: 0.08, type: "triangle" }],
  crafting: [
    { from: 520, to: 300, length: 0.07, volume: 0.15, type: "triangle" },
    { from: 520, to: 300, at: 0.1, length: 0.07, volume: 0.15, type: "triangle" },
    { from: 180, to: 80, at: 0.18, length: 0.14, volume: 0.2 },
  ],
};

export function createSound(storage: Pick<Storage, "getItem" | "setItem">): Sound {
  const listeners = new Set<() => void>();
  let context: AudioContext | null = null;
  let on = false;
  try {
    on = storage.getItem(SOUND_KEY) === "on";
  } catch {
    // Storage can be unavailable (private mode); it stays off.
  }

  const play = (name: SoundName) => {
    if (!on) return;
    context ??= new AudioContext();
    if (context.state !== "running") void context.resume();
    for (const { from, to = from, at = 0, length, volume, type = "sine" } of NOTES[name]) {
      const start = context.currentTime + at;
      const tone = context.createOscillator();
      const gain = context.createGain();
      tone.type = type;
      tone.frequency.setValueAtTime(from, start);
      tone.frequency.exponentialRampToValueAtTime(to, start + length);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(volume, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
      tone.connect(gain).connect(context.destination);
      tone.start(start);
      tone.stop(start + length + 0.02);
    }
  };

  return {
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: () => on,
    toggle: () => {
      on = !on;
      try {
        storage.setItem(SOUND_KEY, on ? "on" : "off");
      } catch {
        // This visit only.
      }
      play("watering");
      for (const listener of listeners) listener();
    },
    play,
  };
}
