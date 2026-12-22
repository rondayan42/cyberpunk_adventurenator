// Built-In Cyberpunk RED Illustrated Art Catalog & Animated Cyberdeck HUD SVG Widgets

export const HERO_ART = {
  nightcity: "./img/hero_nightcity.webp",
  liveTable: "./img/hero_live_table.webp",
  firefight: "./img/hero_firefight.webp",
  netrun: "./img/hero_netrun.webp",
};

export const COVER_GALLERY = [
  { id: "redline", label: "Harbor Extraction", url: "./img/cover_redline.webp" },
  { id: "glen", label: "Street Bar / Glen", url: "./img/cover_glen.webp" },
  { id: "badlands", label: "Badlands Highway", url: "./img/cover_badlands.webp" },
  { id: "nightcity", label: "Night City 2045", url: "./img/hero_nightcity.webp" },
  { id: "firefight", label: "Alley Firefight", url: "./img/hero_firefight.webp" },
  { id: "netrun", label: "NET Black ICE", url: "./img/hero_netrun.webp" },
];

export const PORTRAIT_GALLERY = [
  { id: "solo", label: "Cyber-Solo", url: "./img/portrait_solo.webp" },
  { id: "netrunner", label: "Netrunner", url: "./img/portrait_netrunner.webp" },
  { id: "fixer", label: "Street Fixer", url: "./img/portrait_fixer.webp" },
  { id: "corp", label: "Corp / Commander", url: "./img/portrait_corp.webp" },
];

export function getDefaultPortrait(role = "", tier = "") {
  const r = `${role} ${tier}`.toLowerCase();
  if (r.includes("netrunner")) return "./img/portrait_netrunner.webp";
  if (r.includes("fixer") || r.includes("rocker") || r.includes("media") || r.includes("contact")) return "./img/portrait_fixer.webp";
  if (r.includes("exec") || r.includes("corp") || r.includes("security") || r.includes("lawman") || r.includes("medtech") || r.includes("officer")) return "./img/portrait_corp.webp";
  return "./img/portrait_solo.webp";
}

export function renderEkgSvg(state = "healthy") {
  const col = state === "critical" ? "#E61E2A" : state === "wounded" ? "#F59E0B" : "#06B6D4";
  const speed = state === "critical" ? "1.1s" : state === "wounded" ? "1.7s" : "2.4s";
  return `
    <svg class="ekg-svg" viewBox="0 0 220 34" width="160" height="26" aria-hidden="true">
      <path class="ekg-bg" d="M0 18 L220 18" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>
      <path class="ekg-line" style="stroke:${col};animation-duration:${speed};"
        d="M0 18 L34 18 L42 18 L48 6 L54 30 L61 12 L68 18 L112 18 L120 18 L126 5 L133 31 L140 13 L147 18 L220 18"
        fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`;
}

export function renderReadinessRingSvg(pct = 0, size = 62) {
  const r = 24;
  const circ = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, pct));
  const offset = circ - (clamped / 100) * circ;
  const col = clamped >= 85 ? "#10B981" : clamped >= 55 ? "#F59E0B" : "#E61E2A";
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 60 60" class="hud-ring">
      <circle cx="30" cy="30" r="${r}" fill="none" stroke="rgba(255,255,255,0.09)" stroke-width="5"/>
      <circle cx="30" cy="30" r="${r}" fill="none" stroke="${col}" stroke-width="5"
        stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}"
        stroke-linecap="butt" transform="rotate(-90 30 30)"/>
      <text x="30" y="34" text-anchor="middle" fill="#FFFFFF" font-family="Consolas, monospace" font-size="12" font-weight="900">${clamped}%</text>
    </svg>`;
}
