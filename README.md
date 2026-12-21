# MistakeMap

> A mistake tracker for students doing past-paper revision.
> Built for the **Cosmo Hacks** hackathon (theme: *Tech for Student & Community Life*).

**Try it:** https://mistakemap.huseynr-mecidov.workers.dev

## The problem

Students redo past papers but forget which questions they got wrong and why.
So they repeat the same mistakes and revise at random instead of fixing their weak spots.

## Who it's for

Students revising for Edexcel IGCSE and A-Level **Maths, Further Maths, Physics and Computer Science**
using past papers.

## Features

- [x] Log a mistake (level, subject, paper, topic, question reference, marks lost, error type, note, date), with checks: marks lost must be a whole number from 1 to 100, and the date can't be in the future
- [x] List, filter (subject, topic, error type), edit and delete mistakes, with Undo after a delete
- [x] Dashboard: your weakest topic, headline totals, and charts for weakest topics, types of mistake and mistakes per week, each with a "Show as a table" version
- [x] Weekly plan generated from your own data, with tick-offs that are saved (see "How the weekly plan works" below). Before you make it, once you have 3+ mistakes, it previews your weakest topic.
- [x] Export and import all data as a JSON backup file. Imports are checked with the same rules as the form (whole marks above 0, no future dates), all or nothing, with a preview before anything is replaced
- [x] Backup reminder, and a two-step "Delete all data"
- [x] Sample data for trying it out: clearly labelled fake entries that can be cleared without touching your own
- [x] Works on phones (bottom navigation, large tap targets) and with a keyboard or screen reader
- [x] Unit tests for the plan generator, the stats, validation, filters, import and export

## How the weekly plan works

The plan is rule-based (no AI, no randomness), so the same mistakes always give the same plan:

1. Mistakes are grouped by subject and topic.
2. Each topic scores the marks lost there. Marks from the last 14 days count double, so recent problems come first.
3. The 3 highest-scoring topics go in the plan: 20 minutes each, or 30 if more than half of that topic's mistakes were "didn't understand".
4. If "ran out of time" is your most common mistake, a 30-minute timed practice is added.
5. Each item says why it was picked and gives a tip that matches that topic's most common type of mistake.

Remaking the plan during the week keeps the ticks on topics that are still in it.

## How to run it

