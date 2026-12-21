import assert from "node:assert/strict";
import test from "node:test";

import { DEFAULT_TOURS, commandFor, commandHelp, extractLeader, groupSubmissions, isJunkNote, isVipTour, normalizeOverride, normalizeOverrides, normalizeTour, parseReportMessage, pickVipSlot, reportKey, submissionKey, submissionLabel, timeKey, tourFormRequest } from "../netlify/functions/_slots.mjs";

const tourFormCommands = [
  "tour form",
  "tourform",
  "tour report form",
  "report form",
  "private tour form",
  "tour form!",
  "Tour Form",
];

for (const command of tourFormCommands) {
  test(`recognizes ${JSON.stringify(command)} as a form request, not a submission`, () => {
    assert.equal(tourFormRequest(command), true);
    assert.deepEqual(parseReportMessage(command), { kind: "tour-form" });
  });
}

test("a time added to an existing tour is recognised in any typed form", () => {
  const catalog = [
    { id: "penguin-415", name: "PENGUIN", time: "4:15", label: "PENGUIN 4:15", aliases: [], active: true, reportable: true },
    { id: "penguin-245", name: "PENGUIN", time: "2:45", label: "PENGUIN 2:45", aliases: [], active: true, reportable: true },
  ];
  for (const text of ["penguin 4:15", "penguin 415", "penguin 4 15", "penguin 415 apon"]) {
    const parsed = parseReportMessage(text, catalog);
    assert.equal(parsed.kind, "report", text);
    assert.equal(parsed.slotId, "penguin-415", text);
  }
  assert.equal(parseReportMessage("penguin 245", catalog).slotId, "penguin-245");
});

test("keeps penguin 245 in the normal report flow", () => {
  const parsed = parseReportMessage("penguin 245");

  assert.equal(parsed.kind, "report");
  assert.equal(parsed.status, "APON");
  assert.match(parsed.label, /penguin/i);
});

// APON is matched anywhere in the remainder, so "all apon" and the usual
// misspellings stop falling through to ISSUE.
const aponPhrasings = [
  "penguin 245 apon",
  "penguin 245 all apon",
  "penguin 245 was apon",
  "penguin 245 everything apon",
  "penguin 245 all normal",
  "penguin 245 everything operational normal",
  "penguin 245 no issues",
  "penguin 245 the tour was all normal",
  "penguin 245 aopn",
  "penguin 245 a-pon",
  "penguin 245 apon.",
  "penguin 245 all aopn!",
];

for (const message of aponPhrasings) {
  test(`reads ${JSON.stringify(message)} as APON with no note`, () => {
    const parsed = parseReportMessage(message);

    assert.equal(parsed.kind, "report");
    assert.equal(parsed.status, "APON");
    assert.equal(parsed.note, "");
  });
}

test("keeps the note on an APON report that carries one", () => {
  const parsed = parseReportMessage("penguin 245 apon. guest was late to the gate");

  assert.equal(parsed.status, "APON");
  assert.equal(parsed.note, "guest was late to the gate");
});

// No-show or did-not-sell wording never hides a real problem in the same message.
const notLoosened = [
  ["penguin 245 guest fell and the second party was a no show", "ISSUE"],
  ["penguin 245 the boat had issues and seats were unsold", "ISSUE"],
  ["penguin 245 guest asked why we did not sell the late tour", "ISSUE"],
];

for (const [message, status] of notLoosened) {
  test(`does not reclassify ${JSON.stringify(message)}`, () => {
    const parsed = parseReportMessage(message);

    assert.equal(parsed.kind, "report");
    assert.equal(parsed.status, status);
    assert.match(parsed.note, /guest|boat/);
  });
}

test("an APON marker does not outrank a no show in the same sentence", () => {
  const parsed = parseReportMessage("penguin 245 all apon but the second guest was a no show");

  assert.equal(parsed.status, "NS");
  assert.equal(parsed.note, "all apon but the second guest was a no show");
});

