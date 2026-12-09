// Token launch radar: reads the sealed snapshot, ranks the pre-token
// protocols by an implied launch value, and writes the board, the dashboard
// data, the dashboard and screenshots, and the dossier. Node 22, standard
// library only. Deterministic: the same input bytes always produce the
// same output bytes, with no timestamps in any output file.
import { readFileSync, writeFileSync, mkdirSync, cpSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-board.ts";
import { isPreToken, impliedValue, farmSteps } from "./lib/model.ts";
import type { SnapshotProtocol } from "./lib/model.ts";

interface Snapshot {
  as_of: string;
  source: string;
  floor_usd: number;
  protocols: SnapshotProtocol[];
  watchlist: string[];
}

function argValue(name: string): string | null {
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    if (args[i] === name && i + 1 < args.length) return args[i + 1]!;
    if (args[i]!.startsWith(name + "=")) return args[i]!.slice(name.length + 1);
  }
  return null;
}

function main(): void {
  const here = dirname(fileURLToPath(import.meta.url));
  const inputPath = argValue("--input") ?? "/input/snapshot.json";
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? argValue("--output") ?? "/output";
  const snapshot = JSON.parse(readFileSync(inputPath, "utf8")) as Snapshot;
  const floor = snapshot.floor_usd;
  const watchSet = new Set(snapshot.watchlist);
  const bySlug = new Map(snapshot.protocols.map((p) => [p.slug, p]));

  const watchlist = snapshot.watchlist
    .map((slug) => bySlug.get(slug))
    .filter((p): p is SnapshotProtocol => p !== undefined);

  const below = snapshot.protocols
    .filter((p) => isPreToken(p) && !watchSet.has(p.slug) && p.tvl_usd < floor)
    .sort((a, b) => b.tvl_usd - a.tvl_usd || (a.slug < b.slug ? -1 : 1))
    .slice(0, 186);

  const chosen = [...watchlist, ...below];
  const rows = chosen
    .map((p) => {
      const model = impliedValue(p, snapshot.as_of);
      return {
        slug: p.slug,
        name: p.name,
        category: p.category,
        chains: p.chains,
        tvl_usd: p.tvl_usd,
        change_7d: p.change_7d,
        listed_at: p.listed_at,
        token_status: "pre-token",
        watchlist: watchSet.has(p.slug),
        age_days: model.ageDays,
        sector_multiple: model.sectorMultiple,
        growth_factor: model.growthFactor,
        maturity_factor: model.maturityFactor,
        breadth_factor: model.breadthFactor,
        implied_value_usd: model.impliedValueUsd,
        farm_steps: farmSteps(p),
      };
    })
    .sort((a, b) => b.implied_value_usd - a.implied_value_usd || b.tvl_usd - a.tvl_usd || (a.slug < b.slug ? -1 : 1))
    .map((row, i) => ({ ...row, rank: i + 1 }));

  mkdirSync(outDir, { recursive: true });
  mkdirSync(join(outDir, "dashboard"), { recursive: true });
  mkdirSync(join(outDir, "screenshots"), { recursive: true });

  const board = {
    as_of: snapshot.as_of,
    floor_usd: floor,
    rows,
  };
  writeFileSync(join(outDir, "board.json"), JSON.stringify(board, null, 2) + "\n", "utf8");

  const data = { as_of: snapshot.as_of, floor_usd: floor, rows };
  writeFileSync(join(outDir, "data.js"), "window.RADAR_DATA = " + JSON.stringify(data) + ";\n", "utf8");

  cpSync(join(here, "dashboard"), join(outDir, "dashboard"), { recursive: true });
  if (existsSync(join(here, "screenshots"))) {
    cpSync(join(here, "screenshots"), join(outDir, "screenshots"), { recursive: true });
  }

  const dossier = buildDossier(outDir, { text_max_bytes: 65536 });
  writeFileSync(join(outDir, "dossier.json"), dossier);

  console.log(`board: ${rows.length} rows, watchlist ${watchlist.length}, floor ${floor}`);
  console.log(`top: ${rows[0]?.name} ${rows[0]?.implied_value_usd}`);
  console.log(`last: ${rows[rows.length - 1]?.name} ${rows[rows.length - 1]?.implied_value_usd}`);
}

main();
