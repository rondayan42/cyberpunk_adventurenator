// Slide-Over Corebook GM Quick Reference Screen & Random Inspiration Generators

import { api } from "./api.js";
import { escHtml, store } from "./state.js";

let activeTab = "dvs";

export function initReferenceDrawer() {
  const drawer = document.getElementById("ref-drawer");
  const openBtn = document.getElementById("btn-ref-drawer");
  const closeBtn = document.getElementById("btn-close-ref");

  openBtn?.addEventListener("click", () => {
    drawer.classList.toggle("hidden");
    if (!drawer.classList.contains("hidden")) renderRefDrawer();
  });
  closeBtn?.addEventListener("click", () => drawer.classList.add("hidden"));
}

export function renderRefDrawer() {
  const srd = store.srd;
  if (!srd) return;
  const tabsHost = document.getElementById("ref-drawer-tabs");
  const body = document.getElementById("ref-drawer-body");

  const tabs = [
    ["dvs", "DVs & Range"],
    ["beats", "Beat Rules"],
    ["ice", "Black ICE & Demons"],
    ["zones", "Night City & Gangs"],
    ["economy", "Pay, Prices & IP"],
    ["gen", "⚡ Generators"],
  ];

  tabsHost.innerHTML = tabs
    .map(([k, l]) => `<button class="ref-tab ${activeTab === k ? "active" : ""}" data-rtab="${k}">${l}</button>`)
    .join("");
  tabsHost.querySelectorAll("[data-rtab]").forEach((b) => {
    b.addEventListener("click", () => {
      activeTab = b.dataset.rtab;
      renderRefDrawer();
    });
  });

  if (activeTab === "dvs") {
    body.innerHTML = `
      <div class="panel-title"><span>Skill Check DVs (STAT + Skill + 1d10)</span></div>
      <table class="data-table" style="margin-bottom:16px;">
        <thead><tr><th>Level</th><th>DV</th><th>Example</th></tr></thead>
        <tbody>${srd.skill_dvs.map((r) => `<tr><td><strong>${r.label}</strong></td><td><strong style="color:var(--red);">${r.dv}</strong></td><td>${escHtml(r.example)}</td></tr>`).join("")}</tbody>
      </table>
      <div class="panel-title"><span>Ranged Weapon DV Table (Meters/Yards)</span></div>
      <table class="data-table">
        <thead><tr><th>Weapon</th><th>0-6</th><th>7-12</th><th>13-25</th><th>26-50</th><th>51-100</th><th>101-200</th></tr></thead>
        <tbody>${srd.range_dvs.map((r) => `<tr><td><strong>${r.weapon}</strong></td><td>${r.r0_6}</td><td>${r.r7_12}</td><td>${r.r13_25}</td><td>${r.r26_50}</td><td>${r.r51_100}</td><td>${r.r101_200}</td></tr>`).join("")}</tbody>
      </table>
    `;
  } else if (activeTab === "beats") {
    body.innerHTML = `
      <div class="panel" style="background:var(--bg-card);font-size:12px;">
        <strong style="color:var(--red);">BEAT CHART GOLDEN RULES (Corebook p. 395)</strong>
        <ol style="margin:6px 0 0 18px;padding:0;">
          <li>Always begin with a <strong>Hook</strong>.</li>
          <li>Always end with a <strong>Climax → Resolution</strong>.</li>
          <li>Alternate <strong>Developments</strong> and <strong>Cliffhangers</strong>.</li>
          <li><strong>1 Beat ≈ 30 minutes</strong> of table play.</li>
          <li>Encounter Math: <strong>1 Mook = 1 PC, 1 Lt = 2 PCs, 1 Mini-Boss = 3 PCs</strong>.</li>
        </ol>
      </div>
      ${Object.entries(srd.beat_types).map(([k, v]) => `
        <div style="margin-bottom:12px;">
          <div style="font-weight:800;color:${v.color};text-transform:uppercase;font-size:12px;margin-bottom:4px;">▶ ${v.label}</div>
          <div style="font-size:11px;color:var(--muted);margin-bottom:5px;">${escHtml(v.rule)}</div>
          ${v.subtypes.map((s) => `<div style="font-size:11.5px;margin-bottom:3px;"><strong>${escHtml(s.name)}:</strong> <span style="color:var(--ink-soft);">${escHtml(s.desc)}</span></div>`).join("")}
        </div>
      `).join("")}
    `;
  } else if (activeTab === "ice") {
    body.innerHTML = `
      <div class="panel-title"><span>Demons (p. 212)</span></div>
      <table class="data-table" style="margin-bottom:14px;">
        <thead><tr><th>Demon</th><th>REZ</th><th>Intf</th><th>NET Act</th><th>CN</th><th>Cost</th></tr></thead>
        <tbody>${Object.entries(srd.demons).filter(([k]) => k !== "None").map(([k, d]) => `<tr><td><strong>${k}</strong></td><td>${d.rez}</td><td>${d.interface}</td><td>${d.net_actions}</td><td>${d.combat_number}</td><td>${d.cost}eb</td></tr>`).join("")}</tbody>
      </table>
      <div class="panel-title"><span>Black ICE Programs (p. 206–207)</span></div>
      <table class="data-table">
        <thead><tr><th>Program</th><th>P/S/A/D</th><th>REZ</th><th>Effect</th></tr></thead>
        <tbody>${Object.entries(srd.black_ice).map(([k, d]) => `<tr><td><strong>${k}</strong><br><span style="font-size:10px;color:var(--muted);">${d.class}</span></td><td style="font-family:var(--font-mono);">${d.per}/${d.spd}/${d.atk}/${d.def}</td><td><strong>${d.rez}</strong></td><td>${escHtml(d.effect)}</td></tr>`).join("")}</tbody>
      </table>
    `;
  } else if (activeTab === "zones") {
    body.innerHTML = `
      <div class="panel-title"><span>Night City Zones &amp; Threat Ratings (p. 295)</span></div>
      ${srd.night_city_zones.map((z) => `
        <div class="panel" style="padding:9px;margin-bottom:8px;background:var(--bg-card);">
          <div style="display:flex;justify-content:space-between;"><strong>${escHtml(z.zone)}</strong><span class="badge badge-red">${z.threat}</span></div>
          <div style="font-size:11.5px;color:var(--ink-soft);margin:4px 0;">${escHtml(z.desc)}</div>
          <div style="font-family:var(--font-mono);font-size:10.5px;color:var(--cyan);">${z.districts.join(" · ")}</div>
        </div>
      `).join("")}
      <div class="panel-title"><span>Major Gangs of Night City (p. 308)</span></div>
      ${srd.night_city_gangs.map((g) => `<div style="margin-bottom:6px;font-size:12px;"><strong style="color:var(--red);">${escHtml(g.name)}</strong> (${escHtml(g.type)}): ${escHtml(g.vibe)}</div>`).join("")}
    `;
  } else if (activeTab === "economy") {
    body.innerHTML = `
      <div class="panel-title"><span>Job Payout Benchmarks (p. 381)</span></div>
      <table class="data-table" style="margin-bottom:14px;">
        <thead><tr><th>Tier</th><th>Pay / PC</th><th>Risk Profile</th></tr></thead>
        <tbody>${srd.job_payouts.map((j) => `<tr><td><strong>${j.tier}</strong></td><td><strong style="color:var(--green);">${j.pay_eb}eb</strong></td><td>${escHtml(j.desc)}</td></tr>`).join("")}</tbody>
      </table>
      <div class="panel-title"><span>Price Categories (p. 385)</span></div>
      <table class="data-table" style="margin-bottom:14px;">
        <thead><tr><th>Category</th><th>Market Price</th></tr></thead>
        <tbody>${srd.price_categories.map((c) => `<tr><td>${c.cat}</td><td><strong>${c.price}</strong></td></tr>`).join("")}</tbody>
      </table>
      <div class="panel-title"><span>Improvement Points Award Scale (p. 410)</span></div>
      <table class="data-table">
        <thead><tr><th>IP</th><th>Group Success</th></tr></thead>
        <tbody>${srd.playstyle_ip.map((ip) => `<tr><td><strong style="color:var(--cyan);">${ip.ip} IP</strong></td><td>${escHtml(ip.group)}</td></tr>`).join("")}</tbody>
      </table>
    `;
  } else {
    body.innerHTML = `
      <div class="panel" style="background:var(--bg-card);">
        <div class="panel-title"><span>Instant Night City Gig &amp; Twist Generator</span></div>
        <button class="btn btn-primary btn-block" id="ref-roll-gig">⚡ Roll Random Gig Seed</button>
        <div id="ref-gig-out" style="margin-top:12px;font-size:12.5px;">Click above to roll a Client, Objective, District, Faction, Twist, and Random Street Encounter!</div>
      </div>
    `;
    body.querySelector("#ref-roll-gig").addEventListener("click", async () => {
      const s = await api.generateGigSeed();
      body.querySelector("#ref-gig-out").innerHTML = `
        <div style="display:flex;flex-direction:column;gap:6px;">
          <div><strong style="color:var(--red);">CLIENT:</strong> ${escHtml(s.client)}</div>
          <div><strong style="color:var(--cyan);">OBJECTIVE:</strong> ${escHtml(s.objective)}</div>
          <div><strong style="color:var(--amber);">DISTRICT:</strong> ${escHtml(s.district)} (${escHtml(s.zone)} — ${escHtml(s.threat_rating)})</div>
          <div><strong style="color:var(--purple);">FACTION:</strong> ${escHtml(s.faction_involved)}</div>
          <div><strong style="color:var(--red);">TWIST:</strong> ${escHtml(s.twist)}</div>
          <div style="border-top:1px solid var(--border);padding-top:6px;"><strong>STREET ENCOUNTER:</strong> ${escHtml(s.street_encounter)}</div>
        </div>
      `;
    });
  }
}