test("still recognizes NS, DNS and ISSUE at the start of the remainder", () => {
  assert.equal(parseReportMessage("penguin 245 ns").status, "NS");
  assert.equal(parseReportMessage("penguin 245 no show").status, "NS");
  assert.equal(parseReportMessage("penguin 245 dns").status, "DNS");
  assert.equal(parseReportMessage("penguin 245 unsold").status, "DNS");
  assert.equal(parseReportMessage("penguin 245 issue ramp jammed").status, "ISSUE");
});

// Supervisor corrections used to be a bare string per slot.
test("reads a correction stored as a plain string", () => {
  assert.deepEqual(normalizeOverride("NS confirmed"), { text: "NS confirmed", who: null, at: null });
});

test("reads a correction stored with attribution", () => {
  assert.deepEqual(
    normalizeOverride({ text: "NS confirmed", who: "Dana", at: "2026-09-09T21:20:00.000Z" }),
    { text: "NS confirmed", who: "Dana", at: "2026-09-09T21:20:00.000Z" }
  );
});

test("drops empty corrections and keeps mixed shapes side by side", () => {
  assert.deepEqual(
    normalizeOverrides({
      "legacy-3": "NS confirmed",
      "legacy-12": { text: "ISSUE — ramp jammed", who: "Dana", at: "2026-09-09T21:20:00.000Z" },
      "legacy-1": "   ",
      "legacy-2": { text: "" },
      "legacy-4": null,
    }),
    {
      "legacy-3": { text: "NS confirmed", who: null, at: null },
      "legacy-12": { text: "ISSUE — ramp jammed", who: "Dana", at: "2026-09-09T21:20:00.000Z" },
    }
  );
});

test("normalizes a missing or unusable override map to nothing", () => {
  assert.deepEqual(normalizeOverrides(undefined), {});
  assert.equal(normalizeOverride(undefined), null);
});

// A guide report and a later supervisor entry are one tour, not two reports.
test("groups a guide report and a supervisor entry under one tour", () => {
  const submissions = [
    { id: "1", slotId: "legacy-12", slot: 12, status: "APON", note: "", who: "Arthur", source: "groupme", createdAt: "2026-09-09T19:50:00.000Z" },
    { id: "2", slotId: null, slot: 3, status: "NS", note: "", who: "Bo", source: "web", createdAt: "2026-09-09T20:10:00.000Z" },
    { id: "3", slotId: "legacy-12", slot: 12, status: "ISSUE", note: "ramp jammed", who: "Dana", source: "shift-manual", createdAt: "2026-09-09T21:05:00.000Z" },
  ];

  const groups = groupSubmissions(submissions);

  assert.equal(groups.length, 2);

  const penguin = groups[0];
  assert.equal(penguin.key, "legacy-12");
  assert.match(penguin.label, /penguin/i);
  assert.deepEqual(penguin.entries.map((entry) => entry.id), ["1", "3"]);
  assert.deepEqual(penguin.entries.map((entry) => entry.source), ["groupme", "shift-manual"]);

  // Resolved by legacy slot index, with no slot id of its own.
  const shark = groups[1];
  assert.match(shark.label, /shark/i);
  assert.deepEqual(shark.entries.map((entry) => entry.id), ["2"]);
});

test("keeps an unknown tour out of the resolved groups instead of merging it", () => {
  const groups = groupSubmissions([
    { id: "1", slotId: "custom-gone", slot: null, status: "APON", note: "", source: "groupme", createdAt: "2026-09-09T19:50:00.000Z" },
    { id: "2", slotId: "custom-gone", slot: null, status: "NS", note: "", source: "web", createdAt: "2026-09-09T20:50:00.000Z" },
  ]);

  assert.equal(groups.length, 1);
  assert.equal(groups[0].key, "custom-gone");
  assert.equal(groups[0].tour, null);
  assert.equal(groups[0].entries.length, 2);
});

// --- VIP leader -------------------------------------------------------------
// VIP tours have no time, so guides send "VIP <name>" and the name is who led it.

