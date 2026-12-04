// End-to-end: messages in, GroupMe replies out, with Netlify Blobs and the
// GroupMe API replaced by in-memory fakes.
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

const fakeBlobs = `
const stores = globalThis.__fakeStores ||= new Map();
export function getStore({ name }) {
  if (!stores.has(name)) stores.set(name, new Map());
  const m = stores.get(name);
  return {
    async get(key) { const v = m.get(key); return v === undefined ? null : JSON.parse(v); },
    async setJSON(key, value) { m.set(key, JSON.stringify(value)); },
    async delete(key) { m.delete(key); },
    async list({ prefix }) { return { blobs: [...m.keys()].filter((k) => k.startsWith(prefix)).map((key) => ({ key })) }; },
  };
}`;
const hooks = `
export async function resolve(spec, ctx, next) {
  if (spec === "@netlify/blobs") return { url: ${JSON.stringify(`data:text/javascript,${encodeURIComponent(fakeBlobs)}`)}, shortCircuit: true };
  return next(spec, ctx);
}`;
register(`data:text/javascript,${encodeURIComponent(hooks)}`);

process.env.GROUPME_BOT_ID = "bot";
process.env.GROUPME_CALLBACK_KEY = "key";
const posts = [];
globalThis.fetch = async (_url, init) => {
  posts.push(JSON.parse(init.body).text);
  return new Response("{}", { status: 202 });
};

const { default: handler } = await import("../netlify/functions/groupme.mjs");
const { chicagoToday, getDay } = await import("../netlify/functions/_store.mjs");

let messageId = 0;
async function send(text, name = "Sarah") {
  messageId += 1;
  // Error replies have a per-person cooldown; a test sends faster than staff do.
  for (const store of globalThis.__fakeStores?.values() || []) {
    for (const key of [...store.keys()]) if (key.startsWith("cooldowns/")) store.delete(key);
  }
  const before = posts.length;
  await handler(new Request("https://x.netlify.app/.netlify/functions/groupme?key=key", {
    method: "POST",
    body: JSON.stringify({ text, name, sender_id: name, id: `m${messageId}`, sender_type: "user" }),
  }));
  return posts.slice(before).join("\n");
}

function reset() {
  globalThis.__fakeStores?.clear();
}

test("a second report for the same tour and time says exactly how to fix it", async () => {
  reset();
  assert.match(await send("penguin 4:15 apon", "Mike"), /✅ PENGUIN 4:15: APON/);
  const reply = await send("penguin 4:15 ns", "Ana");
  assert.match(reply, /PENGUIN 4:15 already has a report today from Mike/);
  assert.match(reply, /fix penguin 4:15 ns/);
  assert.doesNotMatch(reply, /Submitted by/);

  const fixed = await send("fix penguin 4:15 ns", "Ana");
  assert.match(fixed, /✏️ PENGUIN 4:15: NS \(updated — replaces Mike's report\)/);
  const day = await getDay(chicagoToday());
  assert.deepEqual(day.submissions.map((s) => [s.time, s.status, s.who]), [["4:15", "NS", "Ana"]]);
});

test("different times of one tour are separate reports", async () => {
  reset();
  await send("penguin 2:45");
  const reply = await send("penguin 4:15", "Mike");
  assert.match(reply, /✅ PENGUIN 4:15: APON/);
  assert.equal((await getDay(chicagoToday())).submissions.length, 2);
});

test("tours with no time file on the name and fix on the name", async () => {
  reset();
  assert.match(await send("fam"), /✅ Fam: APON/);
  assert.match(await send("uae non op"), /✅ UAE NON OP: APON/);
  const dupe = await send("fam", "Mike");
  assert.match(dupe, /fix fam apon/);
  assert.match(await send("fix fam dns", "Mike"), /✏️ Fam: DNS/);
  const day = await getDay(chicagoToday());
  assert.deepEqual(day.submissions.map((s) => [s.time, s.status]).sort(), [["", "APON"], ["", "DNS"]]);
});

test("a fix with no time updates the tour's only report and keeps its time", async () => {
  reset();
  await send("fam 9:30");
  assert.match(await send("fix fam ns"), /✏️ Fam 9:30: NS/);
  const [only] = (await getDay(chicagoToday())).submissions;
  assert.equal(only.time, "9:30");
});

test("a fix with no time on a tour with several reports asks which one", async () => {
  reset();
  await send("penguin 2:45");
  await send("penguin 4:15", "Mike");
  const reply = await send("fix penguin ns", "Ana");
  assert.match(reply, /PENGUIN has 2 reports today/);
  assert.match(reply, /fix penguin 2:45 ns/);
  assert.match(reply, /fix penguin 4:15 ns/);
});

test("a VIP fix replaces that leader's report and keeps the time", async () => {
  reset();
  await send("vip 12:30 sarah");
  assert.match(await send("fix vip sarah ns"), /✏️ VIP \(tour 1\) 12:30 \(led by sarah\): NS/);
  const day = await getDay(chicagoToday());
  assert.equal(day.submissions.length, 1);
  assert.equal(day.submissions[0].time, "12:30");
});
