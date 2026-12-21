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

`"version":"groupme-v16-2026-12-21-name-only"`

This authenticated GET response confirms that Netlify is running the current GroupMe function deployment. It also reports `"tourFormPath":"/tour-form"` without exposing callback credentials or other secrets.

## Easy report examples

The tour name alone is enough. Add the time when a tour runs more than once a day.

- `penguin 245 pm apon`
- `sea lion 1L15 apon`
- `shark 2:15 ns`
- `beluga 2 guest arrived late`
- `penguin` / `fam` / `uae non op` (just the name = APON)

Nothing after the tour and time = APON. A time that isn't listed (`penguin 4:15`) is not saved: the bot replies with the listed times. With no time typed, a tour with one listed time gets that time; a tour with several is saved without one, and a second report without a time is asked for its time.

No-show and did-not-sell wording counts anywhere in the message (`Reed (2) didn't show up` = NS, `tour didn't sell` = DNS), unless the message also describes a real problem, like an injury. The wording list is in `netlify/functions/_slots.mjs`. Multiple reports can be sent in one message, one per line.

## Fixing a report

One report per tour + time per day. A second one gets a reply with the exact message to send:

```
⚠️ PENGUIN 4:15 already has a report today from Mike.
To update it, send fix + tour + time (if it has one) + the new status:
fix penguin 4:15 ns
```

`fix` + tour + time + new status replaces the earlier report (it stays restorable on the shift page). Tours with no listed time fix on the name: `fix fam dns`. VIP: `fix vip sarah ns` replaces Sarah's VIP report.

## Sensitive reports

Staff can type `tour form` (or `tourform`, `tour report form`, `report form`, or `private tour form`) in GroupMe. The bot replies with the canonical `/tour-form` URL without creating a report from the command. Normal operational reports continue to use the usual GroupMe workflow.

The Shift Report displays only reports actually submitted for the selected date; the year-round Tour Catalog is used for bot recognition and is not a daily operating schedule.

## Monthly archive

`/archive` shows every month with reports, including the current one. A month is complete the day after it ends: days that are still live are read straight from the reports, and older days come from the nightly roll-up. The roll-up still moves each day into the archive and deletes the raw reports after 30 days.

Answers to the shift questions are archived with each day, and are included in the PDF, CSV and JSON. Anything entered for a day after it was archived is added to that day.

## Editing the tour list

Shift Report → Manage tours → Edit tours. Nothing changes until **Save changes**.

- **At set times** — lists the tour's times. **Once a day** — no time needed.
- **Other names guides use** — nicknames, comma-separated (e.g. `SL, Sea Lions`).
- **More options → Accept a time that isn't listed** — files the report under the tour whatever time is typed.
- **Stop using this tour** — moves it to "Not in use". Past reports stay.
