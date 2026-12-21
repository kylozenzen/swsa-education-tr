import { addSubmission, chicagoToday, claimCooldown, getDay, getTourConfig, removeSubmission } from "./_store.mjs";
import { commandFor, commandHelp, isVipTour, normalizeTour, parseReportMessage, pickVipSlot, reportLabel, resolveTour, submissionKey, submissionLabel, submissionTime, timeKey, tourFormRequest } from "./_slots.mjs";

const VERSION = "groupme-v16-2026-12-21-name-only";
const json = (data, status = 200) => Response.json(data, {
  status,
  headers: { "cache-control": "no-store" },
});

function allowedSender(senderId) {
  const configured = String(process.env.GROUPME_ALLOWED_USER_IDS || "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  return configured.length === 0 || configured.includes(String(senderId));
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function postToGroupMe(text) {
  const botId = process.env.GROUPME_BOT_ID;
  if (!botId) throw new Error("GROUPME_BOT_ID is missing in Netlify.");

  const retryable = new Set([420, 429, 503]);
  let lastError = null;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const response = await fetch("https://api.groupme.com/v3/bots/post", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ bot_id: botId, text }),
    });

    const responseText = await response.text();
    if (response.ok) return { ok: true, status: response.status, responseText };

    lastError = new Error(`GroupMe post failed with ${response.status}: ${responseText || "No response body"}`);
    if (!retryable.has(response.status) || attempt === 2) break;
    await sleep(500 * (attempt + 1));
  }

  throw lastError || new Error("GroupMe post failed.");
}

