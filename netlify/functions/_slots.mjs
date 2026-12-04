const BASE_REPORT_SLOTS = [
  { label: "PIP 10:30AM", name: "PIP", time: "10:30AM", aliases: ["PIP 10:30", "PIP 1030", "PIP 10 30"] },
  { label: "PIP 11:00AM", name: "PIP", time: "11:00AM", aliases: ["PIP 11", "PIP 11:00", "PIP 1100", "PIP 11 00"] },
  { label: "PIP 1:15", name: "PIP", time: "1:15", aliases: ["PIP 1:15", "PIP 115", "PIP 1 15"] },
  { label: "SHARK 11", name: "SHARK", time: "11", aliases: ["SHARK 11", "SHARK 11:00", "SHARK 1100", "SHARK 11 00"] },
  { label: "SHARK 12", name: "SHARK", time: "12", aliases: ["SHARK 12", "SHARK 12:00", "SHARK 1200", "SHARK 12 00"] },
  { label: "SHARK 2:15", name: "SHARK", time: "2:15", aliases: ["SHARK 2:15", "SHARK 215", "SHARK 2 15"] },
  { label: "SHARK 4:00", name: "SHARK", time: "4:00", aliases: ["SHARK 4", "SHARK 4:00", "SHARK 400", "SHARK 4 00"] },
  { label: "SHARK 5:00", name: "SHARK", time: "5:00", aliases: ["SHARK 5", "SHARK 5:00", "SHARK 500", "SHARK 5 00"] },
  { label: "SEALION 1:15", name: "SEALION", time: "1:15", aliases: ["SEALION 1:15", "SEA LION 1:15", "SEALION 115", "SEA LION 115", "SEALION 1 15", "SEA LION 1 15", "SL 1:15", "SL 115"] },
  { label: "AAT 1:30", name: "AAT", time: "1:30", aliases: ["AAT 1:30", "AAT 130", "AAT 1 30"] },
  { label: "BELUGA 2:00", name: "BELUGA", time: "2:00", aliases: ["BELUGA 2", "BELUGA 2:00", "BELUGA 200", "BELUGA 2 00"] },
  { label: "PENGUIN 2:45", name: "PENGUIN", time: "2:45", aliases: ["PENGUIN 2:45", "PENGUIN 245", "PENGUIN 2 45"] },
  { label: "PENGUIN 3:45", name: "PENGUIN", time: "3:45", aliases: ["PENGUIN 3:45", "PENGUIN 345", "PENGUIN 3 45"] },
  { label: "ALDABRA 11:15", name: "ALDABRA", time: "11:15", aliases: ["ALDABRA 11:15", "ALDABRA 1115", "ALDABRA 11 15"] },
  { label: "ALDABRA 2:00", name: "ALDABRA", time: "2:00", aliases: ["ALDABRA 2", "ALDABRA 2:00", "ALDABRA 200", "ALDABRA 2 00"] },
  { label: "ALDABRA 3:30", name: "ALDABRA", time: "3:30", aliases: ["ALDABRA 3:30", "ALDABRA 330", "ALDABRA 3 30"] },
  { label: "KILLER WHALE 2:45", name: "KILLER WHALE", time: "2:45", aliases: ["KILLER WHALE 2:45", "KILLERWHALE 2:45", "KILLER WHALE 245", "KILLERWHALE 245", "KILLER WHALE 2 45", "KILLERWHALE 2 45", "KW 2:45", "KW 245", "KW 2 45"] },
  { label: "KILLER WHALE 4:45", name: "KILLER WHALE", time: "4:45", aliases: ["KILLER WHALE 4:45", "KILLERWHALE 4:45", "KILLER WHALE 445", "KILLERWHALE 445", "KILLER WHALE 4 45", "KILLERWHALE 4 45", "KW 4:45", "KW 445", "KW 4 45"] },
  { label: "Fam", name: "Fam", time: "", aliases: ["FAM", "FAMILY", "FAMILY ADVENTURE", "FAMILY ADVENTURE TOUR"] },
  { label: "UAE", name: "UAE", time: "", aliases: ["UAE", "ULTIMATE ANIMAL EXPERIENCE"] },
  { label: "VIP (tour 1)", name: "VIP", time: "", aliases: ["VIP 1", "VIP TOUR 1", "VIP FIRST"] },
  { label: "VIP (tour 2)", name: "VIP", time: "", aliases: ["VIP 2", "VIP TOUR 2", "VIP SECOND"] },
  { label: "DP ORIENTATION", name: "DP ORIENTATION", time: "", aliases: ["DP ORIENTATION", "DP", "DPO"] },
];

export const REPORT_SLOTS = BASE_REPORT_SLOTS;

