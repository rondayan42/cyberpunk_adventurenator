"""
Automatic Cyberpunk RED Adventure PDF Maker.
Renders our Jinja2 book template with embedded crisp Vector SVGs (Beat Charts,
NET Architectures, Clocks, Procedural Cover) and compiles to publication-grade PDF
using Playwright Headless Chromium.
"""

from __future__ import annotations

import base64
import html as html_lib
import mimetypes
import re
from pathlib import Path
from typing import Dict, List, Optional, Tuple

from jinja2 import Environment, FileSystemLoader, select_autoescape
from markupsafe import Markup

from backend.models import AdventureProject, PdfOptions
from backend.srd_data import BLACK_ICE_CATALOG, calculate_net_architecture_cost, get_full_reference_bundle
from backend.storage import ASSETS_DIR, EXPORTS_DIR, ROOT_DIR
from backend.svg_renderer import (
    render_beat_chart_svg,
    render_clock_svg,
    render_cover_art_svg,
    render_net_architecture_svg,
)
from backend.validator import evaluate_encounter_balance

TEMPLATES_DIR = Path(__file__).resolve().parent / "templates"


def _render_inline_md(value: str) -> Markup:
    """Safe inline Markdown renderer (**bold**, *italic*, `code`, newlines) for PDF copy."""
    if not value:
        return Markup("")
    escaped = html_lib.escape(str(value))
    escaped = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", escaped)
    escaped = re.sub(r"\*(.+?)\*", r"<em>\1</em>", escaped)
    escaped = re.sub(r"`(.+?)`", r'<code style="font-family:Consolas,monospace;font-size:8.4pt;">\1</code>', escaped)
    escaped = escaped.replace("\n", "<br>")
    return Markup(escaped)


_jinja = Environment(
    loader=FileSystemLoader(str(TEMPLATES_DIR)),
    autoescape=select_autoescape(["html", "xml"]),
)
_jinja.filters["md"] = _render_inline_md

_FORMAT_LABELS = {
    "oneshot_screamsheet": "SCREAMSHEET ONE-SHOT",
    "multi_session_gig": "MULTI-SESSION GIG",
    "mini_campaign": "MINI-CAMPAIGN ARC",
    "full_campaign": "CAMPAIGN SOURCEBOOK",
    "sandbox_district": "NIGHT CITY SANDBOX",
}


def _asset_to_data_uri(asset_url: str) -> Optional[str]:
    if not asset_url:
        return None
    if asset_url.startswith("data:"):
        return asset_url
    path = None
    if asset_url.startswith("/assets/"):
        path = ASSETS_DIR / asset_url.replace("/assets/", "", 1)
    elif asset_url.startswith("./img/") or asset_url.startswith("/img/"):
        fname = asset_url.replace("./img/", "", 1).replace("/img/", "", 1)
        path = ROOT_DIR / "frontend" / "img" / fname
    if path and path.exists() and path.is_file():
        mime, _ = mimetypes.guess_type(str(path))
        if not mime and path.suffix.lower() == ".webp":
            mime = "image/webp"
        mime = mime or "image/png"
        b64 = base64.b64encode(path.read_bytes()).decode("ascii")
        return f"data:{mime};base64,{b64}"
    return None


