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
- [ ] Weekly plan generated from your own data, with tick-offs
- [ ] Export and import all data as JSON
- [x] Sample data for trying it out: clearly labelled fake entries that can be cleared without touching your own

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
- All data stays in your browser's localStorage.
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
