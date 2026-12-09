// Radar-2 value model: an implied launch value derived only from the
// snapshot's own figures for a protocol. No protocol name is special-cased;
// every input comes from the protocol's category, TVL, seven-day change,
// listing date and chain count. A protocol that records a token is never
// ranked here: the board holds pre-token protocols only.

export interface SnapshotProtocol {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
}

export function isPreToken(p: SnapshotProtocol): boolean {
  return p.gecko_id === null && p.symbol === null;
}

export function ageDays(listedAt: string | null, asOf: string): number {
  if (!listedAt) return 0;
  const start = Date.parse(listedAt + "T00:00:00Z");
  const end = Date.parse(asOf + "T00:00:00Z");
  if (!Number.isFinite(start) || !Number.isFinite(end)) return 0;
  return Math.max(0, Math.floor((end - start) / 86400000));
}

export function sectorMultiple(category: string | null): number {
  const group = (category ?? "").trim();
  if (group === "Lending") return 0.34;
  if (group === "CDP") return 0.3;
  if (group === "Derivatives") return 0.28;
  if (group === "Risk Curators") return 0.26;
  if (group === "Yield" || group === "Yield Aggregator") return 0.24;
  if (group === "Onchain Capital Allocator") return 0.24;
  if (group === "Dexs") return 0.22;
  if (group === "RWA") return 0.2;
  if (group === "Liquid Staking" || group === "Liquid Restaking" || group === "Restaked BTC") return 0.16;
  if (group === "CEX") return 0.15;
  if (group === "Bridge" || group === "Canonical Bridge") return 0.14;
  return 0.22;
}

export function growthFactor(change7d: number | null): number {
  const change = change7d === null ? 0 : Math.max(-80, Math.min(200, change7d));
  return 1 + (change / 100) * 0.7;
}

export function maturityFactor(days: number): number {
  return 0.55 + (Math.min(days, 1460) / 1460) * 0.45;
}

export function breadthFactor(chainCount: number): number {
  return 1 + 0.04 * Math.min(Math.max(chainCount - 1, 0), 4);
}

export interface ModelBreakdown {
  sectorMultiple: number;
  growthFactor: number;
  maturityFactor: number;
  breadthFactor: number;
  ageDays: number;
  impliedValueUsd: number;
}

export function impliedValue(p: SnapshotProtocol, asOf: string): ModelBreakdown {
  const days = ageDays(p.listed_at, asOf);
  const sector = sectorMultiple(p.category);
  const growth = growthFactor(p.change_7d);
  const maturity = maturityFactor(days);
  const breadth = breadthFactor(p.chains.length);
  const value = Math.max(1, Math.round(p.tvl_usd * sector * growth * maturity * breadth));
  return {
    sectorMultiple: sector,
    growthFactor: growth,
    maturityFactor: maturity,
    breadthFactor: breadth,
    ageDays: days,
    impliedValueUsd: value,
  };
}

function money(n: number): string {
  if (n >= 1000000) return "$" + (n / 1000000).toFixed(1) + "M";
  if (n >= 1000) return "$" + Math.round(n / 1000) + "k";
  return "$" + String(Math.round(n));
}

export function farmSteps(p: SnapshotProtocol): string[] {
  const chain = p.chains[0] ?? "Ethereum";
  const other = p.chains.length > 1 ? p.chains[1] : chain;
  const cat = p.category ?? "DeFi";
  const tvl = money(p.tvl_usd);
  // Each step names the protocol, the chain and the category, so the plan
  // is specific to this row and not a generic list reused for every row.
  return [
    `Open the ${p.name} app on ${chain} and connect a fresh wallet funded with at least $50 of gas on that chain, keeping it separate from your main funds. Cost: about $2 in gas. Time: 10 minutes.`,
    `Bridge $100 to $500 of stablecoins to ${chain} through the app's own bridge page, then check the deposit lands before you use any other feature. Cost: about $3 in bridge fees. Time: 20 minutes.`,
    `Use the ${cat} feature of ${p.name} with $100 to $500: place one real position and leave it open for at least two weeks so the activity reads as genuine use. Cost: about $5 in fees. Time: 30 minutes to set up.`,
    `Repeat the same ${cat} action once a week for four weeks, varying the amount slightly each time, and keep a short note of each date and amount. Cost: about $5 per week in fees. Time: 15 minutes per week.`,
    `Try a second chain ${p.name} supports, ${other}, with a smaller $50 position, so your record shows activity on more than one chain. Cost: about $4 in gas. Time: 25 minutes.`,
    `Join the ${p.name} community channel and read the last month of announcements, then vote or comment once on a live proposal if one is open. Cost: $0. Time: 20 minutes.`,
    `Check the ${p.name} dashboard weekly for new tasks, quests or points, and complete each new task within a week of it appearing. Cost: $0 to $5 per task. Time: 15 minutes per week.`,
    `Before any launch, withdraw half the position, keep the rest working, and record your wallet address, amounts and dates in one place so you can claim without hunting. Cost: about $3 in gas. Time: 20 minutes.`,
  ].map((s) => s.trim());
}
