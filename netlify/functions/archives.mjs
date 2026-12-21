import { getStore } from "@netlify/blobs";
import { liveDays, liveReportCounts, mergeDay } from "./_cleanup-core.mjs";
import { adminPasswordConfigured, chicagoToday, validAdminPassword } from "./_store.mjs";

const STORE_NAME = "tour-report-data";

const json = (data, status = 200) =>
  Response.json(data, { status, headers: { "cache-control": "no-store" } });

function passwordFrom(request, url) {
  return request.headers.get("x-admin-password") || url.searchParams.get("password") || "";
}

export default async function handler(request) {
  try {
    if (request.method !== "GET") return json({ error: "Method not allowed." }, 405);

    if (!adminPasswordConfigured()) {
      return json(
        {
          error:
            "Admin password is not configured. Add SHIFT_ADMIN_PASSWORD in Netlify environment variables, then redeploy.",
          code: "ADMIN_PASSWORD_NOT_CONFIGURED",
        },
        503
      );
    }

    const url = new URL(request.url);
    if (!validAdminPassword(passwordFrom(request, url))) {
      return json({ error: "Incorrect admin password." }, 401);
    }

    const db = getStore({ name: STORE_NAME, consistency: "strong" });
    const month = url.searchParams.get("month");

    if (month) {
      if (!/^\d{4}-\d{2}$/.test(month)) return json({ error: "Invalid month." }, 400);
      const record = await db.get(`archives/${month}`, { type: "json" });
      const live = await liveDays(db, month);
      const archived = record?.days || {};
      const days = {};
      for (const date of [...new Set([...Object.keys(archived), ...Object.keys(live)])].sort()) {
        days[date] = live[date] ? mergeDay(archived[date], live[date]) : archived[date];
      }
      if (!Object.keys(days).length) return json({ error: "No reports for that month." }, 404);
      return json({
        schemaVersion: 2,
        month,
        ...record,
        days,
        complete: month < chicagoToday().slice(0, 7),
        // Still on the shift page, so a supervisor can still correct them.
        liveDates: Object.keys(live).filter((date) => !archived[date]).sort(),
      });
    }

    const thisMonth = chicagoToday().slice(0, 7);
    const [{ blobs }, live] = await Promise.all([db.list({ prefix: "archives/" }), liveReportCounts(db)]);
    const names = new Set([
      ...blobs.map((blob) => blob.key.slice("archives/".length)).filter((m) => /^\d{4}-\d{2}$/.test(m)),
      ...Object.keys(live),
    ]);
    const months = await Promise.all(
      [...names].sort().reverse().map(async (m) => {
        const record = await db.get(`archives/${m}`, { type: "json" }).catch(() => null);
        const counts = { ...(live[m] || {}) };
        for (const [date, day] of Object.entries(record?.days || {})) counts[date] = day.totalReports || 0;
        return {
          month: m,
          dayCount: Object.keys(counts).length,
          reportCount: Object.values(counts).reduce((sum, n) => sum + n, 0),
          complete: m < thisMonth,
          archivedAt: record?.archivedAt || null,
        };
      })
    );

    return json({ months });
  } catch (error) {
    console.error("archives function failed", error);
    return json({ error: "Unable to load archives." }, 500);
  }
}
