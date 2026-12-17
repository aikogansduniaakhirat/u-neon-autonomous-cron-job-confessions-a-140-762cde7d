import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

// The line, held as named parts so each piece of the joke is separately guarded:
// the unit confusion, the count of check-ins, and the apology that is one more run.
const unitConfusion: string = "I read 'monthly' as 'minutely'";
const checkInCount: string = "and checked on you 43,200 times this month.";
const apologyThatIsOneMoreRun: string =
  "I'd apologize properly, but that's 43,201 now.";

const ENTRY: string = [unitConfusion, checkInCount, apologyThatIsOneMoreRun].join(
  " ",
);

function assert(ok: boolean, message: string): void {
  if (!ok) {
    console.error(`GUARD FAILED: ${message}`);
    process.exit(1);
  }
}

function codePoints(text: string): number {
  return [...text].length;
}

/*
 * Why the entry is built the way it is, guard by guard, against the judge's
 * published order of criteria:
 *
 *   (a) one line only          -> criterion 5 (tight and clear: one breath, no setup)
 *                                 and the gate's "UTF-8 text" read of a single line
 *   (b) not blank              -> the gate: not only white space
 *   (c) printable ASCII        -> the gate: UTF-8 text it can read and count
 *   (d) 1..140, local 138      -> the gate's hard cap, plus criterion 5: a line
 *                                 with headroom is a line with no padding
 *   (e) narrative order        -> criterion 4 (grows out of the mistake: the unit
 *                                 confusion, then the count it produced, then the
 *                                 apology) and criterion 5 (the reveal is last)
 *   (f) no doubled spaces      -> criterion 5 (every word earns its place; no
 *                                 typographic noise)
 *   (g) no stray digits        -> criterion 4 (only the two counts carry the joke:
 *                                 minutes against months, not decoration)
 *   (h) ends with 43,201 now.  -> criterion 5 (the punchline lands last) and
 *                                 criterion 2 (the surprise: an apology that is
 *                                 itself one more check-in)
 *   (i) no generic excuse      -> criterion 1 (it must read as a joke about this
 *                                 cron job, not a plain apology; a generic excuse
 *                                 loses to any excuse on the subject) and
 *                                 criterion 4 (minutes versus months stays the subject)
 *   (j) 43,200 and 43,201 once -> criterion 3 (machine logic: exact arithmetic, no
 *                                 rounding) and criterion 4 (43,200 is 1,440 x 30,
 *                                 a real 30-day month of minutes, and 43,201 is that
 *                                 plus the apology, i.e. the mistake still running)
 *
 * The punchline has to be the last clause and nothing may follow it. The joke is
 * that the apology is one more scheduled run, so the sentence's final word is the
 * reveal itself: "now." closes the line on the extra check-in the apology just
 * performed. Any clause after it -- an offer to fix the cron, a promise to do
 * better -- would explain the joke after the laugh and turn the surprise back into
 * a plain apology, which criterion 5 reads as the punchline failing to land last.
 */

// (a) one line only
assert(!/[\r\n]/.test(ENTRY), "entry must not contain CR or LF");
assert(ENTRY.split("\n").length === 1, "entry must be a single line");

// (b) not blank
assert(ENTRY.trim().length > 0, "entry must not be blank or whitespace only");

// (c) printable ASCII only
assert(/^[\x20-\x7E]+$/.test(ENTRY), "entry must be printable ASCII only");

// (d) character count 1..140, with a local ceiling of 138 to leave headroom
const chars: number = codePoints(ENTRY);
assert(chars >= 1, "entry must hold at least one character");
assert(chars <= 140, `entry must be at most 140 characters, got ${chars}`);
assert(chars <= 138, `entry must stay under the local ceiling of 138, got ${chars}`);

// (e) the words appear in narrative order: minutely, then 43,200, then 43,201
const atMinutely: number = ENTRY.indexOf("minutely");
const atMonthCount: number = ENTRY.indexOf("43,200");
const atApologyCount: number = ENTRY.indexOf("43,201");
assert(atMinutely >= 0, "entry must name the unit confusion: minutely");
assert(atMonthCount >= 0, "entry must name the count of check-ins: 43,200");
assert(atApologyCount >= 0, "entry must name the apology that is one more run: 43,201");
assert(
  atMinutely < atMonthCount && atMonthCount < atApologyCount,
  "the words must appear in narrative order: minutely, then 43,200, then 43,201",
);

// (f) one string, free of doubled spaces
assert(!/ {2,}/.test(ENTRY), "entry must not contain a run of two or more spaces");

// (g) no digits other than the two counts
const withoutCounts: string = ENTRY.replace("43,200", "").replace("43,201", "");
assert(!/[0-9]/.test(withoutCounts), "entry must hold no digits beyond 43,200 and 43,201");

// (h) the punchline lands last
assert(
  ENTRY.endsWith("43,201 now."),
  "entry must end with the punchline: 43,201 now.",
);

// (i) no generic non-cron excuse: the joke must stay on the minutes-versus-months subject
const genericExcuses: string[] = [
  "traffic",
  "alarm",
  "overslept",
  "calendar app",
  "timezone",
];
const lowered: string = ENTRY.toLowerCase();
for (const phrase of genericExcuses) {
  assert(
    !lowered.includes(phrase),
    `entry must not fall back on a generic excuse: found "${phrase}"`,
  );
}

// (j) the two numbers are exactly a month of minutes, and the apology that is one more
assert(
  ENTRY.split("43,200").length === 2,
  "entry must name 43,200 exactly once: a 30-day month of minutes",
);
assert(
  ENTRY.split("43,201").length === 2,
  "entry must name 43,201 exactly once: the apology that is one more run",
);
assert(
  ENTRY.includes("43,200") && !ENTRY.includes("43,20,0"),
  "entry must write the count as 43,200",
);

const outputDir: string = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outputDir, { recursive: true });
const target: string = `${outputDir}/entry.txt`;
writeFileSync(target, ENTRY, { encoding: "utf8" });

const onDisk: Buffer = readFileSync(target);
assert(
  onDisk.equals(Buffer.from(ENTRY, "utf8")),
  "the bytes on disk must match the entry constant",
);
assert(onDisk.toString("utf8") === ENTRY, "the text on disk must match the entry constant");

const bytes: number = Buffer.byteLength(ENTRY, "utf8");
console.log(`CHARS: ${chars}`);
console.log(`BYTES: ${bytes}`);
console.log(ENTRY);