const vipCases = [
  ["vip sarah", "sarah", "APON", ""],
  ["VIP Sarah apon", "Sarah", "APON", ""],
  ["VIP (Sarah Jones)", "Sarah Jones", "APON", ""],
  ["VIP (Sarah Jones) ns", "Sarah Jones", "NS", ""],
  ["vip - marcus dns", "marcus", "DNS", ""],
  ["vip led by Marcus guest was 20 min late", "Marcus", "ISSUE", "guest was 20 min late"],
  ["VIP Dana: apon. guests loved the sloths", "Dana", "APON", "guests loved the sloths"],
  ["vip apon", "", "APON", ""],
  ["vip ns", "", "NS", ""],
];

for (const [message, leader, status, note] of vipCases) {
  test(`reads ${JSON.stringify(message)} as a VIP led by ${JSON.stringify(leader)}`, () => {
    const parsed = parseReportMessage(message);

    assert.equal(parsed.kind, "report");
    assert.equal(parsed.vip, true);
    assert.equal(parsed.autoSlot, true);
    assert.equal(parsed.leader, leader);
    assert.equal(parsed.status, status);
    assert.equal(parsed.note, note);
  });
}

test("VIP 2 still pins the second VIP slot and keeps the leader", () => {
  const parsed = parseReportMessage("vip 2 sarah apon");

  assert.equal(parsed.label, "VIP (tour 2)");
  assert.equal(parsed.autoSlot, false);
  assert.equal(parsed.leader, "sarah");
  assert.equal(parsed.status, "APON");
});

test("non-VIP tours never grow a leader", () => {
  const parsed = parseReportMessage("penguin 245 sarah was great");

  assert.equal(parsed.vip, undefined);
  assert.equal(parsed.leader, undefined);
  assert.equal(parsed.note, "sarah was great");
});

test("extractLeader leaves a status-only remainder alone", () => {
  assert.deepEqual(extractLeader("no show"), { leader: "", rest: "no show" });
  assert.deepEqual(extractLeader("(Ana) apon"), { leader: "Ana", rest: "apon" });
});

test("pickVipSlot fills open VIP slots in order and keeps a leader on their slot", () => {
  const vips = DEFAULT_TOURS.filter(isVipTour);
  assert.equal(vips.length, 2);
  const [first, second] = vips;

  assert.equal(pickVipSlot(vips, [], "Sarah").id, first.id);

  const sarahOnFirst = [{ slotId: first.id, slot: first.legacyIndex, leader: "Sarah" }];
  assert.equal(pickVipSlot(vips, sarahOnFirst, "Marcus").id, second.id);
  assert.equal(pickVipSlot(vips, sarahOnFirst, "sarah").id, first.id, "a follow-up from the same leader stays on their tour");

  const bothTaken = [...sarahOnFirst, { slotId: second.id, slot: second.legacyIndex, leader: "Marcus" }];
  assert.equal(pickVipSlot(vips, bothTaken, "Marcus").id, second.id);
  assert.equal(pickVipSlot(vips, bothTaken, "Dana").id, second.id);
});

test("help mentions how to report a VIP leader", () => {
  assert.match(commandHelp(), /vip sarah/i);
});

// --- Orientation summary ----------------------------------------------------
// "Orientation" once, then the whole day: times and tour names stay in the note.

test("a multi-line orientation summary is one report, not a batch of tours", () => {
  const parsed = parseReportMessage([
    "Orientation",
    "10:30 sea lion 1:15 meet & greet - 12 DPs",
    "penguin 2:45 great group",
    "1:15 shark ns",
  ].join("\n"));

  assert.equal(parsed.kind, "report");
  assert.equal(parsed.orientation, true);
  assert.equal(parsed.label, "DP ORIENTATION");
  assert.equal(parsed.status, "APON");
  assert.equal(parsed.note, "10:30 sea lion 1:15 meet & greet - 12 DPs\npenguin 2:45 great group\n1:15 shark ns");
});

for (const start of ["orientation", "Orientation:", "DP orientation", "dp orientation -", "DPO", "orientations"]) {
  test(`${JSON.stringify(start)} starts an orientation summary`, () => {
    const parsed = parseReportMessage(`${start} 9:00 welcome, 11:15 aldabra feed`);

    assert.equal(parsed.orientation, true);
    assert.equal(parsed.status, "APON");
    assert.equal(parsed.note, "9:00 welcome, 11:15 aldabra feed");
  });
}

