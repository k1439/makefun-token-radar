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
of 226 rows: the full 40-protocol watchlist plus the 186 rankable pre-token
protocols below the floor — every rankable pre-token protocol in the snapshot.

Each row's implied value follows from the snapshot's own figures, never from
a hardcoded list of names:

`implied = TVL × sector multiple × growth × maturity × breadth`

- sector multiple by category group (0.14 bridge → 0.34 lending)
- growth from the 7-day TVL change, clamped to −80%…+200%, weighted 0.7
- maturity from the protocol's age, up to 4 years
- breadth from the number of chains, up to 5

Every row carries a farm plan of 8 concrete steps, with cost and time. The
dashboard (`dashboard/`) is a static page that renders with no network:
sortable board, search, category and chain filters, watchlist-only toggle,
pre-token / live-token tabs, and a detail view per protocol that recomputes
that row's implied value in the page.

Top of the board: Steakhouse Financial $496.4M, Gauntlet $300.2M,
USDD $280.6M, Veda $279.9M, Upshift $103.6M.

## Run it

Requires Node.js 22.18 or later.

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <path to snapshot.json>
```

That writes `out/board.json`, `out/data.js`, copies `out/dashboard/` and
`out/screenshots/`, and writes `out/dossier.json`. Then open
`out/dashboard/index.html` in a browser — it needs no network.

## Files

- `main.ts` — reads the snapshot, scores the board, writes the output
- `lib/model.ts` — the value model (radar-2)
- `vendor/makefun-board.ts` — the dossier builder from the kit
- `dashboard/` — `index.html`, `app.css`, `app.js` (31,374 bytes total)
- `screenshots/` — board, protocol detail, filtered view (1440×800 each)
- `board.json` / `dossier.json` — the outputs of running `main.ts` (see above);
  the repository ships the program and the dashboard, and the outputs are
  reproduced byte for byte by re-running it