export const DEFAULT_TOURS = [
  ...BASE_REPORT_SLOTS.map((slot, legacyIndex) => ({
    id: `legacy-${legacyIndex}`,
    ...slot,
    legacyIndex,
    active: true,
    reportable: true,
  })),
  {
    id: "legacy-23",
    label: "AAT NON OP",
    name: "AAT NON OP",
    time: "",
    aliases: ["ANIMAL ADVENTURE", "ANIMAL ADVENTURE TOUR", "AAT NONOP", "AAT NON-OP"],
    legacyIndex: 23,
    active: true,
    reportable: true,
  },
  {
    id: "legacy-24",
    label: "ALL SWIM NON OP",
    name: "ALL SWIM NON OP",
    time: "",
    aliases: ["ALL SWIM", "ALL-SWIM", "ALLSWIM", "ALL SWIM INTERACTION", "ALL SWIM INTERACTION PROGRAM", "ALL SWIM NONOP", "ALL SWIM NON-OP"],
    legacyIndex: 24,
    active: true,
    reportable: true,
  },
  {
    id: "legacy-25",
    label: "UAE NON OP",
    name: "UAE NON OP",
    time: "",
    aliases: ["UAE NONOP", "UAE NON-OP", "ULTIMATE ANIMAL EXPERIENCE NON OP", "ULTIMATE ANIMAL EXPERIENCE NONOP"],
    legacyIndex: 25,
    active: true,
    reportable: true,
  },
];

export const VALID_STATUSES = new Set(["APON", "NS", "DNS", "ISSUE"]);

/** Fix common phone-keyboard time typos before matching. */
export function cleanInput(value) {
  return String(value || "")
    .replace(/\r/g, "")
    .replace(/(\d)\s*[LIl|]\s*(\d{2})(?=\b)/g, "$1:$2")
    .replace(/[’]/g, "'")
    .replace(/[–—]/g, "-")
    .trim();
}

