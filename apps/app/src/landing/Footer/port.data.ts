/* The port scene: the sheet stood on its edge. The quay line is the drawing's
   ground; the ship floats in front of it; the cranes stand on it. One loop
   carries the story: a dashed container leaves the ship, is set down solid on
   the quay, and the next one is proposed again.

   Percentages in Port.module.css follow this clock. Retime every keyframe
   together, here and in the caption beats. */

export const LOOP_SECONDS = 16;

/* Caption beats, in the same order and proportions as the scene keyframes.
   The words name the actor as well as the state, so the scene has a subject. */
export const BEATS = [
  { word: "Copilot proposes", at: 0 },
  { word: "The crane lifts", at: 16 },
  { word: "You commit", at: 42 },
  { word: "Reopened", at: 80 },
] as const;
