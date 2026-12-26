/**
 * His side of the conversation as a small store beside the owner's: it reads
 * the garden, picks his line and remembers on this device what he has said
 * (FR-120, FR-174). No request, no timer.
 */
import { z } from "zod";
import type { HabitId } from "../shared/definitions/habits";
import type { OwnerState } from "../shared/schema";
import {
  answerTo,
  isGuiding,
  type Lesson,
  lessonFor,
  lineFor,
  type Memory,
  NEW_MEMORY,
  passedBy,
  type Topic,
} from "./his-lines";
import type { OwnerStore } from "./owner-store";

export const GUIDE_KEY = "dogwood-grove.guide";

export interface GuideState {
  /** What he is teaching right now, or null. */
  readonly lesson: Lesson | null;
  /** His line of the day, under any lesson. */
  readonly line: string;
  /** The guide has not ended and was not skipped. */
  readonly guiding: boolean;
}

export interface Guide {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => GuideState;
  /** Water is still falling: he keeps his line, so he never spoils a bloom. */
  hold: () => void;
  /** The water has landed; `all` when a write was taken back. */
  release: (all?: boolean) => void;
  learned: (topic: Topic) => void;
  skip: () => void;
  answer: (habit: HabitId, day: string) => string;
}

const TopicName = z.enum(["favours", "plot", "craft", "room"]);
const StoredMemory = z.strictObject({
  skipped: z.boolean(),
  seen: z.array(TopicName),
  passed: z.partialRecord(TopicName, z.string()),
  showing: z.strictObject({ topic: TopicName, day: z.string() }).nullable(),
  asked: z.boolean(),
  plotsAt: z.number(),
  said: z.partialRecord(z.enum(["ready", "pick", "paint"]), z.string()),
  line: z.strictObject({ day: z.string(), text: z.string() }).nullable(),
  heard: z.record(z.string(), z.number()),
  shared: z.number(),
  answers: z.strictObject({ day: z.string(), of: z.record(z.string(), z.string()) }),
});

export function createGuide(
  store: Pick<OwnerStore, "getSnapshot" | "subscribe">,
  storage: Pick<Storage, "getItem" | "setItem">,
): Guide {
  const listeners = new Set<() => void>();
  let memory: Memory = read(storage);
  let shown: GuideState = { lesson: null, line: "", guiding: false };
  let held = 0;

  const remember = (next: Memory) => {
    if (next === memory) return;
    memory = next;
    try {
      storage.setItem(GUIDE_KEY, JSON.stringify(memory));
    } catch {
      // Private mode: he forgets when the page closes.
    }
  };

  const look = () => {
    const screen = store.getSnapshot();
    if (screen.name !== "garden" || held > 0) return;
    const garden: OwnerState = screen.garden;
    let next = passedBy(memory, garden.day);
    // One line a day, chosen when the garden is first seen that day (FR-120).
    const line = next.line?.day === garden.day ? next.line.text : null;
    const chosen = line === null ? lineFor(garden, next) : { text: line, memory: next };
    next = chosen.memory;
    const lesson = lessonFor(garden, next);
    const topic = lesson?.topic;
    if (topic !== next.showing?.topic || (topic && next.showing?.day !== garden.day))
      next = { ...next, showing: topic === undefined ? null : { topic, day: garden.day } };
    remember(next);
    const guiding = isGuiding(garden, next);
    if (
      shown.line === chosen.text &&
      shown.guiding === guiding &&
      JSON.stringify(shown.lesson) === JSON.stringify(lesson)
    )
      return;
    shown = { lesson, line: chosen.text, guiding };
    for (const listener of listeners) listener();
  };

  store.subscribe(look);
  look();

  return {
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: () => shown,
    hold: () => {
      held++;
    },
    release: (all = false) => {
      held = all ? 0 : Math.max(0, held - 1);
      look();
    },
    learned: (topic) => {
      if (!memory.seen.includes(topic)) remember({ ...memory, seen: [...memory.seen, topic] });
      look();
    },
    skip: () => {
      remember({ ...memory, skipped: true });
      look();
    },
    answer: (habit, day) => {
      const { text, memory: next } = answerTo(habit, day, memory);
      remember(next);
      return text;
    },
  };
}

function read(storage: Pick<Storage, "getItem">): Memory {
  try {
    const parsed = StoredMemory.safeParse(JSON.parse(storage.getItem(GUIDE_KEY) ?? "null"));
    if (parsed.success) return { ...NEW_MEMORY, ...parsed.data };
  } catch {
    // Unreadable or unavailable: he starts afresh.
  }
  return NEW_MEMORY;
}
