"""
Cyberpunk RED Adventurenator — FastAPI Backend Server.
Serves the REST API, static frontend Studio, uploaded image assets, SVG generators,
and the Automatic Cyberpunk RED PDF Book Maker.
"""

from __future__ import annotations

import base64
from pathlib import Path
from typing import Any, Dict, Optional

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, JSONResponse, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from backend.models import AdventureProject, PdfOptions
from backend.pdf_generator import generate_adventure_pdf, render_adventure_html
from backend.seed_samples import ensure_seed_projects
from backend.srd_data import (
    calculate_net_architecture_cost,
    generate_random_gig_seed,
    generate_random_net_architecture,
    get_full_reference_bundle,
)
from backend.storage import (
    ASSETS_DIR,
    EXPORTS_DIR,
    create_project_from_template,
    delete_project,
    duplicate_project,
    list_projects,
    load_project,
    save_project,
    save_uploaded_asset,
)
from backend.svg_renderer import render_beat_chart_svg, render_net_architecture_svg
from backend.validator import audit_adventure_readiness

ROOT_DIR = Path(__file__).resolve().parent.parent
FRONTEND_DIR = ROOT_DIR / "frontend"

app = FastAPI(title="Cyberpunk RED Adventurenator Studio", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def _on_startup() -> None:
    ensure_seed_projects()


# ---------------------------------------------------------------------------
# Reference & Generators API
# ---------------------------------------------------------------------------

@app.get("/api/reference")
def api_reference() -> Dict[str, Any]:
    return get_full_reference_bundle()


@app.get("/api/generators/gig-seed")
def api_generate_gig_seed() -> Dict[str, str]:
    return generate_random_gig_seed()


@app.get("/api/generators/net-architecture")
def api_generate_net_arch(
    difficulty: str = Query("Standard"),
    floors: Optional[int] = Query(None),
) -> Dict[str, Any]:
    arch = generate_random_net_architecture(difficulty=difficulty, floor_count=floors)
    arch["cost"] = calculate_net_architecture_cost(arch)
    return arch


@app.post("/api/calculators/net-cost")
def api_net_cost(payload: Dict[str, Any]) -> Dict[str, Any]:
    return calculate_net_architecture_cost(payload)


# ---------------------------------------------------------------------------
# Projects CRUD API
# ---------------------------------------------------------------------------

class CreateProjectRequest(BaseModel):
    title: str = "New Night City Gig"
    template_key: str = "oneshot_caper"
    adventure_format: Optional[str] = None
    author: str = "Gamemaster"
    primary_district: str = "Watson Development"
    primary_zone: str = "Rebuilding Urban Center"


@app.get("/api/projects")
def api_list_projects() -> Dict[str, Any]:
    return {"projects": list_projects()}


@app.post("/api/projects")
def api_create_project(req: CreateProjectRequest) -> Dict[str, Any]:
    proj = create_project_from_template(
        title=req.title,
        template_key=req.template_key,
        adventure_format=req.adventure_format,
        author=req.author,
        primary_district=req.primary_district,
        primary_zone=req.primary_zone,
    )
    return proj.model_dump()


@app.post("/api/projects/import")
def api_import_project(payload: Dict[str, Any]) -> Dict[str, Any]:
    try:
        proj = AdventureProject.model_validate(payload)
        saved = save_project(proj)
        return saved.model_dump()
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid adventure JSON: {e}")


@app.get("/api/projects/{project_id}")
def api_get_project(project_id: str) -> Dict[str, Any]:
    proj = load_project(project_id)
    if not proj:
        raise HTTPException(status_code=404, detail="Project not found")
    return proj.model_dump()


@app.put("/api/projects/{project_id}")
def api_save_project(project_id: str, project: AdventureProject) -> Dict[str, Any]:
    project.id = project_id
    saved = save_project(project)
    return saved.model_dump()


@app.delete("/api/projects/{project_id}")
def api_delete_project(project_id: str) -> Dict[str, Any]:
    ok = delete_project(project_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Project not found")
    return {"deleted": True, "id": project_id}


@app.post("/api/projects/{project_id}/duplicate")
def api_duplicate_project(project_id: str) -> Dict[str, Any]:
    dup = duplicate_project(project_id)
    if not dup:
        raise HTTPException(status_code=404, detail="Project not found")
    return dup.model_dump()


@app.get("/api/projects/{project_id}/audit")
def api_audit_project(project_id: str) -> Dict[str, Any]:
    proj = load_project(project_id)
    if not proj:
        raise HTTPException(status_code=404, detail="Project not found")
    return audit_adventure_readiness(proj)


# ---------------------------------------------------------------------------
# SVG, HTML Preview & Automatic PDF Maker API
# ---------------------------------------------------------------------------

@app.get("/api/projects/{project_id}/beat-chart.svg")
def api_beat_chart_svg(
    project_id: str,
    episode_id: Optional[str] = Query(None),
    theme: str = Query("official_red"),
) -> Response:
    proj = load_project(project_id)
    if not proj:
        raise HTTPException(status_code=404, detail="Project not found")
    chart = proj.campaign_beat_chart
    if episode_id and episode_id != "campaign":
        ep = next((e for e in proj.episodes if e.id == episode_id), None)
        if not ep:
            raise HTTPException(status_code=404, detail="Episode not found")
        chart = ep.beat_chart
    elif proj.episodes and episode_id != "campaign":
        chart = proj.episodes[0].beat_chart
    svg = render_beat_chart_svg(chart, theme=theme)
    return Response(content=svg, media_type="image/svg+xml")


@app.get("/api/projects/{project_id}/net/{net_id}.svg")
def api_net_svg(project_id: str, net_id: str, theme: str = Query("noir_dark")) -> Response:
    proj = load_project(project_id)
    if not proj:
        raise HTTPException(status_code=404, detail="Project not found")
    net = next((n for n in proj.net_architectures if n.id == net_id), None)
    if not net:
        raise HTTPException(status_code=404, detail="NET Architecture not found")
    return Response(content=render_net_architecture_svg(net, theme=theme), media_type="image/svg+xml")


@app.post("/api/projects/{project_id}/preview-html", response_class=HTMLResponse)
def api_preview_html(project_id: str, options: Optional[PdfOptions] = None) -> HTMLResponse:
    proj = load_project(project_id)
    if not proj:
        raise HTTPException(status_code=404, detail="Project not found")
    html_out = render_adventure_html(proj, options)
    return HTMLResponse(content=html_out)


@app.post("/api/projects/{project_id}/export-pdf")
def api_export_pdf(project_id: str, options: Optional[PdfOptions] = None) -> Response:
    proj = load_project(project_id)
    if not proj:
        raise HTTPException(status_code=404, detail="Project not found")
    try:
        pdf_bytes, filename = generate_adventure_pdf(proj, options, save_to_exports=True)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"PDF generation failed: {e}")

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"',
            "X-Saved-Filename": filename,
        },
    )