test("a free-text orientation summary is APON, not an issue", () => {
  const parsed = parseReportMessage("orientation\ngroup was quiet, ran 10 min long at 2:00");
  assert.equal(parsed.status, "APON");
});

test("orientation can still be a no show or did not sell", () => {
  assert.equal(parseReportMessage("orientation ns").status, "NS");
  assert.equal(parseReportMessage("orientation dns").status, "DNS");
  assert.equal(parseReportMessage("orientation apon").note, "");
});

test("tours reported above an orientation line still file on their own", () => {
  const parsed = parseReportMessage("penguin 245 apon\norientation\n10:30 penguin meet\n2:00 beluga");

  assert.equal(parsed.kind, "batch");
  assert.equal(parsed.reports.length, 2);
  assert.match(parsed.reports[0].label, /penguin/i);
  assert.equal(parsed.reports[1].orientation, true);
  assert.equal(parsed.reports[1].note, "10:30 penguin meet\n2:00 beluga");
});

test("help explains orientation", () => {
  assert.match(commandHelp(), /orientation/i);
});

// --- Questions --------------------------------------------------------------
// Asking about a tour must never file a report.

const questions = [
  "penguin 2:45 is that still on?",
  "Question about penguin 2:45 ahsjhdsfajfksdjfbgksjdf",
  "question - sea lion 1:15 how many guests",
  "q: shark 11 who has it",
  "? killer whale 4:45 moved",
  "vip sarah did they want lunch?",
  "orientation still at 10?",
  "does anyone know if beluga 2 is running",
  "shark 12 anyone covering?? ",
];

for (const message of questions) {
  test(`does not file ${JSON.stringify(message)}`, () => {
    assert.equal(parseReportMessage(message).kind, "ignore");
  });
}

test("a question line in a batch is skipped and the reports still file", () => {
  const parsed = parseReportMessage("penguin 245 apon\nshark 12 is that one ours?\nsea lion 1:15 ns");

  assert.equal(parsed.kind, "batch");
  assert.deepEqual(parsed.reports.map((r) => r.status), ["APON", "NS"]);
  assert.equal(parsed.errors.length, 0);
});

test("a message that opens with question is ignored top to bottom", () => {
  assert.equal(parseReportMessage("question\npenguin 245 apon").kind, "ignore");
});

test("help still answers with a question mark", () => {
  assert.equal(parseReportMessage("help?").kind, "help");
});

test("an orientation summary can contain a question line", () => {
  const parsed = parseReportMessage("orientation\n10:30 penguin meet\nwho restocks the lanyards?");
  assert.equal(parsed.orientation, true);
  assert.match(parsed.note, /lanyards\?$/);
});

// --- General chat -----------------------------------------------------------
// A tour word in ordinary chat is not a report.

for (const message of ["Shark tank was wild today", "penguin keepers said they're short", "DP's are here early", "Killer whale show was packed", "good morning team!"]) {
  test(`ignores chat ${JSON.stringify(message)}`, () => {
    assert.equal(parseReportMessage(message).kind, "ignore");
  });
}

test("a timed tour still files with its time", () => {
  assert.equal(parseReportMessage("shark 11 apon").kind, "report");
  assert.equal(parseReportMessage("penguin 2:45").kind, "report");
});

// --- Listed times (Dec 2026) -------------------------------------------------
// A tour with listed times follows them. A tour with no listed time files on
// its name alone.

const withBeluga = (extra) => DEFAULT_TOURS.map((t) => (t.name === "BELUGA" ? { ...t, ...extra } : t));

