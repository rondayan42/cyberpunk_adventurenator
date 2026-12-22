// Automatic Cyberpunk RED PDF Adventure Maker + Pre-Flight Readiness Audit
// Supports BOTH PC Python Playwright Headless PDF AND Serverless Phone/Browser Print-to-PDF!

import { api } from "./api.js";
import { HERO_ART, renderReadinessRingSvg } from "./art_catalog.js";
import { escHtml, store, toast } from "./state.js";

export async function renderPdfStudioView(container) {
  const p = store.project;
  if (!p) return;
  const opts = p.pdf_options;
  const offline = api.isOffline();

  container.innerHTML = `
    <div class="hero-banner" style="background-image:url('${p.cover_image || HERO_ART.nightcity}');">
      <div class="hero-banner-inner">
        <div>
          <div class="kicker">11 // FINALIZE, AUDIT &amp; AUTOMATIC PDF BOOK MAKER</div>
          <h1>PDF Maker &amp; Readiness Audit</h1>
          <div class="view-sub" style="color:var(--ink-soft);">
            ${offline
              ? "Offline / Mobile Mode: Preview the typeset book and tap Print / Save as PDF (uses iOS Safari / Android Chrome native vector PDF) or download a standalone HTML book."
              : "PC Server Mode: Audit your adventure, preview live, and compile a publication-grade PDF automatically via Playwright Chromium (saved to exports/)."}
          </div>
        </div>
        <div class="btn-row">
          <button class="btn btn-ghost btn-sm" id="pdf-export-md">⬇ Markdown</button>
          <button class="btn btn-ghost btn-sm" id="pdf-export-json">⬇ Backup JSON</button>
          <button class="btn btn-ghost btn-sm" id="pdf-export-html">⬇ HTML Book</button>
          <button class="btn btn-cyan btn-sm" id="pdf-refresh-preview">↻ Preview</button>
          <button class="btn btn-primary" id="pdf-generate-btn">${offline ? "⎙ Print / Save as PDF" : "⎙ Generate & Download PDF"}</button>
        </div>
      </div>
    </div>

    <div class="pdf-layout">
      <!-- LEFT: AUDIT + EXPORT SETTINGS -->
      <div class="pdf-controls">
        ${offline ? `
        <div class="panel panel-cyan" style="padding:10px 12px;font-size:12px;">
          <strong style="color:var(--cyan);">📱 PHONE / SERVERLESS PDF TIP</strong>
          <div style="color:var(--ink-soft);margin-top:4px;">
            Tap <strong>Print / Save as PDF</strong>:<br>
            • <strong>Android:</strong> Select <em>Save as PDF</em> as printer.<br>
            • <strong>iPhone/iPad:</strong> Pinch out on the print preview → tap Share → <em>Save to Files</em>.<br>
            • Want to sync back to your PC? Tap <strong>⬇ Backup JSON</strong> and import it on desktop!
          </div>
        </div>` : ""}

        <div class="panel panel-accent" id="pdf-audit-box">
          <div class="panel-title"><span>Adventure Readiness Audit</span></div>
          <div style="color:var(--muted);font-size:12px;">Running pre-flight audit...</div>
        </div>

        <div class="panel">
          <div class="panel-title"><span>Book Style &amp; Packet Mode</span></div>
          <div class="field">
            <label>Output Packet Mode</label>
            <select data-pdf="packet_mode">
              <option value="full_book" ${opts.packet_mode === "full_book" ? "selected" : ""}>Complete GM Adventure Book + Handouts</option>
              <option value="player_handouts" ${opts.packet_mode === "player_handouts" ? "selected" : ""}>Player Handouts Only (Zero GM Spoilers!)</option>
              <option value="gm_runbook" ${opts.packet_mode === "gm_runbook" ? "selected" : ""}>GM Compact Table Runbook</option>
            </select>
          </div>
          <div class="grid-2" style="gap:8px;">
            <div class="field">
              <label>Visual Theme</label>
              <select data-pdf="theme">
                <option value="official_red" ${opts.theme === "official_red" ? "selected" : ""}>Official RED Book</option>
                <option value="noir_dark" ${opts.theme === "noir_dark" ? "selected" : ""}>Noir Dark (Digital/VTT)</option>
                <option value="print_friendly" ${opts.theme === "print_friendly" ? "selected" : ""}>Low-Ink Print Friendly</option>
              </select>
            </div>
            <div class="field">
              <label>Page Size</label>
              <select data-pdf="page_size">
                <option value="Letter" ${opts.page_size === "Letter" ? "selected" : ""}>US Letter</option>
                <option value="A4" ${opts.page_size === "A4" ? "selected" : ""}>A4 International</option>
              </select>
            </div>
          </div>
          <div class="field">
            <label>Procedural Cover Motif (When No Custom Cover Uploaded)</label>
            <select data-pdf="cover_motif">
              <option value="skyline" ${opts.cover_motif === "skyline" ? "selected" : ""}>Night City Red Skyline</option>
              <option value="circuit" ${opts.cover_motif === "circuit" ? "selected" : ""}>Cyberdeck Circuitry</option>
              <option value="crosshair" ${opts.cover_motif === "crosshair" ? "selected" : ""}>Targeting Crosshair</option>
              <option value="netgrid" ${opts.cover_motif === "netgrid" ? "selected" : ""}>NET Architecture Grid</option>
            </select>
          </div>

          <div class="panel-title" style="margin-top:12px;"><span>Included Sections</span></div>
          <div style="display:flex;flex-direction:column;gap:6px;font-size:12.5px;">
            ${[
              ["two_column_scenes", "Two-Column R. Talsorian Book Layout"],
              ["include_cover", "Full-Bleed Cover Page"],
              ["include_toc", "Table of Contents"],
              ["include_overview", "Overview, GM Truth & Lifepath Hooks"],
              ["include_factions_clocks", "Factions & Vector Countdown Clocks"],
              ["include_beat_charts", "Vector SVG Beat Chart Flowcharts"],
              ["include_scenes", "Scene-by-Scene Script & Read-Alouds"],
              ["include_locations", "Locations & Tactical Maps"],
              ["include_npcs", "NPC Statblocks (Corebook & 3-Goon)"],
              ["include_encounters", "Combat Encounters & Random Tables"],
              ["include_net_architectures", "NET Architecture Elevator SVGs & ICE"],
              ["include_rewards", "Rewards, Loot, IP & Sequel Hooks"],
              ["include_handouts", "Tear-Out Screamsheets & Player Props"],
              ["include_gm_reference_appendix", "Corebook DV & Range Table Appendix"],
            ].map(([k, lbl]) => `
              <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
                <input type="checkbox" data-pdf-bool="${k}" ${opts[k] ? "checked" : ""} style="width:auto;" />
                <span>${lbl}</span>
              </label>
            `).join("")}
          </div>
        </div>
      </div>

      <!-- RIGHT: LIVE TYPESET PREVIEW -->
      <div class="pdf-preview-wrap">
        <div style="background:var(--bg-elev);border-bottom:1px solid var(--border);padding:8px 12px;display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:11px;">
          <span>LIVE TYPESET BOOK PREVIEW</span>
          <span id="pdf-status-lbl" style="color:var(--cyan);">Loading preview...</span>
        </div>
        <iframe id="pdf-preview-frame" class="pdf-preview-iframe"></iframe>
      </div>
    </div>
  `;

  async function refreshPreviewAndAudit() {
    const status = container.querySelector("#pdf-status-lbl");
    const frame = container.querySelector("#pdf-preview-frame");
    try {
      await store.saveNow(false);
      if (status) status.textContent = "Rendering preview...";
      const [audit, html] = await Promise.all([
        api.auditProject(p.id, p),
        api.previewHtml(p, p.pdf_options),
      ]);

      const auditBox = container.querySelector("#pdf-audit-box");
      if (auditBox) {
        auditBox.innerHTML = `
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:8px;">
            ${renderReadinessRingSvg(audit.score, 64)}
            <div>
              <div style="font-weight:900;font-size:13px;text-transform:uppercase;">Readiness Score (${audit.passed}/${audit.total})</div>
              <div style="font-family:var(--font-mono);font-size:11px;color:var(--cyan);margin-top:2px;">
                ${audit.total_beats} Total Beats · Est. ${audit.estimated_hours} hrs
              </div>
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:4px;font-size:11.5px;">
            ${audit.checks.map((c) => `
              <div style="display:flex;gap:6px;align-items:flex-start;">
                <span style="color:${c.passed ? "var(--green)" : "var(--amber)"};font-weight:900;">${c.passed ? "✓" : "!"}</span>
                <div><strong>${escHtml(c.name)}</strong> — <span style="color:var(--muted);">${escHtml(c.detail)}</span></div>
              </div>
            `).join("")}
          </div>
          ${audit.beat_issues.length ? `
            <div style="margin-top:8px;padding-top:8px;border-top:1px solid var(--border);font-size:11px;color:#FCD34D;">
              ${audit.beat_issues.slice(0, 4).map((i) => `<div>⚠ ${escHtml(i.message)}</div>`).join("")}
            </div>` : ""}
        `;
      }

      if (frame) frame.srcdoc = html;
      if (status) status.textContent = "Preview up to date";
    } catch (err) {
      if (status) status.textContent = `Error: ${err.message}`;
    }
  }

  container.querySelectorAll("[data-pdf]").forEach((el) => {
    el.addEventListener("change", () => {
      opts[el.dataset.pdf] = el.value;
      store.markDirty();
      refreshPreviewAndAudit();
    });
  });

  container.querySelectorAll("[data-pdf-bool]").forEach((el) => {
    el.addEventListener("change", () => {
      opts[el.dataset.pdfBool] = el.checked;
      store.markDirty();
      refreshPreviewAndAudit();
    });
  });

  container.querySelector("#pdf-refresh-preview")?.addEventListener("click", refreshPreviewAndAudit);

  container.querySelector("#pdf-generate-btn")?.addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    const origTxt = btn.textContent;
    btn.disabled = true;
    btn.textContent = offline ? "◌ Opening Print Dialog..." : "◌ Compiling Cyberpunk RED PDF...";
    try {
      await store.saveNow(false);
      const res = await api.exportPdf(p, p.pdf_options);
      if (res.printed) {
        toast("Opened print dialog — choose 'Save as PDF' for crisp vector output!", "ok");
      } else {
        const url = URL.createObjectURL(res.blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = res.filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
        toast(`PDF generated & saved to exports/${res.filename}!`, "ok");
      }
    } catch (err) {
      toast(`PDF generation failed: ${err.message}`, "err");
    } finally {
      btn.disabled = false;
      btn.textContent = origTxt;
    }
  });

  container.querySelector("#pdf-export-html")?.addEventListener("click", async () => {
    await store.saveNow(false);
    await api.downloadHtmlBook(p, p.pdf_options);
    toast("Downloaded self-contained HTML adventure book!", "ok");
  });

  container.querySelector("#pdf-export-md")?.addEventListener("click", async () => {
    await store.saveNow(false);
    api.exportMarkdown(p);
  });

  container.querySelector("#pdf-export-json")?.addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(p, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${p.id}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
    toast("Downloaded full Adventure JSON backup!", "ok");
  });

  refreshPreviewAndAudit();
}
