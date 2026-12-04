# SWSA Tour Report + GroupMe Bot

GitHub-ready repository for the Tour Report form, Shift Report dashboard, Netlify Blobs storage, and GroupMe bot callback.

## Upload to GitHub

Upload the **contents of this folder** to the root of the repository. The repository root should immediately show:

- `index.html`
- `shift.html`
- `netlify.toml`
- `package.json`
- `netlify/functions/`

Do not place everything inside an extra folder in the repository.

## Required Netlify environment variables

- `GROUPME_BOT_ID`
- `GROUPME_CALLBACK_KEY`

No `TOUR_REPORT_FORM_URL` environment variable is required. The canonical staff form route is `/tour-form`.

## GroupMe callback URL

Use the direct function URL:

`https://YOUR-SITE.netlify.app/.netlify/functions/groupme?key=YOUR_CALLBACK_KEY`

## Verify the deployed version

Open the callback URL in a browser. It should return:

`"version":"groupme-v14-2026-12-04-any-time-fix"`

This authenticated GET response confirms that Netlify is running the current GroupMe function deployment. It also reports `"tourFormPath":"/tour-form"` without exposing callback credentials or other secrets.

## Easy report examples

Every tour is its **name plus any time** — the time doesn't have to be in the Tour Catalog.

- `penguin 245 pm apon`
- `penguin 4:15` (a time that isn't in the catalog files as PENGUIN 4:15)
- `sea lion 1L15 apon`
- `shark 2:15 ns`
- `beluga 2 guest arrived late`
- `fam` / `uae non op` (tours with no time only need the name; `fam 9:30` keeps the time)

Nothing after the tour and time = APON. Multiple reports can be sent in one message, one per line.

## Fixing a report

One report per tour + time per day. A second one gets a reply with the exact message to send:

```
⚠️ PENGUIN 4:15 already has a report today from Mike.
To update it, send fix + tour + time (if it has one) + the new status:
fix penguin 4:15 ns
```

`fix` + tour + time + new status replaces the earlier report (it stays restorable on the shift page). A `fix` with no time updates the tour's only report that day; if the tour has several, the bot lists the exact `fix` message for each time. VIP: `fix vip sarah ns` replaces Sarah's VIP report.

## Sensitive reports

Staff can type `tour form` (or `tourform`, `tour report form`, `report form`, or `private tour form`) in GroupMe. The bot replies with the canonical `/tour-form` URL without creating a report from the command. Normal operational reports continue to use the usual GroupMe workflow.

The Shift Report displays only reports actually submitted for the selected date; the year-round Tour Catalog is used for bot recognition and is not a daily operating schedule.

## Nicknames

Each tour card in the Tour Catalog (Shift Report → Supervisor admin) has:

- **Nicknames** — extra names for the tour, comma-separated (e.g. `SL, Sea Lions`). They work with any time, so `SL` recognizes `sl 1:15`, `sl 3` and `sl apon`.
- **Built-in spellings** — the original hard-coded spellings. Their name part works with any time too (`KW 245` also makes `kw 5:15` work). Remove any with ✕.

Times on a tour card are optional now: the bot takes any time typed. With no time typed, a tour that usually has times only files when a status or nothing follows (`beluga apon`, `beluga`), so `beluga keepers said...` stays chat. The old "Any time" checkbox is gone because every tour works that way.