def render_adventure_html(project: AdventureProject, options: Optional[PdfOptions] = None) -> str:
    opts = options or project.pdf_options
    theme = opts.theme

    # Precompute SVGs & lookup maps
    campaign_chart_svg = render_beat_chart_svg(project.campaign_beat_chart, theme=theme)
    episode_chart_svgs: Dict[str, str] = {}
    episode_hours: Dict[str, float] = {}
    total_minutes = 0

    npc_by_id = {n.id: n.name for n in project.npcs}
    loc_by_id = {l.id: l.name for l in project.locations}
    net_by_id = {n.id: n.name for n in project.net_architectures}
    enc_by_id = {e.id: e.name for e in project.encounters}
    hnd_by_id = {h.id: h.title for h in project.handouts}
    clk_by_id = {c.id: c.name for c in project.clocks}

    beat_links: Dict[str, List[str]] = {}
    for ep in project.episodes:
        episode_chart_svgs[ep.id] = render_beat_chart_svg(ep.beat_chart, theme=theme)
        mins = sum(n.duration_minutes for n in ep.beat_chart.nodes)
        total_minutes += mins
        episode_hours[ep.id] = round(mins / 60.0, 1)
        for node in ep.beat_chart.nodes:
            pills: List[str] = []
            for nid in node.linked_npc_ids:
                if nid in npc_by_id:
                    pills.append(f"NPC: {npc_by_id[nid]}")
            for lid in node.linked_location_ids:
                if lid in loc_by_id:
                    pills.append(f"LOC: {loc_by_id[lid]}")
            for xid in node.linked_net_ids:
                if xid in net_by_id:
                    pills.append(f"NET: {net_by_id[xid]}")
            for eid in node.linked_encounter_ids:
                if eid in enc_by_id:
                    pills.append(f"FNF: {enc_by_id[eid]}")
            for hid in node.linked_handout_ids:
                if hid in hnd_by_id:
                    pills.append(f"HANDOUT: {hnd_by_id[hid]}")
            for cid in node.linked_clock_ids:
                if cid in clk_by_id:
                    pills.append(f"CLOCK: {clk_by_id[cid]}")
            beat_links[node.id] = pills

    net_svgs: Dict[str, str] = {}
    net_costs: Dict[str, Dict] = {}
    net_used_ice: Dict[str, Dict] = {}
    for net in project.net_architectures:
        net_svgs[net.id] = render_net_architecture_svg(net, theme=theme)
        net_costs[net.id] = calculate_net_architecture_cost(net.model_dump())
        used = {}
        for fl in net.floors:
            for ice in fl.black_ice:
                if ice in BLACK_ICE_CATALOG:
                    used[ice] = BLACK_ICE_CATALOG[ice]
        net_used_ice[net.id] = used

    clock_svgs = {clk.id: render_clock_svg(clk, size=68, theme=theme) for clk in project.clocks}
    encounter_balances = {enc.id: evaluate_encounter_balance(enc, project.party_size) for enc in project.encounters}

    # Embed uploaded & built-in assets as data URIs so HTML preview & PDF work 100% self-contained
    asset_uris: Dict[str, str] = {}
    for loc in project.locations:
        uri = _asset_to_data_uri(loc.map_image)
        if uri:
            asset_uris[loc.map_image] = uri
    for npc in project.npcs:
        uri = _asset_to_data_uri(npc.portrait_image)
        if uri:
            asset_uris[npc.portrait_image] = uri
    for hnd in project.handouts:
        uri = _asset_to_data_uri(hnd.image_url)
        if uri:
            asset_uris[hnd.image_url] = uri

    cover_image_data_uri = _asset_to_data_uri(project.cover_image)
    cover_svg = render_cover_art_svg(opts.cover_motif)

    tpl = _jinja.get_template("adventure_pdf.html")
    return tpl.render(
        project=project,
        options=opts,
        format_label=_FORMAT_LABELS.get(project.adventure_format, "ADVENTURE MODULE"),
        estimated_hours=round(total_minutes / 60.0, 1),
        campaign_chart_svg=campaign_chart_svg,
        episode_chart_svgs=episode_chart_svgs,
        episode_hours=episode_hours,
        beat_links=beat_links,
        net_svgs=net_svgs,
        net_costs=net_costs,
        net_used_ice=net_used_ice,
        clock_svgs=clock_svgs,
        encounter_balances=encounter_balances,
        asset_uris=asset_uris,
        cover_image_data_uri=cover_image_data_uri,
        cover_svg=cover_svg,
        srd=get_full_reference_bundle(),
    )


def generate_adventure_pdf(
    project: AdventureProject,
    options: Optional[PdfOptions] = None,
    save_to_exports: bool = True,
) -> Tuple[bytes, str]:
    """Renders HTML and compiles to crisp print PDF via Playwright Headless Chromium."""
    opts = options or project.pdf_options
    html_str = render_adventure_html(project, opts)

    from playwright.sync_api import sync_playwright

    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page()
        page.set_content(html_str, wait_until="load")
        pdf_bytes = page.pdf(
            format=opts.page_size,
            print_background=True,
            prefer_css_page_size=True,
            display_header_footer=False,
        )
        browser.close()

    slug = re.sub(r"[^a-zA-Z0-9]+", "_", project.title.strip()).strip("_").lower() or "cyberpunk_adventure"
    suffix = ""
    if opts.packet_mode == "player_handouts":
        suffix = "_player_handouts"
    elif opts.packet_mode == "gm_runbook":
        suffix = "_gm_runbook"
    filename = f"{slug}{suffix}.pdf"

    if save_to_exports:
        (EXPORTS_DIR / filename).write_bytes(pdf_bytes)

    return pdf_bytes, filename
