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
  assert.match(await send("penguin 3:45 apon", "Mike"), /✅ PENGUIN 3:45: APON/);
  const reply = await send("penguin 3:45 ns", "Ana");
  assert.match(reply, /PENGUIN 3:45 already has a report today from Mike/);
  assert.match(reply, /fix penguin 3:45 ns/);
  assert.doesNotMatch(reply, /Submitted by/);

  const fixed = await send("fix penguin 3:45 ns", "Ana");
  assert.match(fixed, /✏️ PENGUIN 3:45: NS \(updated — replaces Mike's report\)/);
  const day = await getDay(chicagoToday());
  assert.deepEqual(day.submissions.map((s) => [s.time, s.status, s.who]), [["3:45", "NS", "Ana"]]);
});

test("different listed times of one tour are separate reports", async () => {
  reset();
  await send("penguin 2:45");
  const reply = await send("penguin 3:45", "Mike");
  assert.match(reply, /✅ PENGUIN 3:45: APON/);
  assert.equal((await getDay(chicagoToday())).submissions.length, 2);
});

test("a time that isn't listed is not saved and the reply lists the times", async () => {
  reset();
  const reply = await send("penguin 4:15 apon");
  assert.match(reply, /PENGUIN 4:15 isn't a listed time\. Listed: 2:45, 3:45/);
  assert.equal((await getDay(chicagoToday())).submissions.length, 0);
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

test("the tour name alone files as APON, and a second one asks for the time", async () => {
  reset();
  assert.match(await send("penguin", "Mike"), /✅ PENGUIN: APON/);
  const reply = await send("penguin ns", "Ana");
  assert.match(reply, /already has a report without a time today from Mike/);
  assert.match(reply, /penguin 2:45 ns/);
  assert.match(await send("penguin 3:45 ns", "Ana"), /✅ PENGUIN 3:45: NS/);
  assert.equal((await getDay(chicagoToday())).submissions.length, 2);
  assert.match(await send("beluga"), /✅ BELUGA 2:00: APON/);
});

test("a fix on the name alone updates the only report, or asks which one", async () => {
  reset();
  await send("penguin 2:45", "Mike");
  assert.match(await send("fix penguin ns", "Ana"), /✏️ PENGUIN 2:45: NS/);
  await send("penguin 3:45");
  const reply = await send("fix penguin dns", "Ana");
  assert.match(reply, /PENGUIN has 2 reports today/);
  assert.match(reply, /fix penguin 3:45 ns/);
});

test("a VIP fix replaces that leader's report", async () => {
  reset();
  await send("vip sarah");
  assert.match(await send("fix vip sarah ns"), /✏️ VIP \(tour 1\) \(led by sarah\): NS/);
  assert.equal((await getDay(chicagoToday())).submissions.length, 1);
});