async function safePost(text) {
  try {
    return await postToGroupMe(text);
  } catch (error) {
    console.error("GroupMe reply failed", {
      version: VERSION,
      message: error instanceof Error ? error.message : String(error),
    });
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}

function welcomeMessage() {
  return [
    "👋 Education Bot is connected.",
    "",
    "Just send your tour. Add the time if it runs more than once a day.",
    "Nothing after it = APON. To change a report: fix + tour + time + new status.",
    "Send “help” for examples.",
  ].join("\n");
}

function tourFormUrl(request) {
  return new URL("/tour-form", request.url).toString();
}

function tourFormMessage(request) {
  return `🔒 If your report includes sensitive guest, employee, medical, incident, or other private information, don't enter the details in GroupMe. Submit it through the Tour Report form: ${tourFormUrl(request)}`;
}

async function saveOneReport({ parsed, senderName, senderId, sourceId }) {
  return addSubmission({
    slotId: parsed.slotId,
    slot: parsed.slot,
    status: parsed.status,
    note: parsed.note,
    leader: parsed.leader || "",
    time: parsed.time || "",
    who: senderName,
    source: "groupme",
    sourceId,
    senderId,
  });
}

function confirmationLine(parsed, duplicate = false, replaced = null) {
  const mark = duplicate ? "↩️" : replaced ? "✏️" : "✅";
  const after = replaced ? ` (updated — replaces ${replaced})` : "";
  if (parsed.orientation) {
    const lines = parsed.note ? parsed.note.split("\n").length : 0;
    const status = parsed.status === "APON" ? "" : ` ${parsed.status}`;
    return `${mark} ${parsed.label}${status}: ${lines ? `day summary saved (${lines} line${lines === 1 ? "" : "s"})` : "saved — no summary yet"}${after}`;
  }
  const statusText = parsed.status === "APON" ? "APON" : parsed.status;
  const note = parsed.note ? ` — ${parsed.note}` : "";
  const leader = parsed.vip ? (parsed.leader ? ` (led by ${parsed.leader})` : " (who led it? send: vip name)") : "";
  return `${mark} ${parsed.label}${leader}: ${statusText}${note}${after}`;
}

/**
 * The exact message that would update a report, e.g. “fix penguin 2:45 ns”.
 * Given the report the guide just tried to send, it repeats their own status.
 */
function fixExample(command, report = null) {
  const said = report?.status === "ISSUE" ? String(report.note || "").slice(0, 60).trim() : String(report?.status || "").toLowerCase();
  return `fix ${command} ${said || "ns"}`;
}

function alreadyReported(report, existing) {
  const fix = fixExample(report.command, report);
  if (report.listed && !report.time) {
    const said = fix.slice(`fix ${report.command} `.length);
    const example = `${report.command} ${timeKey(report.listed[0])} ${said}`;
    return `⚠️ ${report.label} already has a report without a time today from ${existing.who || "someone"}.\nIf yours is a different tour, add the time (${report.listed.join(", ")}):\n${example}\nTo change the earlier report instead, send:\n${fix}`;
  }
  return `⚠️ ${report.label} already has a report today from ${existing.who || "someone"}.\nTo update it, send fix + tour + time (if it has one) + the new status:\n${fix}`;
}

function whichOne(report, matches, tours) {
  const options = matches.map((s) => {
    const tour = resolveTour(s, tours);
    return tour ? fixExample(commandFor(tour, submissionTime(s, tour))) : null;
  }).filter(Boolean);
  return `⚠️ ${report.label} has ${matches.length} reports today. Add the time so I fix the right one:\n${[...new Set(options)].join("\n")}`;
}

/**
 * The report a new one would replace (or collide with): same tour name and
 * time today. A "fix" with no time fixes the tour's only report, if it has one.
 * VIP tours take one report per leader; orientation takes several.
 */
function findExisting(report, openToday, tours) {
  if (report.orientation || !report.slotId) return { existing: null };
  if (report.vip) {
    if (!report.correction || !report.leader) return { existing: null };
    const leader = report.leader.trim().toLowerCase();
    const existing = openToday.find((s) => String(s.slotId) === String(report.slotId)
      && String(s.leader || "").trim().toLowerCase() === leader);
    return { existing: existing || null, adopt: Boolean(existing) && !report.time };
  }
  const key = `${normalizeTour(report.tourName)}|${timeKey(report.time)}`;
  const existing = openToday.find((s) => submissionKey(s, tours) === key);
  if (existing || !report.correction || report.time) return { existing: existing || null };
  const name = normalizeTour(report.tourName);
  const same = openToday.filter((s) => normalizeTour(resolveTour(s, tours)?.name || "") === name);
  if (same.length === 1) return { existing: same[0], adopt: true };
  if (same.length > 1) return { existing: null, ambiguous: same };
  return { existing: null };
}

export default async function handler(request) {
  const url = new URL(request.url);

  try {
    const expectedKey = process.env.GROUPME_CALLBACK_KEY;
    if (!expectedKey) {
      return json({ ok: false, version: VERSION, error: "GROUPME_CALLBACK_KEY is missing in Netlify." }, 500);
    }

    if (url.searchParams.get("key") !== expectedKey) {
      return json({ ok: false, version: VERSION, error: "Unauthorized." }, 401);
    }

    if (request.method === "GET") {
      if (url.searchParams.get("start") === "1") {
        const result = await postToGroupMe(welcomeMessage());
        return json({
          ok: true,
          version: VERSION,
          action: "welcome-message-posted",
          groupmeStatus: result.status,
        });
      }

      return json({
        ok: true,
        version: VERSION,
        message: "GroupMe callback endpoint is online.",
        tourFormPath: "/tour-form",
      });
    }

    if (request.method !== "POST") {
      return json({ ok: false, version: VERSION, error: "Method not allowed." }, 405);
    }

    const message = await request.json();
    if (message.sender_type === "bot" || message.system || !message.text) {
      return json({ ok: true, version: VERSION, ignored: true });
    }

    const senderId = String(message.sender_id || message.user_id || "unknown");
    const senderName = message.name || "GroupMe user";

    if (!allowedSender(senderId)) {
      await safePost(`Sorry ${senderName}, you aren't on the approved reporter list yet.`);
      return json({ ok: true, version: VERSION, blocked: true });
    }

    if (tourFormRequest(message.text)) {
      const cooldown = await claimCooldown({ kind: "tour-form-user", senderId, seconds: 10 });
      if (!cooldown.allowed) {
        return json({ ok: true, version: VERSION, action: "tour-form-rate-limited" });
      }
      const reply = await safePost(tourFormMessage(request));
      return json({ ok: true, version: VERSION, action: "tour-form-posted", replyPosted: reply.ok });
    }

    const config = await getTourConfig();
    const reportSlots = config.tours.filter((slot) => slot.active !== false && slot.reportable !== false);
    const parsed = parseReportMessage(message.text, reportSlots);

    if (parsed.kind === "ignore") {
      return json({ ok: true, version: VERSION, ignored: true });
    }

    if (parsed.kind === "help") {
      const perUser = await claimCooldown({ kind: "help-user", senderId, seconds: 60 });
      const global = await claimCooldown({ kind: "help-global", senderId: "group", seconds: 20 });

      if (!perUser.allowed || !global.allowed) {
        return json({ ok: true, version: VERSION, action: "help-rate-limited" });
      }

      const reply = await safePost(commandHelp(reportSlots));
      return json({ ok: true, version: VERSION, action: "help-posted", replyPosted: reply.ok });
    }

    if (parsed.kind === "error") {
      const cooldown = await claimCooldown({ kind: "error-user", senderId, seconds: 10 });
      if (cooldown.allowed) await safePost(`⚠️ ${parsed.message}`);
      return json({ ok: true, version: VERSION, action: "error-handled" });
    }

    const reports = parsed.kind === "batch" ? parsed.reports : [parsed];

    // A bare "VIP name" goes to the VIP slot that name already holds today, or
    // the next open one. Reports placed earlier in this same message count too.
    if (reports.some((report) => report.autoSlot)) {
      const vipSlots = reportSlots.filter(isVipTour);
      const today = await getDay(chicagoToday());
      const placed = [...today.submissions];
      for (const report of reports) {
        if (!report.vip) continue;
        if (report.autoSlot) {
          const slot = pickVipSlot(vipSlots, placed, report.leader);
          if (slot) {
            report.slotId = slot.id;
            report.slot = Number.isInteger(slot.legacyIndex) ? slot.legacyIndex : null;
            report.label = reportLabel(slot, report.time);
          }
        }
        placed.push({ slotId: report.slotId, slot: report.slot, leader: report.leader });
      }
    }
    const baseSourceId = String(message.id || message.source_guid || Date.now());
    const confirmations = [];
    const today = chicagoToday();
    const openToday = [...(await getDay(today)).submissions];
    const allTours = config.tours;

    for (let index = 0; index < reports.length; index += 1) {
      const report = reports[index];
      // One report per tour + time per day. VIP tours and orientation take several.
      const { existing, adopt, ambiguous } = findExisting(report, openToday, allTours);
      if (ambiguous) {
        confirmations.push(whichOne(report, ambiguous, allTours));
        continue;
      }
      if (existing && !report.correction) {
        confirmations.push(alreadyReported(report, existing));
        continue;
      }
      if (existing && adopt) {
        // "fix penguin ns" on the tour's only report keeps that report's time.
        const tour = resolveTour(existing, allTours);
        if (tour) {
          report.slotId = tour.id;
          report.slot = Number.isInteger(tour.legacyIndex) ? tour.legacyIndex : null;
          report.time = typeof existing.time === "string" ? existing.time : timeKey(tour.time);
          report.label = typeof existing.time === "string" ? reportLabel(tour, existing.time) : submissionLabel(existing, allTours);
        }
      }
      if (existing) {
        await removeSubmission(today, existing.id, senderName);
        openToday.splice(openToday.indexOf(existing), 1);
      }
      const result = await saveOneReport({
        parsed: report,
        senderName,
        senderId,
        sourceId: reports.length > 1 ? `${baseSourceId}:${index}` : baseSourceId,
      });
      openToday.push(result.submission || { slotId: report.slotId, time: report.time, leader: report.leader, who: senderName });
      confirmations.push(confirmationLine(report, result.duplicate, existing ? (existing.who ? `${existing.who}'s report` : "the earlier report") : null));
    }

    if (parsed.kind === "batch" && parsed.errors.length > 0) {
      confirmations.push(`⚠️ Couldn't read ${parsed.errors.length} line${parsed.errors.length === 1 ? "" : "s"}. Send “help” for examples.`);
    }

    // "Submitted by" only when something was actually saved.
    if (confirmations.some((line) => /^[✅✏️↩]/u.test(line))) confirmations.push(`Submitted by ${senderName}`);
    const reply = await safePost(confirmations.join("\n"));

    return json({
      ok: true,
      version: VERSION,
      saved: true,
      count: reports.length,
      replyPosted: reply.ok,
    });
  } catch (error) {
    console.error("GroupMe callback failed", {
      version: VERSION,
      message: error instanceof Error ? error.message : String(error),
    });

    return json({
      ok: false,
      version: VERSION,
      error: error instanceof Error ? error.message : "Callback failed.",
    }, 500);
  }
}
