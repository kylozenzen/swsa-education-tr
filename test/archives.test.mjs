// The archive must be complete as soon as a month ends, without waiting for the
// 30-day roll-up, and the roll-up must not change what it shows.
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

const fakeBlobs = `
const stores = globalThis.__archiveStores ||= new Map();
export function getStore({ name }) {
  if (!stores.has(name)) stores.set(name, new Map());
  const m = stores.get(name);
  return {
    async get(key) { if (globalThis.__failKey === key) throw new Error("read failed"); const v = m.get(key); return v === undefined ? null : JSON.parse(v); },
    async setJSON(key, value) { m.set(key, JSON.stringify(value)); },
    async delete(key) { m.delete(key); },
    async list({ prefix }) { return { blobs: [...m.keys()].filter((k) => k.startsWith(prefix)).map((key) => ({ key })) }; },
  };
}`;
register(`data:text/javascript,${encodeURIComponent(`export async function resolve(spec, ctx, next) {
  if (spec === "@netlify/blobs") return { url: ${JSON.stringify(`data:text/javascript,${encodeURIComponent(fakeBlobs)}`)}, shortCircuit: true };
  return next(spec, ctx);
}`)}`);
process.env.SHIFT_ADMIN_PASSWORD = "pw";

const { default: handler } = await import("../netlify/functions/archives.mjs");
const { runCleanup } = await import("../netlify/functions/_cleanup-core.mjs");
const { addSubmission, chicagoToday, saveDay } = await import("../netlify/functions/_store.mjs");
const data = () => globalThis.__archiveStores.get("tour-report-data");
const ask = async (query = "", password = "pw") => {
  const r = await handler(new Request(`https://x.netlify.app/a?password=${password}${query}`));
  return { status: r.status, body: await r.json() };
};
const back = (days) => { const d = new Date(`${chicagoToday()}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - days); return d.toISOString().slice(0, 10); };
const add = (date, status = "APON", n = 1) => addSubmission({ date, slotId: "legacy-11", slot: 11, status, note: "", time: "2:45", who: "Mike", source: "groupme", sourceId: `${date}-${n}` });

test("live and rolled-up days show together, and the roll-up changes nothing", async () => {
  globalThis.__archiveStores?.clear();
  const old = back(33), recent = back(2), today = chicagoToday();
  await add(old, "NS"); await add(old, "DNS", 2); await add(recent); await add(today);
  const months = [...new Set([old, recent, today].map((d) => d.slice(0, 7)))];
  const read = async () => Object.assign({}, ...(await Promise.all(months.map(async (m) => (await ask(`&month=${m}`)).body.days))));
  const before = await read();
  assert.deepEqual(Object.keys(before).sort(), [old, recent, today].sort());
  assert.equal(before[old].totalReports, 2);

  const result = await runCleanup();
  assert.deepEqual(result.archivedDates, [old]);
  assert.equal([...data().keys()].some((k) => k.startsWith(`submissions/${old}`)), false);
  assert.equal([...data().keys()].some((k) => k.startsWith(`submissions/${recent}`)), true);
  assert.deepEqual(await read(), before);

  const list = (await ask()).body.months;
  assert.equal(list.reduce((n, m) => n + m.reportCount, 0), 4);
  assert.equal(list.find((m) => m.month === today.slice(0, 7)).complete, false);
  assert.ok(list.filter((m) => m.month < today.slice(0, 7)).every((m) => m.complete));
});

test("the archive still needs the password, and an empty month says so", async () => {
  assert.equal((await ask("", "wrong")).status, 401);
  assert.equal((await ask("&month=2020-01")).status, 404);
});

test("a report that can't be read is never deleted", async () => {
  globalThis.__archiveStores?.clear();
  await add(back(40));
  const key = [...data().keys()].find((k) => k.startsWith("submissions/"));
  globalThis.__failKey = key;
  await assert.rejects(runCleanup());
  globalThis.__failKey = null;
  assert.ok(data().has(key));
});

test("shift answers are archived, and a late answer never replaces the day", async () => {
  globalThis.__archiveStores?.clear();
  const old = back(35), notesOnly = back(3);
  await add(old, "NS");
  await saveDay(old, { narrative: { 0: "Family tour", 10: "Laundry is in the van" } });
  await saveDay(notesOnly, { narrative: { 1: "Slow day" } });
  const day = async (date) => (await ask(`&month=${date.slice(0, 7)}`)).body.days[date];
  assert.equal((await day(old)).narrative[10], "Laundry is in the van");
  assert.equal((await day(notesOnly)).narrative[1], "Slow day");
  await runCleanup();
  assert.equal((await day(old)).narrative[0], "Family tour");

  // Someone opens the archived date and types one more answer.
  await saveDay(old, { narrative: { 11: "Added later" } });
  for (const step of ["live", "rolled up", "rolled up again"]) {
    const seen = await day(old);
    assert.equal(seen.totalReports, 1, step);
    assert.equal(seen.counts.NS, 1, step);
    assert.deepEqual(seen.narrative, { 0: "Family tour", 10: "Laundry is in the van", 11: "Added later" }, step);
    await runCleanup();
  }
  await add(old, "DNS", 9);
  await runCleanup();
  assert.equal((await day(old)).totalReports, 2);
});