export function normalizeTour(value) {
  return cleanInput(value)
    .toUpperCase()
    .replace(/[']/g, "")
    .replace(/\bA\.?M\.?\b/g, "")
    .replace(/\bP\.?M\.?\b/g, "")
    .replace(/SEA\s+LION/g, "SEALION")
    .replace(/KILLER\s+WHALE/g, "KILLERWHALE")
    .replace(/[^A-Z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function aliasRegex(alias) {
  // "sea lion" and "sealion", "killer whale" and "killerwhale" are the same tour.
  let pattern = escapeRegex(alias.trim())
    .replace(/SEA\s*LION/gi, "SEA\u0001LION")
    .replace(/KILLER\s*WHALE/gi, "KILLER\u0001WHALE")
    .replace(/\s+/g, "\\s+")
    .replace(/\u0001/g, "\\s*")
    .replace(/:/g, "\\s*:\\s*");

  return new RegExp(`^${pattern}\\s*(?:A\\.?M\\.?|P\\.?M\\.?)?(?=\\s|$|[-—,;])`, "i");
}

// Every way of writing a tour's time: "2:00" also reads as "2", "200" and
// "2 00"; "11" also reads as "11:00" and "1100".
function timeVariants(time) {
  const value = String(time || "").trim();
  if (!value) return [];
  const out = new Set([value]);
  const clock = value.match(/^(\d{1,2}):(\d{2})(?!\d)/);
  const hour = value.match(/^(\d{1,2})(?!\d|:)/);
  if (clock) {
    out.add(`${clock[1]}:${clock[2]}`);
    out.add(`${clock[1]}${clock[2]}`);
    out.add(`${clock[1]} ${clock[2]}`);
    if (clock[2] === "00") out.add(clock[1]);
  } else if (hour) {
    out.add(hour[1]);
    out.add(`${hour[1]}:00`);
    out.add(`${hour[1]}00`);
  }
  return [...out];
}

/** Extra names for a tour, set on its catalog card ("SL", "KW", "BELUGAS"). */
export function nicknamesFor(slot) {
  return (Array.isArray(slot?.nicknames) ? slot.nicknames : [])
    .map((value) => String(value || "").trim())
    .filter(Boolean);
}

/**
 * One spelling for a time, so "245", "2 45", "2:45 pm" and "2:45" are the same
 * report and "11", "11:00" and "1100" are the same report. Empty when no time.
 */
export function timeKey(value) {
  const match = String(value || "").match(/(\d{1,2})(?:\s*[:.]?\s*(\d{2}))?(?!\d)/);
  if (!match) return "";
  return `${Number(match[1])}:${match[2] || "00"}`;
}

/** "Any time" tours (a box on the tour card) file by name whatever time is typed. */
export function isAnyTime(slot) {
  return Boolean(slot?.anyTime) && Boolean(String(slot?.time || "").trim());
}

function aliasesFor(slot) {
  const aliases = new Set([slot.label, slot.name, ...(Array.isArray(slot.aliases) ? slot.aliases : [])]);
  const names = [slot.name, ...nicknamesFor(slot)].filter(Boolean);
  const times = timeVariants(slot.time);
  for (const name of names) {
    if (times.length) times.forEach((time) => aliases.add(`${name} ${time}`));
    // Every tour also answers to its bare name, so matchTourAtStart can read the
    // time after it: a listed time, or a reply saying which times are listed.
    aliases.add(name);
  }
  for (const alias of [...aliases]) {
    aliases.add(String(alias).replace(/\s*(?:A\.?M\.?|P\.?M\.?)\b/gi, "").trim());
    // The name part of a built-in spelling ("SL 1:15" -> "SL", "KW 245" -> "KW")
    // works with any time too.
    const stem = String(alias).replace(/\s+\d[\d\s:.]*(?:A\.?M\.?|P\.?M\.?)?$/i, "").trim();
    if (stem && stem !== alias && !/\d/.test(stem)) aliases.add(stem);
  }
  return [...aliases].filter(Boolean);
}

function runtimeSlots(slots) {
  return (Array.isArray(slots) ? slots : DEFAULT_TOURS)
    .filter((slot) => slot && slot.active !== false && slot.reportable !== false)
    .map((slot, index) => ({
      ...slot,
      id: String(slot.id || `runtime-${index}`),
      label: String(slot.label || `${slot.name || "Tour"}${slot.time ? ` ${slot.time}` : ""}`).trim(),
    }));
}

function buildAliasRecords(slots) {
  const records = [];
  runtimeSlots(slots).forEach((slot) => {
    aliasesFor(slot).forEach((alias) => {
      records.push({ alias, slot, regex: aliasRegex(alias) });
    });
  });
  records.sort((a, b) => b.alias.length - a.alias.length);
  return records;
}

function stripCommand(raw) {
  return raw.replace(/^!(?:report|r)\b\s*/i, "").trim();
}

function helpRequest(raw) {
  return /^(?:!?(?:help|commands?)|!(?:report|r)\s+(?:help|commands?))\s*[?.!]*$/i.test(raw.trim());
}

export function tourFormRequest(raw) {
  return /^(?:tour\s*form|tour\s+report\s+form|report\s+form|private\s+tour\s+form)\s*[?.!]*$/i.test(cleanInput(raw));
}

// A time typed after a tour's name: "5", "5:00", "500", "5 pm", "5p", "at 5".
const HOUR = String.raw`(?:1[0-2]|0?[1-9])`;
const looseTime = (bareHourGuard = "") => new RegExp(
  String.raw`^(?:@\s*|at\s+)?(?:${HOUR}\s*[:.]?\s*[0-5]\d(?!\d)|${HOUR}(?!\d)${bareHourGuard})(?:\s*[AP]\.?M\.?|[AP](?=\s|$))?(?=\s|$|[-—,;!.])`,
  "i",
);
const LOOSE_TIME = looseTime();
// On a tour with no set time (Fam, UAE...), a bare number followed by a count
// ("fam 2 guests no show", "uae 10 min late") is part of the note, not a time.
const COUNT_AFTER = String.raw`\s*(?:guests?|people|ppl|pax|persons?|kids?|adults?|children|members?|party|parties|groups?|families|of|min(?:ute)?s?|hrs?|hours?|more|x)\b`;
const LOOSE_TIME_UNTIMED = looseTime(`(?!${COUNT_AFTER})`);
// With no time typed, a tour that normally has times only files when a status
// or nothing follows its name, so "beluga keepers said..." stays chat.
const STATUS_START = /^(?:$|(?:APON|AOPN|A[-.\s]PON|NS|DNS|ISSUES?|NO[-\s]*SHOW|DID\s+NOT|DIDN['’]?T|NEVER\s+SHOWED|NOT\s+SOLD|UNSOLD|SOMETHING\s+HAPPENED|PROBLEM|ALL\s+(?:NORMAL|GOOD)|NORMAL|GOOD|FINE|OK(?:AY)?|NO\s+ISSUES?|OPERATIONAL\s+NORMAL|WENT\s+WELL)\b)/i;

const sameName = (a, b) => normalizeTour(a?.name || "") === normalizeTour(b?.name || "");
const trimLead = (value) => String(value || "").replace(/^\s*[:;,—-]\s*/, "").trim();

/** The listed times for a tour, as written on its catalog rows. */
function listedTimes(slot, slots) {
  return runtimeSlots(slots)
    .filter((row) => sameName(row, slot) && String(row.time || "").trim())
    .map((row) => String(row.time).trim());
}

/**
 * The tour at the start of a message, plus the time typed after it.
 * A tour with listed times must use one of them: no time, or a time that isn't
 * listed, comes back as needTime / unlisted so the bot can say which times are
 * listed. A tour with no listed times files on its name alone (a typed time is
 * read and set aside, not saved as a note). "Any time" tours keep filing under
 * the tour whatever time is typed.
 */
function matchTourAtStart(body, slots) {
  const cleaned = cleanInput(body);
  for (const record of buildAliasRecords(slots)) {
    const match = cleaned.match(record.regex);
    if (!match) continue;
    let remainder = trimLead(cleaned.slice(match[0].length));
    const slotTime = String(record.slot.time || "").trim();
    const found = { slot: record.slot, alias: record.alias };

    if (slotTime && /\d/.test(record.alias)) {
      // "shark 11 30" is 11:30, not SHARK 11 with a note of "30".
      if (/^\d/.test(remainder)) continue;
      return { ...found, remainder, time: timeKey(slotTime) };
    }

    const typed = remainder.match(slotTime ? LOOSE_TIME : LOOSE_TIME_UNTIMED);
    if (typed) remainder = trimLead(remainder.slice(typed[0].length));
    else if (slotTime && !STATUS_START.test(remainder)) continue; // "beluga keepers said..." is chat

    if (!slotTime) return { ...found, remainder, time: "" };
    if (isAnyTime(record.slot)) return { ...found, remainder, time: timeKey(slotTime) };
    if (!typed) return { ...found, remainder, time: "", needTime: true };
    const time = timeKey(typed[0]);
    const row = runtimeSlots(slots).find((r) => sameName(r, record.slot) && timeKey(r.time) === time);
    if (row) return { ...found, slot: row, remainder, time };
    return { ...found, remainder, time, unlisted: true };
  }
  return null;
}



/**
 * How a report reads: the catalog label when the time is the catalog's own
 * ("PIP 10:30AM"), else the tour name plus the time typed ("PENGUIN 4:15"),
 * or the name alone when no time was given.
 */
export function reportLabel(tour, time) {
  const base = tourLabel(tour);
  const own = String(tour?.time || "").trim();
  const key = timeKey(time);
  if (!own) return key ? `${base} ${key}` : base;
  if (key && key === timeKey(own)) return base;
  const name = String(tour?.name || base).trim();
  return key ? `${name} ${key}` : name;
}

/** What a guide types to name this tour: "penguin 2:45", "fam", "uae non op". */
export function commandFor(tour, time) {
  const name = String(tour?.name || tourLabel(tour)).trim().toLowerCase();
  const key = timeKey(time);
  return key ? `${name} ${key}` : name;
}

/** The time a submission is for. Older reports carry none and use their row's. */
export function submissionTime(submission, tour) {
  return typeof submission?.time === "string" ? submission.time : String(tour?.time || "");
}

export function submissionLabel(submission, tours = DEFAULT_TOURS) {
  const tour = resolveTour(submission, tours);
  if (!tour) return String(submission?.slotId || "Unknown tour");
  return typeof submission?.time === "string" ? reportLabel(tour, submission.time) : tourLabel(tour);
}

/** One report per tour name + time per day. */
export function reportKey(tour, time) {
  return `${normalizeTour(tour?.name || "")}|${timeKey(time)}`;
}

export function submissionKey(submission, tours = DEFAULT_TOURS) {
  const tour = resolveTour(submission, tours);
  if (!tour) return `id:${submission?.slotId || ""}|${timeKey(submission?.time)}`;
  return reportKey(tour, submissionTime(submission, tour));
}

// --- VIP leader ---------------------------------------------------------------
// VIP tours have no set time, so guides send "VIP Sarah" (or "VIP (Sarah Jones)")
// and the name is who led it. Any tour whose name is VIP works this way.

export function isVipTour(tour) {
  return normalizeTour(tour?.name || "") === "VIP";
}

// Words that start a status or a note, so they are never read as a name.
const NOT_A_NAME = /^(?:APON|AOPN|A[-.]?PON|NS|DNS|ISSUES?|NO|NOT|DID|DIDNT|NEVER|UNSOLD|ALL|EVERY|EVERYTHING|EVERYONE|OK|OKAY|GOOD|FINE|NORMAL|WENT|SOMETHING|PROBLEM|OPERATIONAL|THE|WAS|WERE|IT|TOUR|GUEST|GUESTS|AND|BUT|WITH|LED|BY|HELP)$/i;

function cleanLeader(value) {
  return String(value || "").replace(/[^\p{L}\p{N}'.\- ]/gu, "").replace(/\s+/g, " ").trim().slice(0, 60);
}

/**
 * Pull the leader's name off the front of a VIP report.
 *   "(Sarah Jones) apon"   -> Sarah Jones   (parentheses = any length name)
 *   "led by Sarah ns"      -> Sarah
 *   "Sarah apon"           -> Sarah         (one word without parentheses)
 *   "apon"                 -> no name
 */
export function extractLeader(remainder) {
  const text = String(remainder || "").trim();
  const paren = text.match(/^[([]\s*([^)\]]{1,60}?)\s*[)\]]\s*[:;,—-]?\s*/);
  if (paren) {
    const leader = cleanLeader(paren[1]);
    if (leader) return { leader, rest: text.slice(paren[0].length).trim() };
  }
  const word = text.match(/^(?:(?:led\s+by|with|guide)\s*:?\s+)?([\p{L}][\p{L}'.-]*)\s*[:;,—-]?\s*/iu);
  if (word && (/^(?:led|with|guide)\b/i.test(word[0]) || !NOT_A_NAME.test(word[1].replace(/['.-]/g, "")))) {
    const leader = cleanLeader(word[1]);
    if (leader) return { leader, rest: text.slice(word[0].length).trim() };
  }
  return { leader: "", rest: text };
}

/**
 * Which VIP slot a new report fills. A leader already on a VIP today keeps that
 * slot (a follow-up report); otherwise the first VIP slot nobody has reported;
 * once every slot is taken, the last one.
 */
export function pickVipSlot(vipSlots, submissions, leader) {
  const list = Array.isArray(vipSlots) ? vipSlots : [];
  if (!list.length) return null;
  const subs = Array.isArray(submissions) ? submissions : [];
  const onSlot = (slot) => subs.filter((s) => resolveTour(s, list)?.id === slot.id);
  const key = String(leader || "").trim().toLowerCase();
  if (key) {
    const same = list.find((slot) => onSlot(slot).some((s) => String(s.leader || "").trim().toLowerCase() === key));
    if (same) return same;
  }
  return list.find((slot) => onSlot(slot).length === 0) || list[list.length - 1];
}

// Trailing punctuation is part of the marker so that "apon." does not leave a
// stray period at the head of the note.
const APON_PATTERNS = [/^APON\b[.!?,;:]*/i, /^AOPN\b[.!?,;:]*/i, /^A[-.\s]PON\b[.!?,;:]*/i, /^ALL\s+(?:NORMAL|GOOD)\b/i, /^NORMAL\b/i, /^GOOD\b/i, /^FINE\b/i, /^WENT\s+WELL\b/i, /^NO\s+ISSUES?\b/i, /^OPERATIONAL\s+NORMAL\b/i, /^OK(?:AY)?\b/i];
const NS_PATTERNS = [/^NS\b/i, /^NO[-\s]*SHOW\b/i, /^DID\s+NOT\s+SHOW\b/i, /^DIDN['’]?T\s+SHOW\b/i, /^NEVER\s+SHOWED\b/i];
const DNS_PATTERNS = [/^DNS\b/i, /^DID\s+NOT\s+SELL\b/i, /^DIDN['’]?T\s+SELL\b/i, /^NOT\s+SOLD\b/i, /^UNSOLD\b/i];
const ISSUE_PATTERNS = [/^ISSUE\b/i, /^SOMETHING\s+HAPPENED\b/i, /^PROBLEM\b/i];

// "All apon", "was apon", "everything apon" and the usual typos are still just
// APON, so these markers are matched anywhere in the remainder as whole words.
const APON_MARKERS = [
  /\b(?:APON|AOPN)\b[.!?,;:]*/gi,
  /\bA[-.\s]PON\b[.!?,;:]*/gi,
  /\bALL\s+NORMAL\b/gi,
  /\bOPERATIONAL\s+NORMAL\b/gi,
  /\bNO\s+ISSUES?\b/gi,
];

// Only ever used to veto a loose APON match. NS, DNS and ISSUE stay anchored to
// the start of the remainder: "no show" in the middle of a sentence must never
// quietly reclassify a real issue report.
const STATUS_MARKERS = [
  /\bNS\b/i, /\bNO[-\s]*SHOW(?:ED|S|ING)?\b/i, /\bDID\s+NOT\s+SHOW\b/i, /\bDIDN['’]?T\s+SHOW\b/i, /\bNEVER\s+SHOWED\b/i,
  /\bDNS\b/i, /\bDID\s+NOT\s+SELL\b/i, /\bDIDN['’]?T\s+SELL\b/i, /\bNOT\s+SOLD\b/i, /\bUNSOLD\b/i,
  /\bISSUES?\b/i, /\bSOMETHING\s+HAPPENED\b/i, /\bPROBLEM\b/i,
];

const FILLER_WORD = /^(?:ALL|EVERY|EVERYTHING|EVERYONE|TOUR|IT|WE|THE|WAS|WERE|IS|ARE|AND|BUT|SO|STILL|TODAY|GOOD|FINE|NORMAL|OK|OKAY)$/i;

function noteFrom(value) {
  const text = String(value || "")
    .replace(/\s+/g, " ")
    .replace(/^[\s:;,.!?—-]+/, "")
    .replace(/[\s:;,—-]+$/, "")
    .trim();
  if (!text) return "";
  // "all apon" leaves "all" behind, which is filler rather than a note - and a
  // note is what makes the shift page and the archive flag a report.
  return text.split(" ").every((word) => FILLER_WORD.test(word)) ? "" : text;
}

function looseApon(remainder) {
  let residue = remainder;
  let matched = false;
  for (const marker of APON_MARKERS) {
    const next = residue.replace(marker, " ");
    if (next !== residue) {
      matched = true;
      residue = next;
    }
  }
  if (!matched) return null;
  if (STATUS_MARKERS.some((pattern) => pattern.test(residue))) return null;
  return { status: "APON", note: noteFrom(residue) };
}

// NS and DNS count anywhere in the message, like APON does. "Ramirez part of 2 NS"
// is a no show for Ramirez, not an issue. If the message also says it was an issue,
// the issue wording still decides, so a real problem is never quietly turned into a no show.
// Only the abbreviations move anywhere; phrases like "no show" still need to open the message.
const LOOSE_NS = /\bNS\b/i;
const LOOSE_DNS = /\bDNS\b/i;
const ISSUE_WORDS = /\b(?:ISSUES?|SOMETHING\s+HAPPENED|PROBLEM)\b/i;

function looseNsDns(remainder) {
  if (ISSUE_WORDS.test(remainder)) return null;
  const ns = LOOSE_NS.test(remainder);
  const dns = LOOSE_DNS.test(remainder);
  // Both NS and DNS in one message is unclear, so it is asked about, not guessed.
  if (ns && dns) return { status: "UNCLEAR", note: remainder };
  if (ns === dns) return null;
  const pattern = ns ? LOOSE_NS : LOOSE_DNS;
  return { status: ns ? "NS" : "DNS", note: noteFrom(remainder.replace(pattern, " ")) };
}

function matchStatus(remainder) {
  if (!remainder) return { status: "APON", note: "" };
  const loose = looseApon(remainder);
  if (loose) return loose;
  const looseNo = looseNsDns(remainder);
  if (looseNo) return looseNo;
  const groups = [["APON", APON_PATTERNS], ["NS", NS_PATTERNS], ["DNS", DNS_PATTERNS], ["ISSUE", ISSUE_PATTERNS]];
  for (const [status, patterns] of groups) {
    for (const pattern of patterns) {
      const match = remainder.match(pattern);
      if (match) {
        return { status, note: noteFrom(remainder.slice(match[0].length)) };
      }
    }
  }
  // A one- or two-word leftover ("cancelled", "Fam Nicole") is too little to call an
  // issue, so ask. Longer notes describe something that happened and stay as issues.
  if (remainder.trim().split(/\s+/).length <= 2 && !isJunkNote(remainder)) return { status: "UNCLEAR", note: remainder };
  return { status: "ISSUE", note: remainder };
}

function looksLikeReportAttempt(raw, slots) {
  if (/^!(?:report|r)\b/i.test(raw)) return true;
  const words = normalizeTour(stripCommand(raw)).split(" ");
  const knownStarts = new Set(runtimeSlots(slots).flatMap((slot) => aliasesFor(slot).map((alias) => normalizeTour(alias).split(" ")[0])).filter(Boolean));
  // Only a tour word followed by a time looks like a report gone wrong; a tour
  // word in ordinary chat ("penguin keepers said...") gets no warning.
  return knownStarts.has(words[0]) && words.slice(1, 3).some((word) => /^\d/.test(word));
}

// --- Questions ---------------------------------------------------------------
// A question about a tour is chat for people, not a report. Anything that starts
// with "question" / "q:" / "?" or ends with "?" is left alone, even when it
// names a tour and time.

const QUESTION_START = /^(?:\?|q\s*[:.\-]|q\s|qq\b|(?:quick\s+)?questions?\b|does\s+any(?:one|body)\b|is\s+any(?:one|body)\b|can\s+(?:someone|somebody|anyone|i|we)\b|who\s+(?:has|is|knows)\b)/i;

export function isQuestion(text) {
  const value = cleanInput(text);
  return QUESTION_START.test(value) || /\?\s*[)\]"'!]*\s*$/.test(value);
}

// Keyboard mash such as "asjkdfgasik..." is one huge word, or a long run with almost no vowels.
// Normal words are never this long and almost never this vowel-free.
export function isJunkNote(text) {
  return String(text || "").toLowerCase().split(/\s+/).some((word) => {
    const letters = word.replace(/[^a-z]/g, "");
    if (letters.length >= 20) return true;
    if (letters.length < 8) return false;
    return (letters.match(/[aeiouy]/g) || []).length / letters.length <= 0.2;
  });
}

export function parseReportCommand(text, slots = DEFAULT_TOURS) {
  const raw = cleanInput(text);
  if (!raw) return { kind: "ignore" };
  if (tourFormRequest(raw)) return { kind: "tour-form" };
  if (helpRequest(raw)) return { kind: "help" };
  if (isQuestion(raw)) return { kind: "ignore", question: true };

  // "fix penguin 245 apon" replaces the report already saved for that tour today.
  const correction = /^fix\b/i.test(raw);
  const body = stripCommand(correction ? raw.replace(/^fix\b\s*/i, "") : raw);
  const tourMatch = matchTourAtStart(body, slots);
  if (!tourMatch) {
    // A "fix" that names no tour we know still gets an answer, so a correction
    // is never silently dropped. "fix the radio" (no time, no status) is chat.
    if (correction && (/\d/.test(body) || STATUS_START.test(body.replace(/^\S+\s*/, "")))) {
      return { kind: "error", message: `I couldn't find that tour. To update a report, send: fix + tour name + time (if it has one) + the new status — e.g. “fix ${exampleCommand(slots)} ns”.` };
    }
    if (!looksLikeReportAttempt(raw, slots)) return { kind: "ignore" };
    return { kind: "error", message: `I couldn't match “${raw.slice(0, 60)}”. Start with the tour name, then the time — e.g. “${exampleCommand(slots)}”. Send “help” for more.` };
  }

  const vip = isVipTour(tourMatch.slot);
  const { time } = tourMatch;
  if (tourMatch.needTime || tourMatch.unlisted) {
    const listed = listedTimes(tourMatch.slot, slots);
    const name = String(tourMatch.slot.name || tourLabel(tourMatch.slot)).trim();
    const example = `${correction ? "fix " : ""}${commandFor(tourMatch.slot, listed[0])}`;
    const opening = tourMatch.unlisted
      ? `${name} ${time} isn't a listed time.`
      : `Which ${name} time?`;
    return {
      kind: "error",
      message: `${opening} Listed: ${listed.join(", ")}. Send it like “${example} ${correction ? "ns" : "apon"}”.${tourMatch.unlisted ? " If the time changed, a supervisor can add it in Manage tours." : ""}`,
    };
  }
  let { leader, rest } = vip ? extractLeader(tourMatch.remainder) : { leader: "", rest: tourMatch.remainder };
  if (vip) {
    // "vip sarah 12:30" — a time after the leader is set aside like one before it.
    const typed = rest.match(LOOSE_TIME_UNTIMED);
    if (typed) rest = trimLead(rest.slice(typed[0].length));
  }
  const slot = tourMatch.slot;
  const label = reportLabel(slot, time);
  const command = `${correction ? "fix " : ""}${commandFor(slot, time)}${vip && leader ? ` ${leader.toLowerCase()}` : ""}`;
  const parsedStatus = matchStatus(rest);
  if (parsedStatus.status === "UNCLEAR") {
    return { kind: "error", message: `I couldn't tell the status for ${label}. Send it again with APON, NS, DNS, or what happened — e.g. “${command} ns”.` };
  }
  if (!VALID_STATUSES.has(parsedStatus.status)) {
    return { kind: "error", message: "Use APON, NS, DNS, or describe what happened." };
  }
  if (isJunkNote(parsedStatus.note)) {
    return { kind: "error", message: "That note looks like random letters. Please retype it." };
  }
  if (parsedStatus.status === "ISSUE" && !parsedStatus.note) {
    return { kind: "error", message: `Add a short note after ISSUE so the shift lead knows what happened — e.g. “${command} issue guest got sick”.` };
  }

  return {
    kind: "report",
    slotId: slot.id,
    slot: Number.isInteger(slot.legacyIndex) ? slot.legacyIndex : null,
    status: parsedStatus.status,
    note: parsedStatus.note,
    label,
    time,
    tourName: String(slot.name || slot.label || ""),
    command: commandFor(slot, time),
    ...(correction ? { correction: true } : {}),
    ...(vip ? {
      vip: true,
      leader,
      // "VIP 1" / "VIP 2" pins a slot; a bare "VIP" is placed by pickVipSlot.
      autoSlot: normalizeTour(tourMatch.alias) === "VIP",
    } : {}),
  };
}

// --- Orientation summary ------------------------------------------------------
// Orientation is one report for the whole day. "Orientation" starts it and
// everything after it - times, tour names, other lines - is the summary, so a
// line like "penguin 2:45 great group" under it is never filed as its own tour.

export function isOrientationTour(tour) {
  return /\bORIENTATION\b/.test(normalizeTour(tour?.name || ""));
}

const ORIENTATION_START = /^(?:!(?:report|r)\s+)?(?:dp\s*-?\s*orientations?|orientations?|dpo)\b(?!['’])\s*[:;,—-]?\s*/i;

function cleanSummary(lines) {
  return lines
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .filter(Boolean)
    .join("\n")
    .slice(0, 4000);
}

export function parseOrientation(lines, slots = DEFAULT_TOURS) {
  const tour = runtimeSlots(slots).find(isOrientationTour);
  if (!tour) return null;
  const first = String(lines[0] || "").replace(ORIENTATION_START, "");
  let summary = cleanSummary([first, ...lines.slice(1)]);
  let status = "APON";
  // Only an explicit NS or DNS up front changes the status. Anything else is
  // the day's summary, not an issue.
  for (const [code, patterns] of [["NS", NS_PATTERNS], ["DNS", DNS_PATTERNS]]) {
    const hit = patterns.map((pattern) => summary.match(pattern)).find(Boolean);
    if (hit) {
      status = code;
      summary = summary.slice(hit[0].length).replace(/^[\s:;,.!?—-]+/, "");
      break;
    }
  }
  const apon = summary.match(/^(?:APON|AOPN|A[-.\s]PON)\b[.!?,;:]*\s*/i);
  if (apon) summary = summary.slice(apon[0].length);
  return {
    kind: "report",
    slotId: tour.id,
    slot: Number.isInteger(tour.legacyIndex) ? tour.legacyIndex : null,
    status,
    note: summary.trim(),
    label: tour.label,
    orientation: true,
  };
}

export function parseReportMessage(text, slots = DEFAULT_TOURS) {
  const raw = cleanInput(text);
  if (!raw) return { kind: "ignore" };
  if (tourFormRequest(raw)) return { kind: "tour-form" };
  if (helpRequest(raw)) return { kind: "help" };
  // A message that opens as a question is a question top to bottom.
  if (QUESTION_START.test(raw)) return { kind: "ignore", question: true };

  const allLines = raw.split(/\n+/).map((line) => line.trim()).filter(Boolean);
  // "orientation still at 10?" is a question, not the day's summary.
  if (allLines.length === 1 && isQuestion(allLines[0])) return { kind: "ignore", question: true };
  const orientationAt = allLines.findIndex((line) => ORIENTATION_START.test(line));
  const orientation = orientationAt >= 0 ? parseOrientation(allLines.slice(orientationAt), slots) : null;
  const lines = orientation ? allLines.slice(0, orientationAt) : allLines;

  if (orientation) {
    if (isJunkNote(orientation.note)) {
      return { kind: "error", message: "The day summary looks like random letters. Please retype it." };
    }
    if (lines.length === 0) return orientation;
    const before = parseReportMessage(lines.join("\n"), slots);
    if (before.kind === "report") return { kind: "batch", reports: [before, orientation], errors: [] };
    if (before.kind === "batch") return { kind: "batch", reports: [...before.reports, orientation], errors: before.errors };
    if (before.kind === "error") return { kind: "batch", reports: [orientation], errors: [{ line: lines[0], message: before.message }] };
    return orientation;
  }

  if (lines.length === 1) return parseReportCommand(lines[0], slots);

  const reports = [];
  const errors = [];
  for (const line of lines) {
    const parsed = parseReportCommand(line, slots);
    if (parsed.kind === "report") reports.push(parsed);
    else if (parsed.kind === "error") errors.push({ line, message: parsed.message });
  }

  if (reports.length === 0) {
    if (errors.length > 0) return { kind: "error", message: errors[0].message };
    return { kind: "ignore" };
  }
  return { kind: "batch", reports, errors };
}

/** A real tour + time from the catalog for example messages ("penguin 2:45"). */
function exampleCommand(slots, skip = 0) {
  const timed = runtimeSlots(slots).filter((slot) => String(slot.time || "").trim() && !isVipTour(slot) && !isOrientationTour(slot));
  const seen = new Set();
  const distinct = timed.filter((slot) => {
    const key = normalizeTour(slot.name);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const slot = distinct[skip] || distinct[0];
  return slot ? commandFor(slot, slot.time) : "penguin 2:45";
}

export function commandHelp(slots = DEFAULT_TOURS) {
  const untimed = runtimeSlots(slots).find((slot) => !String(slot.time || "").trim() && !isVipTour(slot) && !isOrientationTour(slot));
  const first = exampleCommand(slots);
  return [
    "Send the tour and its time:",
    "",
    first,
    `${exampleCommand(slots, 1)} ns`,
    ...(untimed ? [`${commandFor(untimed, "")}   (tours with no listed time: just the name)`] : []),
    "",
    "Nothing after it = APON. Add NS or DNS, or describe what happened.",
    "Use the times on the tour list. A time that isn't listed gets a reply with the listed times.",
    "Need to change a report? Send fix + tour + time + the new status:",
    `fix ${first} ns`,
    ...(runtimeSlots(slots).some(isOrientationTour) ? ["Orientation: start with “orientation”, then write the day — times and all."] : []),
    ...(runtimeSlots(slots).some(isVipTour) ? ["VIP: add who led it — vip sarah, or vip (sarah jones)."] : []),
    "You can send several reports, one per line.",
    "Questions are never filed — start with “question” or end with “?”.",
    "Sensitive info? Type “tour form” for the private report form.",
  ].join("\n");
}

// --- shared report-view helpers ---------------------------------------------
// Pure helpers used by the functions and mirrored by shift.html, which cannot
// import from this directory.

export function tourLabel(tour) {
  return String(tour?.label || `${tour?.name || "Tour"}${tour?.time ? ` ${tour.time}` : ""}`).trim();
}

/**
 * A supervisor correction used to be a bare string per slot. It is now
 * { text, who, at } so the shift page and the archive can show who changed the
 * official line and when. A stored string still reads, as an unattributed edit.
 */
export function normalizeOverride(value) {
  if (value === null || value === undefined) return null;
  const source = typeof value === "object" ? value : { text: value };
  const text = String(source.text ?? "").trim().slice(0, 1200);
  if (!text) return null;
  const who = String(source.who ?? "").trim().slice(0, 120);
  const at = String(source.at ?? "").trim().slice(0, 40);
  return { text, who: who || null, at: at || null };
}

export function normalizeOverrides(raw) {
  const out = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [key, value] of Object.entries(raw)) {
    const entry = normalizeOverride(value);
    if (entry) out[key] = entry;
  }
  return out;
}

/** Mirrors shift.html's tourFor(): by slot id first, then the legacy index. */
export function resolveTour(submission, tours = DEFAULT_TOURS) {
  const list = Array.isArray(tours) ? tours : [];
  const byId = submission?.slotId ? list.find((tour) => tour.id === submission.slotId) : null;
  if (byId) return byId;
  // Number(null) is 0, so a submission with no slot index would otherwise land
  // on the tour at legacy index 0.
  const slot = submission?.slot;
  if (slot === null || slot === undefined || slot === "") return null;
  const index = Number(slot);
  if (!Number.isInteger(index)) return null;
  return list.find((tour) => Number(tour.legacyIndex) === index) || null;
}

/**
 * A report for a time the catalog row doesn't carry ("PENGUIN 4:15" filed on the
 * PENGUIN 2:45 row, which v14 briefly allowed) is its own group: "<row id>@4:15".
 * Mirrored in shift.html.
 */
export function groupKeyFor(submission, tour) {
  const own = timeKey(tour?.time);
  const key = typeof submission?.time === "string" ? timeKey(submission.time) : own;
  return key === own ? String(tour.id) : `${tour.id}@${key || "none"}`;
}

/**
 * One group per tour, in submission order. A guide's report and a later
 * supervisor entry belong to the same tour, not to two unrelated reports.
 */
export function groupSubmissions(submissions, tours = DEFAULT_TOURS) {
  const groups = [];
  const byKey = new Map();
  for (const submission of Array.isArray(submissions) ? submissions : []) {
    const tour = resolveTour(submission, tours);
    const slot = submission?.slot;
    const key = tour
      ? groupKeyFor(submission, tour)
      : (submission?.slotId ? String(submission.slotId) : (slot !== null && slot !== undefined && slot !== "" ? String(slot) : "unknown"));
    let group = byKey.get(key);
    if (!group) {
      group = { key, tour: tour || null, label: tour ? submissionLabel(submission, tours) : String(submission?.slotId || "Unknown tour"), entries: [] };
      byKey.set(key, group);
      groups.push(group);
    }
    group.entries.push(submission);
  }
  return groups;
}
