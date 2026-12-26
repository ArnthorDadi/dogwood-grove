// His answers to each habit (design §7.5). A habit is only named in this folder
// (FR-013). Like the habits, never imported by the partner's route (NFR-011).
import type { HabitId } from "./habits";

export const ABOUT: Record<HabitId, readonly [string, string, string]> = {
  "core.read": ["Any good? No spoilers.", "What happens next?", "Read me the best line later."],
  "core.exercise": ["Look at you go.", "How do your legs feel?", "Strong. Come sit down now."],
  "core.hydrate": ["You and the plants both.", "Good. Water for everyone.", "Cheers to that."],
  "core.cook": ["It smells great in here.", "Did you save me some?", "What was on the menu?"],
  "core.house-task": [
    "Thank you. I saw that.",
    "The house looks happier.",
    "One less thing for us both.",
  ],
  "core.paint": ["Can I see it?", "Which colors today?", "I want that one on the wall."],
  "bonus.tidy-up": [
    "I can see the floor again.",
    "It feels calmer in here.",
    "Ah, so that's where it was.",
  ],
  "bonus.cook-something-new": [
    "Brave. How did it taste?",
    "Would you make it again?",
    "I get to taste it, right?",
  ],
  "bonus.call-a-friend": [
    "How are they doing?",
    "Did you two laugh a lot?",
    "Say hi from me next time.",
  ],
  "bonus.music-practice": [
    "I was listening.",
    "Play me that bit again?",
    "It's stuck in my head now.",
  ],
  "bonus.stretch": [
    "Did your back thank you?",
    "Ahh. I felt that from here.",
    "Teach me that one.",
  ],
  "bonus.journal": ["Was I in it?", "Good to get it on paper.", "A page for today. Nice."],
};