You need [Node.js](https://nodejs.org/) 20.19 or newer (or 22.12+).

```bash
npm install      # install dependencies
npm run dev      # start the dev server, then open the URL it prints
npm test         # run the unit tests
npm run build    # type-check and build the static site into dist/
npm run preview  # serve the built site, to check it before deploying
```

To try it on your phone, run `npm run dev -- --host`, then open the "Network" address it prints
on a phone that's on the same Wi-Fi.

### Deploying

The live site runs on **Cloudflare Workers** (static assets only), connected to this GitHub repo,
so every push to `main` rebuilds it automatically. Cloudflare runs:

| Step | Command |
| --- | --- |
| Build | `npm run build` (Node version from `.node-version`) |
| Deploy | `npx wrangler deploy`, using the settings in `wrangler.jsonc` |

There's no server code and no environment secrets: Cloudflare only serves the files in `dist/`.
`public/_headers` adds security headers, including a strict Content Security Policy that only
lets the page load its own files.

### Where things are

| Folder | What's in it |
| --- | --- |
| `src/logic/` | Pure functions with no screen code: validation, filters, stats, the plan generator, import/export, dates. These are what the tests cover. |
| `src/views/` | One file per screen (dashboard, log, list, edit, plan, data). |
| `src/ui/` | Small shared pieces: the `el()` helper that builds page elements safely, charts, the sample-data banner. |
| `src/styles/` | CSS, one file per area. |
| `src/storage.ts` | The only file that reads or writes localStorage. |
| `tests/` | Vitest unit tests. |

## Tech choices

| Choice | Why |
| --- | --- |
| Vite + TypeScript (no framework) | Fast dev server, simple build, types catch mistakes early. Plain TypeScript keeps the code small and easy to explain. |
| localStorage only | No accounts, no server, no personal data leaves your device. |
| Chart.js | Small, well-known chart library. Only the bar-chart parts are loaded, to keep the app light. |
| Vitest | Test runner made by the Vite team, so it needs no extra setup. |
| Hash routes (`#/plan`) | Every screen has its own link and the back button works, without needing server setup. |
| No `innerHTML` | All text you type is put on the page as plain text, so it can never run as code. |
| Strict security headers | Even if something slipped through, the browser refuses to run scripts or load anything from other websites. |
| Dark "Midnight" theme | Easy on the eyes for late-night revision. Every text colour was measured for contrast (WCAG AA), and the chart colours were checked to stay apart for colour-blind people. |
| Motion with no animation library | Plain CSS animations plus a few lines of TypeScript (`src/styles/motion.css`, `src/ui/motion.ts`). Nothing loops, and it all switches off if your device is set to reduce motion. |

## Privacy

- No accounts, no tracking, no analytics.
- All data stays in your browser's localStorage. **Clearing your browser data deletes it**, so use Data → Download backup regularly.
- Export makes a file on your own device; nothing is uploaded.
- The repo contains no exam question text, mark schemes or Edexcel material. Users type their own short descriptions only.

## Limits

- **One browser, one device.** Data isn't synced. To move it, export a backup and import it on the other device.
- **Clearing browser data deletes everything**, and so can a private/incognito window once it's closed. Back up regularly.
- **Import replaces; it doesn't merge.** Importing a backup swaps out everything in the browser for what's in the file.
- **Topics are free text.** "Integration" and "integration" are grouped together, but a typo like "Integraton" counts as a separate topic. The topic box suggests ones you've used before to help with this.
- **The plan is simple rules, not a tutor.** It tells you *what* to revise and gives a general tip; it doesn't teach the topic.
- **No exam content.** You type your own short notes; the app has no questions, answers or mark schemes.
- **Dark theme only** ("Midnight"), English only. Weeks start on Monday.
- **Needs internet to open the page** (it's not an installable offline app). Once open, nothing is sent anywhere.

## How to play-test

Takes about 5 minutes. You don't need an account, and nothing you type leaves your browser.

1. **Try it with sample data.** Open the app and press **Try it with sample data**. Look at the Dashboard: can you tell what your weakest topic is within a few seconds?
2. **Follow the plan.** Press **Plan my week**, then **Make my plan**. Read why each topic was picked. Tick one off and refresh the page; it should stay ticked.
3. **Log a real mistake.** Go to **Log** and add one from a paper you've done recently (just a short description in your own words). Try breaking it: 0 marks, 2.5 marks, or a date in the future should all be refused.
4. **Find, edit and delete.** On **Mistakes**, filter by subject or topic, edit an entry, delete one and press **Undo**.
5. **Back up and restore.** On **Data**, press **Download backup**, then **Clear sample data**, then import the file you downloaded. Everything should come back.
6. **Try it on your phone** as well as a laptop.

Then tell me in person or by message (the app never collects feedback or data):

- What was confusing, or took more than one try?
- Did the weekly plan pick sensible topics for you?
- Is there anything you'd need before you'd actually use this when revising?

When you're done, **Data → Delete all data** removes everything.

## AI use

Claude Code (an AI coding assistant) helped write parts of the code in this repo, and helped
check it in the browser. I decided what the app does, reviewed every change, and I understand
and can explain how each part works. All of the code, including the parts Claude Code helped
with, was written during the Cosmo Hacks build window (19 December 2026 to 18 January 2027).

The app itself does **not** use AI: the weekly plan comes from the fixed rules described above.

## Hackathon rules

All code in this repository was written during the Cosmo Hacks build window
(19 December 2026 to 18 January 2027).

## Licence

[MIT](LICENSE)