@app.get("/api/projects/{project_id}/export-markdown")
def api_export_markdown(project_id: str) -> Response:
    proj = load_project(project_id)
    if not proj:
        raise HTTPException(status_code=404, detail="Project not found")
    lines = [
        f"# {proj.title}",
        f"*{proj.subtitle}*",
        "",
        f"- **Format:** {proj.adventure_format}",
        f"- **District:** {proj.primary_district} ({proj.primary_zone})",
        f"- **Party Size:** {proj.party_size} · **Team:** {proj.team_archetype}",
        f"- **Pay Tier:** {proj.rewards.job_tier} ({proj.rewards.base_payout_per_pc}eb/PC)",
        "",
        "## Background (Player Pitch)",
        proj.player_pitch,
        "",
        "## The Rest of the Story (GM Only)",
        proj.rest_of_the_story,
        "",
    ]
    for ep in proj.episodes:
        lines.append(f"## Episode {ep.number}: {ep.title}")
        lines.append(ep.synopsis)
        lines.append("")
        for idx, b in enumerate(ep.beat_chart.nodes, start=1):
            lines.append(f"### Beat #{idx} [{b.type.upper()} — {b.subtype}] {b.title} ({b.duration_minutes}m)")
            if b.read_aloud:
                lines.append(f"> **Read Aloud:** {b.read_aloud}")
                lines.append("")
            if b.gm_notes:
                lines.append(b.gm_notes)
                lines.append("")
            if b.fail_forward:
                lines.append(f"**Losing the Beat:** {b.fail_forward}")
                lines.append("")
    md_text = "\n".join(lines)
    return Response(
        content=md_text,
        media_type="text/markdown; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{proj.id}.md"'},
    )


# ---------------------------------------------------------------------------
# Image Asset Uploads (Covers, Maps, Portraits, Handouts)
# ---------------------------------------------------------------------------

class AssetUploadRequest(BaseModel):
    filename: str = "upload.png"
    data_base64: str


@app.post("/api/assets/upload")
def api_upload_asset(req: AssetUploadRequest) -> JSONResponse:
    raw_b64 = req.data_base64
    if "," in raw_b64 and raw_b64.startswith("data:"):
        raw_b64 = raw_b64.split(",", 1)[1]
    try:
        content = base64.b64decode(raw_b64)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid base64 image payload")
    if len(content) > 15 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File too large (max 15MB)")
    try:
        url = save_uploaded_asset(req.filename or "upload.png", content)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    return JSONResponse({"url": url})


# ---------------------------------------------------------------------------
# Static Mounts (Assets, Exports, Frontend SPA)
# ---------------------------------------------------------------------------

app.mount("/assets", StaticFiles(directory=str(ASSETS_DIR)), name="assets")
app.mount("/exports", StaticFiles(directory=str(EXPORTS_DIR)), name="exports")
if FRONTEND_DIR.exists():
    app.mount("/", StaticFiles(directory=str(FRONTEND_DIR), html=True), name="frontend")
