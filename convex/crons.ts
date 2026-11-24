import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

crons.daily(
  "purge tombstones",
  { hourUTC: 3, minuteUTC: 0 },
  internal.maintenance.purgeTombstones,
  {},
);

crons.interval(
  "purge presence",
  { minutes: 5 },
  internal.maintenance.purgePresence,
  {},
);

crons.daily(
  "purge error logs",
  { hourUTC: 3, minuteUTC: 10 },
  internal.maintenance.purgeErrorLogs,
  {},
);

crons.daily(
  "monthly credit floor",
  { hourUTC: 3, minuteUTC: 20 },
  internal.maintenance.grantAllMonthly,
  {},
);

export default crons;
