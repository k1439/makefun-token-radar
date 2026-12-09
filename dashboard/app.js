// Token Launch Radar dashboard: renders the board written by main.ts.
// All data comes from window.RADAR_DATA (data.js beside this page); the
// page makes no network request. The detail dialog recomputes a row's
// implied value in the page, from the same formula as the program.
(function () {
  "use strict";
  var data = window.RADAR_DATA || { as_of: "", floor_usd: 0, rows: [] };
  var rows = data.rows || [];
  var state = { q: "", category: "", chain: "", watchlist: false, tab: "pre", sort: "rank", dir: 1 };

  function money(n) {
    if (n === null || n === undefined) return "-";
    if (n >= 1000000000) return "$" + (n / 1000000000).toFixed(2) + "B";
    if (n >= 1000000) return "$" + (n / 1000000).toFixed(1) + "M";
    if (n >= 1000) return "$" + Math.round(n / 1000) + "k";
    return "$" + String(Math.round(n));
  }
  function pct(n) {
    if (n === null || n === undefined) return "-";
    return (n > 0 ? "+" : "") + n.toFixed(1) + "%";
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function sectorMultiple(category) {
    if (category === "Lending") return 0.34;
    if (category === "CDP") return 0.3;
    if (category === "Derivatives") return 0.28;
    if (category === "Risk Curators") return 0.26;
    if (category === "Yield" || category === "Yield Aggregator") return 0.24;
    if (category === "Onchain Capital Allocator") return 0.24;
    if (category === "Dexs") return 0.22;
    if (category === "RWA") return 0.2;
    if (category === "Liquid Staking" || category === "Liquid Restaking" || category === "Restaked BTC") return 0.16;
    if (category === "CEX") return 0.15;
    if (category === "Bridge" || category === "Canonical Bridge") return 0.14;
    return 0.22;
  }
  function ageDays(listed, asOf) {
    if (!listed || !asOf) return 0;
    var d = Math.floor((Date.parse(asOf + "T00:00:00Z") - Date.parse(listed + "T00:00:00Z")) / 86400000);
    return d > 0 ? d : 0;
  }
  function recompute(row) {
    var change = row.change_7d === null ? 0 : Math.max(-80, Math.min(200, row.change_7d));
    var growth = 1 + (change / 100) * 0.7;
    var days = ageDays(row.listed_at, data.as_of);
    var maturity = 0.55 + (Math.min(days, 1460) / 1460) * 0.45;
    var breadth = 1 + 0.04 * Math.min(Math.max((row.chains || []).length - 1, 0), 4);
    var sector = sectorMultiple(row.category);
    return { sector: sector, growth: growth, maturity: maturity, breadth: breadth, days: days, value: Math.max(1, Math.round(row.tvl_usd * sector * growth * maturity * breadth)) };
  }

  var meta = document.getElementById("meta");
  meta.textContent = rows.length + " protocols  |  Snapshot " + data.as_of + "  |  Floor " + money(data.floor_usd);

  var catSel = document.getElementById("category");
  var chainSel = document.getElementById("chain");
  var cats = [], chains = [];
  rows.forEach(function (r) {
    if (r.category && cats.indexOf(r.category) < 0) cats.push(r.category);
    (r.chains || []).forEach(function (c) { if (chains.indexOf(c) < 0) chains.push(c); });
  });
  cats.sort().forEach(function (c) { var o = document.createElement("option"); o.value = c; o.textContent = c; catSel.appendChild(o); });
  chains.sort().forEach(function (c) { var o = document.createElement("option"); o.value = c; o.textContent = c; chainSel.appendChild(o); });

  var tbody = document.getElementById("rows");
  var countEl = document.getElementById("count");
  var emptyEl = document.getElementById("empty");
  var dialog = document.getElementById("detail");
  var detailBody = document.getElementById("detail-body");

  function filtered() {
    var q = state.q.toLowerCase();
    return rows.filter(function (r) {
      if (state.tab === "pre" && r.token_status !== "pre-token") return false;
      if (state.tab === "live" && r.token_status === "pre-token") return false;
      if (state.watchlist && !r.watchlist) return false;
      if (state.category && r.category !== state.category) return false;
      if (state.chain && (r.chains || []).indexOf(state.chain) < 0) return false;
      if (q && (r.name + " " + r.slug).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
  }
  function sorted(list) {
    var key = state.sort;
    return list.slice().sort(function (a, b) {
      var av = a[key], bv = b[key];
      if (av === null || av === undefined) av = "";
      if (bv === null || bv === undefined) bv = "";
      var cmp = typeof av === "number" && typeof bv === "number" ? av - bv : String(av).localeCompare(String(bv));
      return cmp * state.dir;
    });
  }
  function render() {
    var list = sorted(filtered());
    countEl.textContent = list.length + " of " + rows.length + " protocols shown";
    emptyEl.hidden = list.length > 0;
    tbody.innerHTML = list.map(function (r) {
      return "<tr><td class=\"num\">" + r.rank + "</td><td><span class=\"name\">" + esc(r.name) + "</span>" + (r.watchlist ? "<span class=\"badge\">Watchlist</span>" : "") + "<br><span class=\"slug\">" + esc(r.slug) + "</span></td><td>" + esc(r.category || "-") + "</td><td class=\"num\">" + money(r.tvl_usd) + "</td><td class=\"num\">" + pct(r.change_7d) + "</td><td class=\"num\">" + money(r.implied_value_usd) + "</td><td><button type=\"button\" class=\"rowbtn\" data-slug=\"" + esc(r.slug) + "\">Details</button></td></tr>";
    }).join("");
  }
  tbody.addEventListener("click", function (ev) {
    var btn = ev.target.closest ? ev.target.closest("button[data-slug]") : null;
    if (!btn) return;
    var row = rows.find(function (r) { return r.slug === btn.getAttribute("data-slug"); });
    if (!row) return;
    var m = recompute(row);
    var steps = (row.farm_steps || []).map(function (s, i) { return "<li><strong>Step " + (i + 1) + ".</strong> " + esc(s) + "</li>"; }).join("");
    detailBody.innerHTML = "<h2>" + esc(row.name) + "</h2><p>" + esc(row.slug) + "  |  " + esc(row.category || "-") + "  |  Chains: " + esc((row.chains || []).join(", ")) + "</p><div class=\"grid\"><div>Rank</div><div>#" + row.rank + "</div><div>TVL</div><div>" + money(row.tvl_usd) + "</div><div>7-day change</div><div>" + pct(row.change_7d) + "</div><div>Listed</div><div>" + esc(row.listed_at || "-") + " (" + m.days + " days)</div><div>Token status</div><div>Records no token</div></div><p class=\"formula\">Implied value recomputed here: " + money(row.tvl_usd) + " &times; " + m.sector + " (sector) &times; " + m.growth.toFixed(3) + " (growth) &times; " + m.maturity.toFixed(3) + " (maturity) &times; " + m.breadth.toFixed(2) + " (breadth) = <strong>" + money(m.value) + "</strong>. Board value: " + money(row.implied_value_usd) + ".</p><h3>Farm plan</h3><ol>" + steps + "</ol>";
    if (typeof dialog.showModal === "function") dialog.showModal();
  });

  document.getElementById("search").addEventListener("input", function (e) { state.q = e.target.value; render(); });
  catSel.addEventListener("change", function (e) { state.category = e.target.value; render(); });
  chainSel.addEventListener("change", function (e) { state.chain = e.target.value; render(); });
  document.getElementById("watchlist").addEventListener("change", function (e) { state.watchlist = e.target.checked; render(); });
  document.getElementById("tab-pre").addEventListener("click", function () { state.tab = "pre"; document.getElementById("tab-pre").classList.add("active"); document.getElementById("tab-live").classList.remove("active"); render(); });
  document.getElementById("tab-live").addEventListener("click", function () { state.tab = "live"; document.getElementById("tab-live").classList.add("active"); document.getElementById("tab-pre").classList.remove("active"); render(); });
  document.querySelectorAll("th button[data-sort]").forEach(function (b) {
    b.addEventListener("click", function () {
      var key = b.getAttribute("data-sort");
      if (state.sort === key) state.dir = -state.dir; else { state.sort = key; state.dir = key === "name" || key === "category" ? 1 : -1; }
      render();
    });
  });
  render();
})();
