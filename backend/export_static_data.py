"""
Exports canonical Cyberpunk RED SRD reference data, default seed projects,
and crisp PWA icons into frontend/ so the serverless Offline PWA stays 100%
in sync with the Python PC backend.
Run anytime you update srd_data.py or seed_samples.py:
    python backend/export_static_data.py
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from PIL import Image, ImageDraw, ImageFont

from backend.seed_samples import build_ashes_of_the_glen, build_redline_extraction
from backend.srd_data import get_full_reference_bundle

FRONTEND_DATA = ROOT / "frontend" / "data"
FRONTEND_ICONS = ROOT / "frontend" / "icons"
FRONTEND_DATA.mkdir(parents=True, exist_ok=True)
FRONTEND_ICONS.mkdir(parents=True, exist_ok=True)


def export_bundles() -> None:
    srd = get_full_reference_bundle()
    (FRONTEND_DATA / "srd_bundle.json").write_text(
        json.dumps(srd, indent=2, ensure_ascii=False), encoding="utf-8"
    )

    seeds = [
        build_redline_extraction().model_dump(),
        build_ashes_of_the_glen().model_dump(),
    ]
    (FRONTEND_DATA / "seed_projects.json").write_text(
        json.dumps(seeds, indent=2, ensure_ascii=False), encoding="utf-8"
    )
    print(f"[OK] Exported srd_bundle.json & seed_projects.json to {FRONTEND_DATA}")


def generate_pwa_icons() -> None:
    # Crisp vector icon
    svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="76" fill="#090A0F"/>
  <polygon points="44,44 434,44 468,78 468,468 78,468 44,434" fill="#131622" stroke="#E61E2A" stroke-width="16"/>
  <polygon points="88,136 392,136 424,224 88,224" fill="#E61E2A"/>
  <text x="242" y="202" text-anchor="middle" fill="#FFFFFF" font-family="Segoe UI, Arial, sans-serif" font-weight="900" font-style="italic" font-size="78" letter-spacing="4">RED</text>
  <g stroke="#06B6D4" stroke-width="10" fill="none">
    <line x1="114" y1="286" x2="210" y2="286"/>
    <line x1="254" y1="286" x2="350" y2="286"/>
    <line x1="210" y1="286" x2="254" y2="352"/>
    <line x1="254" y1="352" x2="394" y2="352"/>
  </g>
  <rect x="88" y="260" width="52" height="52" rx="6" fill="#F59E0B"/>
  <rect x="208" y="260" width="52" height="52" rx="6" fill="#06B6D4"/>
  <rect x="348" y="260" width="52" height="52" rx="6" fill="#E61E2A"/>
  <rect x="228" y="326" width="52" height="52" rx="6" fill="#A855F7"/>
  <rect x="368" y="326" width="52" height="52" rx="6" fill="#10B981"/>
</svg>"""
    (FRONTEND_ICONS / "icon.svg").write_text(svg, encoding="utf-8")

    # Raster PNG icons (192x192 and 512x512) for iOS Apple Touch Icon & Android Manifest
    for sz in (192, 512):
        img = Image.new("RGBA", (sz, sz), (9, 10, 15, 255))
        draw = ImageDraw.Draw(img)
        pad = int(sz * 0.085)
        cut = int(sz * 0.08)
        poly = [
            (pad, pad),
            (sz - pad - cut, pad),
            (sz - pad, pad + cut),
            (sz - pad, sz - pad),
            (pad + cut, sz - pad),
            (pad, sz - pad - cut),
        ]
        draw.polygon(poly, fill=(19, 22, 34, 255), outline=(230, 30, 42, 255))
        # Thick red border strokes
        w_stroke = max(4, sz // 32)
        for i in range(len(poly)):
            draw.line([poly[i], poly[(i + 1) % len(poly)]], fill=(230, 30, 42, 255), width=w_stroke)

        # Red header ribbon
        rx1, ry1, rx2, ry2 = int(sz * 0.17), int(sz * 0.23), int(sz * 0.83), int(sz * 0.45)
        draw.polygon([(rx1, ry1), (rx2 - cut, ry1), (rx2, ry2), (rx1, ry2)], fill=(230, 30, 42, 255))

        # Bold "RED" text
        try:
            font = ImageFont.truetype("arialbd.ttf", int(sz * 0.165))
        except Exception:
            font = ImageFont.load_default()
        bbox = draw.textbbox((0, 0), "RED", font=font)
        tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
        draw.text((sz // 2 - tw // 2 - cut // 4, (ry1 + ry2) // 2 - th // 2 - sz // 40), "RED", fill=(255, 255, 255, 255), font=font)

        # Stylized Beat Chart nodes underneath
        ny1 = int(sz * 0.60)
        ny2 = int(sz * 0.75)
        n_sz = int(sz * 0.105)
        lw = max(3, sz // 60)
        xs = [int(sz * 0.22), int(sz * 0.46), int(sz * 0.72)]
        draw.line([(xs[0] + n_sz // 2, ny1), (xs[2] + n_sz // 2, ny1)], fill=(6, 182, 212, 255), width=lw)
        draw.line([(xs[1] + n_sz // 2, ny1), (xs[1] + n_sz, ny2), (xs[2] + n_sz // 2, ny2)], fill=(168, 85, 247, 255), width=lw)

        nodes = [
            (xs[0], ny1, (245, 158, 11, 255)),
            (xs[1], ny1, (6, 182, 212, 255)),
            (xs[2], ny1, (230, 30, 42, 255)),
            (xs[1] + n_sz // 2, ny2, (168, 85, 247, 255)),
            (xs[2], ny2, (16, 185, 129, 255)),
        ]
        for nx, ny, col in nodes:
            draw.rounded_rectangle([nx - n_sz // 2, ny - n_sz // 2, nx + n_sz // 2, ny + n_sz // 2], radius=max(2, sz // 64), fill=col)

        img.save(FRONTEND_ICONS / f"icon-{sz}.png")
    print(f"[OK] Generated PWA icons in {FRONTEND_ICONS}")


if __name__ == "__main__":
    export_bundles()
    generate_pwa_icons()
