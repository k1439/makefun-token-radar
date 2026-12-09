# Token Launch Radar

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/k1439/makefun-token-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/k1439/makefun-token-radar/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

A radar for Solana protocols that record no token yet: it ranks them by what
their launch would be worth if their record stayed as it is, and shows the
steps to farm each one. Built for the
[Build the best token launch radar](https://make.fun/bounty/token-radar-01)
bounty on make.fun ($1,325 USDC, 10 places).

## What it does

`main.ts` reads the sealed snapshot (`/input/snapshot.json`, 758 protocols,
40 on the watchlist, as of 2026-11-14, floor $50M) and writes a ranked board
of 226 rows: the full 40-protocol watchlist plus the 186 pre-token protocols
below the floor with the most TVL. Every row carries an implied value and
an 8-step farm plan with costs and times.

## The value model

Implied value = TVL x sector multiple x growth factor x maturity factor x
breadth factor.

- Sector multiple runs 0.14 for bridges to 0.34 for lending, by category
  group, never by protocol name.
- Growth uses the 7-day TVL change, clamped to -80% to +200%.
- Maturity grows with days listed, capped at 4 years.
- Breadth adds 4% per extra chain, up to 4 extra chains.

The dashboard recomputes each row's implied value in the page, in its
detail view, from the same formula.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <path to snapshot.json>
```

That writes `out/board.json`, `out/data.js`, `out/dashboard/`,
`out/screenshots/` and `out/dossier.json`. Open `out/dashboard/index.html`
in a browser: sort the board, search, filter by category or chain, show
only the watchlist, and open any protocol for its detail and farm plan.

## Files

- `main.ts` — the program: reads the snapshot, builds the board, writes
  the outputs and the dossier.
- `lib/model.ts` — the value model and the farm-plan steps.
- `dashboard/` — the static page: `index.html`, `app.css`, `app.js`.
- `vendor/makefun-board.ts` — the dossier library from the kit.
- `screenshots/` — the board, a protocol detail view and a filtered view.