test("a time that isn't listed gets a reply with the listed times", () => {
  for (const message of ["penguin 4:15", "penguin 415 apon", "shark 1:30", "beluga 5", "killer whale 3", "pip 9:45", "shark 11 30"]) {
    const parsed = parseReportMessage(message);
    assert.equal(parsed.kind, "error", message);
    assert.match(parsed.message, /isn't a listed time\. Listed: /, message);
  }
  assert.match(parseReportMessage("penguin 4:15").message, /Listed: 2:45, 3:45\. Send it like “penguin 2:45 apon”/);
});

test("the tour name alone is enough", () => {
  assert.equal(parseReportMessage("penguin").label, "PENGUIN");
  assert.equal(parseReportMessage("penguin").status, "APON");
  assert.equal(parseReportMessage("penguin ns").status, "NS");
  assert.equal(parseReportMessage("beluga").label, "BELUGA 2:00");
  assert.equal(parseReportMessage("penguin keepers said hi").kind, "ignore");
});

test("every listed time, in any typed form, files under its own row", () => {
  for (const tour of DEFAULT_TOURS.filter((t) => String(t.time).trim())) {
    const key = timeKey(tour.time);
    for (const typed of [tour.time, key, key.replace(":", ""), `at ${key}`]) {
      const message = `${tour.name.toLowerCase()} ${typed}`;
      const parsed = parseReportMessage(message);
      assert.equal(parsed.kind, "report", message);
      assert.equal(parsed.slotId, tour.id, message);
      assert.equal(parsed.status, "APON", message);
      assert.equal(parsed.note, "", message);
    }
  }
});

test("tours with no listed time file on the name alone, with nothing else = APON", () => {
  for (const name of ["fam", "uae", "uae non op", "aat non op", "all swim non op"]) {
    const parsed = parseReportMessage(name);
    assert.equal(parsed.kind, "report", name);
    assert.equal(parsed.status, "APON", name);
    assert.equal(parsed.time, "", name);
  }
});

test("a time typed on a tour with no listed time is set aside, not saved as a note", () => {
  for (const message of ["fam 9:30", "fam 930 apon", "uae 10", "all swim non op 1:30", "vip 12:30 sarah", "vip sarah 12:30"]) {
    const parsed = parseReportMessage(message);
    assert.equal(parsed.kind, "report", message);
    assert.equal(parsed.status, "APON", message);
    assert.equal(parsed.note, "", message);
    assert.equal(parsed.time, "", message);
  }
  assert.equal(parseReportMessage("vip 12:30 sarah").leader, "sarah");
});

test("a guest count on a tour with no listed time stays in the note", () => {
  assert.equal(parseReportMessage("fam 2 guests no show").note, "2 guests no show");
  assert.equal(parseReportMessage("uae 10 min late guest").note, "10 min late guest");
});

test("a tour name in chat is still chat", () => {
  assert.equal(parseReportMessage("beluga keepers said hi").kind, "ignore");
  assert.equal(parseReportMessage("penguin keepers said they're short").kind, "ignore");
});

test("an any-time tour still files whatever time is typed", () => {
  const tours = withBeluga({ anyTime: true });
  for (const message of ["beluga 5 apon", "beluga 5:00", "beluga 500 ns", "beluga at 5pm apon", "beluga 2 apon", "beluga apon", "beluga"]) {
    const parsed = parseReportMessage(message, tours);
    assert.equal(parsed.kind, "report", message);
    assert.equal(parsed.label, "BELUGA 2:00", message);
    assert.equal(parsed.note, "", message);
  }
  assert.equal(parseReportMessage("beluga 5 guest arrived late", tours).note, "guest arrived late");
  assert.equal(parseReportMessage("beluga keepers said hi", tours).kind, "ignore");
});

test("nicknames and built-in short names work with the listed times", () => {
  const tours = withBeluga({ nicknames: ["BEL", "WHITE WHALE"] });
  assert.equal(parseReportMessage("bel 2 apon", tours).label, "BELUGA 2:00");
  assert.equal(parseReportMessage("white whale 200 ns", tours).status, "NS");
  assert.equal(parseReportMessage("bel 4:30 apon", tours).kind, "error");
  assert.equal(parseReportMessage("kw 245 ns").label, "KILLER WHALE 2:45");
  assert.equal(parseReportMessage("sl 1:15").label, "SEALION 1:15");
});

test("timeKey writes every form of a time the same way", () => {
  for (const [input, key] of [["245", "2:45"], ["2 45", "2:45"], ["2:45pm", "2:45"], ["11", "11:00"], ["11:00AM", "11:00"], ["1030", "10:30"], ["", ""]]) {
    assert.equal(timeKey(input), key, input);
  }
});

// --- Fixing a report --------------------------------------------------------

test("the fix command for every tour reads back as that same tour and time", () => {
  for (const tour of DEFAULT_TOURS.filter((t) => !isVipTour(t) && !/ORIENTATION/.test(t.name))) {
    const command = `fix ${commandFor(tour, tour.time)} ns`;
    const parsed = parseReportMessage(command);
    assert.equal(parsed.kind, "report", command);
    assert.equal(parsed.correction, true, command);
    assert.equal(parsed.status, "NS", command);
    assert.equal(parsed.slotId, tour.id, command);
  }
});

test("a fix with a time that isn't listed lists the times to use", () => {
  const parsed = parseReportMessage("fix penguin 4:15 ns");
  assert.equal(parsed.kind, "error");
  assert.match(parsed.message, /“fix penguin 2:45 ns”/);
});

test("a fix naming no known tour gets an answer instead of silence", () => {
  const parsed = parseReportMessage("fix pengiun 2:45 ns");
  assert.equal(parsed.kind, "error");
  assert.match(parsed.message, /fix \+ tour name \+ time/);
  assert.equal(parseReportMessage("fix the radio please").kind, "ignore");
});

test("an unclear status says exactly what to send for that tour", () => {
  assert.match(parseReportMessage("penguin 3:45 cancelled").message, /“penguin 3:45 ns”/);
  assert.match(parseReportMessage("fix fam cancelled").message, /“fix fam ns”/);
});

test("one report per tour and time: keys ignore how the time was typed", () => {
  const penguin = DEFAULT_TOURS.find((t) => t.id === "legacy-11");
  assert.equal(submissionKey({ slotId: "legacy-11", time: "245" }), reportKey(penguin, "2:45"));
  // Older reports carry no time and use their row's.
  assert.equal(submissionKey({ slotId: "legacy-11" }), reportKey(penguin, "2:45"));
  assert.notEqual(submissionKey({ slotId: "legacy-11", time: "4:15" }), reportKey(penguin, "2:45"));
  assert.notEqual(submissionKey({ slotId: "legacy-11", time: "" }), reportKey(penguin, "2:45"));
});

test("reports for an off-catalog time group and label under that time", () => {
  const groups = groupSubmissions([
    { id: "1", slotId: "legacy-11", status: "APON", time: "2:45" },
    { id: "2", slotId: "legacy-11", status: "NS", time: "4:15" },
    { id: "3", slotId: "legacy-11", status: "APON" },
  ]);
  assert.deepEqual(groups.map((g) => g.label), ["PENGUIN 2:45", "PENGUIN 4:15"]);
  assert.deepEqual(groups[0].entries.map((e) => e.id), ["1", "3"]);
  assert.equal(submissionLabel({ slotId: "legacy-18", time: "9:30" }), "Fam 9:30");
});

test("a time typed 11:00AM in the catalog matches 11", () => {
  const tours = DEFAULT_TOURS.map((t) => ({ ...t, aliases: [] }));
  assert.equal(parseReportMessage("pip 11 apon", tours).label, "PIP 11:00AM");
  assert.equal(parseReportMessage("beluga 2 apon", tours).label, "BELUGA 2:00");
});

// --- Staff report fixes (Nov 2026) -------------------------------------------

test("NS anywhere in the message is a no show, not an issue", () => {
  assert.equal(parseReportMessage("penguin 245 Ramirez part of 2 NS").status, "NS");
  assert.equal(parseReportMessage("penguin 245 Ramirez part of 2 NS").note, "Ramirez part of 2");
});

test("an issue wording keeps the issue even when NS appears", () => {
  assert.equal(parseReportMessage("penguin 245 something happened, ns on the second party").status, "ISSUE");
});

test("a one- or two-word leftover asks instead of guessing", () => {
  const parsed = parseReportMessage("penguin 245 cancelled");
  assert.equal(parsed.kind, "error");
  assert.match(parsed.message, /APON, NS, DNS, or what happened/);
});

test("both NS and DNS in one message is not guessed", () => {
  assert.equal(parseReportMessage("penguin 245 ns dns").kind, "error");
});

test("keyboard-mash notes are rejected", () => {
  const parsed = parseReportMessage("penguin 245 asjkdfgasikfgasijdgfasidfgju aishfosaidhfsidjugfahdfgasdf");
  assert.equal(parsed.kind, "error");
  assert.match(parsed.message, /random letters/);
  assert.equal(isJunkNote("guest was 20 min late"), false);
});

test("a multi-line orientation summary with random letters is rejected", () => {
  const parsed = parseReportMessage(["Orientation", "asjkdfgasikfgasijdgfasidfgju aishfosaidhfsidjugfahdfgasdf"].join("\n"));
  assert.equal(parsed.kind, "error");
});

test("fix marks a correction and leaves the tour alone", () => {
  const parsed = parseReportMessage("fix penguin 245 ns");
  assert.equal(parsed.kind, "report");
  assert.equal(parsed.correction, true);
  assert.equal(parsed.status, "NS");
  assert.equal(parsed.label, "PENGUIN 2:45");
});

// --- NS / DNS wording (Dec 2026) ----------------------------------------------
// One phrase per "|". Add new staff wording here and in _slots.mjs.
const WORDING = {NS:`ns|NS.|n/s|N.S.|no show|no-show|noshow|no shows|now show|no showed|did not show|didn't show up|didnt show|didn’t show up|did'nt show|never showed|never showed up|not show|failed to show|nobody showed|no one showed up|no one came|nobody came|no guests showed up|none showed|0 guests showed up|never came|did not come|didn't come|never arrived|did not arrive|didn't make it|did not check in|didn't check in|never checked in|not present|guests not present|party wasn't there|guests were not here|absent|guests absent|guest missed it|missed the tour|missing Rubio (2)|missing Brandt (4)|missing a party|missing 2 guests|missing party of 4|Rubio (2) missing|party of 3 missing|De La Fuente (9) was a no-show|Martinez (3) no show|Nassim, Joseph not present|Beavers (2) not present, a macaroni penguin was brought out!|Vargas no show|Vu (2) and Garza (3) did not show up. Tour was normal|Morales, Koller not present|Reed (2) NS, otherwise APON|limon-ns|locked, NS|apon but Smith (2) didnt show|Kain (3) NS, no other issues|Kain (3) didn't make it, no issues`,
DNS:`dns|DNS.|d/n/s|D.N.S.|did not sell|didn't sell|didnt sell|didn’t sell|never sold|not sold|unsold|no sales|no sale|zero sales|0 sold|none sold|nothing sold|no tickets sold|no bookings|no reservations|nobody booked|no one booked|no guests booked|not booked|wasn't booked|no one signed up|nobody bought it|tour did not sell|tour didnt sell today`,
APON:`|apon|APON.|all apon|everything apon|aopn|all good|no issues|no no-shows, apon|apon, no no shows|apon, nobody missing|great tour apon|good|ok|apon, sold out|apon didn't sell out`,
ISSUE:`guest fell and the second party was a no show|guest got sick, other party NS|trainer didn't show up|the aquarist was not present so we waited|beluga didn't come over to the guests|penguins didn't show up for touches|guest was missing her phone after the tour|guests missing the shuttle so we started late|did not sell out but guest got lost|Smith didn't make it on time, joined late|the first two penguins came in room, but didn't stay for touches|the boat had issues and seats were unsold|guest asked why we did not sell the late tour|guest upset that friend was a no show|2 people couldn't make it cause one of them was too short|tour started 10 min late|van was missing the keys|guest bit by penguin, NS second party`};

for (const [status, phrases] of Object.entries(WORDING)) {
  for (const words of phrases.split("|")) {
    test(`${JSON.stringify(words)} is ${status}`, () => {
      assert.equal(parseReportMessage(`penguin 2:45 ${words}`).status, status);
    });
  }
}
