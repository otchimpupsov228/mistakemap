# MistakeMap

> A mistake tracker for students doing past-paper revision.
> Built for the **Cosmo Hacks** hackathon (theme: *Tech for Student & Community Life*).

**Status:** in development. Feature sections below are filled in as each milestone is finished.

## The problem

Students redo past papers but forget which questions they got wrong and why.
So they repeat the same mistakes and revise at random instead of fixing their weak spots.

## Who it's for

Students revising for Edexcel IGCSE and A-Level **Maths, Further Maths, Physics and Computer Science**
using past papers.

## Features

_Coming in the next milestones:_

- [x] Log a mistake (level, subject, paper, topic, question reference, marks lost, error type, note, date), with checks: marks lost must be a whole number from 1 to 100, and the date can't be in the future
- [x] List, filter (subject, topic, error type), edit and delete mistakes, with Undo after a delete
- [x] Dashboard: your weakest topic, headline totals, and charts for weakest topics, types of mistake and mistakes per week, each with a "Show as a table" version
- [x] Weekly plan generated from your own data, with tick-offs that are saved (see "How the weekly plan works" below)
- [x] Export and import all data as a JSON backup file. Imports are checked with the same rules as the form (whole marks above 0, no future dates), all or nothing, with a preview before anything is replaced
- [x] Backup reminder, and a two-step "Delete all data"
- [x] Sample data for trying it out: clearly labelled fake entries that can be cleared without touching your own

## How the weekly plan works

The plan is rule-based (no AI, no randomness), so the same mistakes always give the same plan:

1. Mistakes are grouped by subject and topic.
2. Each topic scores the marks lost there. Marks from the last 14 days count double, so recent problems come first.
3. The 3 highest-scoring topics go in the plan: 20 minutes each, or 30 if more than half of that topic's mistakes were "didn't understand".
4. If "ran out of time" is your most common mistake, a 30-minute timed practice is added.
5. Each item says why it was picked and gives a tip that matches that topic's most common type of mistake.

Remaking the plan during the week keeps the ticks on topics that are still in it.

## How to run it

You need [Node.js](https://nodejs.org/) 20 or newer.

```bash
npm install      # install dependencies
npm run dev      # start the dev server, then open the URL it prints
npm test         # run the unit tests
npm run build    # type-check and build the static site into dist/
```

## Tech choices

| Choice | Why |
| --- | --- |
| Vite + TypeScript (no framework) | Fast dev server, simple build, types catch mistakes early. Plain TypeScript keeps the code small and easy to explain. |
| localStorage only | No accounts, no server, no personal data leaves your device. |
| Chart.js | Small, well-known chart library. Only the bar-chart parts are loaded, to keep the app light. |
| Vitest | Test runner made by the Vite team, so it needs no extra setup. |

## Privacy

- No accounts, no tracking, no analytics.
- All data stays in your browser's localStorage. **Clearing your browser data deletes it**, so use Data → Download backup regularly.
- Export makes a file on your own device; nothing is uploaded.
- The repo contains no exam question text, mark schemes or Edexcel material. Users type their own short descriptions only.

## Limits

_To be written._

## How to play-test

_To be written._

## AI use

Claude Code (an AI coding assistant) helped write parts of the code in this repo.
I reviewed every change, and I understand and can explain how each part works.

## Hackathon rules

All code in this repository was written during the Cosmo Hacks build window
(19 December 2026 to 18 January 2027).

## Licence

[MIT](LICENSE)
