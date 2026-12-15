import { RateLimiter, HOUR, MINUTE } from "@convex-dev/rate-limiter";
import { components } from "./_generated/api";

export const rateLimiter = new RateLimiter(components.rateLimiter, {
  roomCreate: { kind: "token bucket", rate: 10, period: MINUTE, capacity: 10 },
  inviteCreate: { kind: "fixed window", rate: 20, period: HOUR },
  accountDelete: { kind: "fixed window", rate: 3, period: HOUR },
  // Wired by the canvas, comments and AI modules when they land.
  elementsPush: { kind: "token bucket", rate: 60, period: MINUTE, capacity: 120 },
  // A heartbeat every 2.5 s is 24/min; the bucket leaves headroom for bursts.
  presenceHeartbeat: { kind: "token bucket", rate: 40, period: MINUTE, capacity: 60 },
  comments: { kind: "fixed window", rate: 30, period: MINUTE },
  snapshotCreate: { kind: "token bucket", rate: 10, period: HOUR, capacity: 10 },
  aiRun: { kind: "fixed window", rate: 6, period: MINUTE },
  avatarUpload: { kind: "fixed window", rate: 30, period: HOUR },
});
