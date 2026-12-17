# Grajcar Homes LLC

Minimal, immersive, responsive website for **Grajcar Homes LLC** — a custom home Design + Build studio on Colorado's Front Range.

Seeded with **13 project photographs** spanning in-house 3D CAD massing, foundation work, winter timber framing, and finished exterior and interior architecture.

## Run locally

```sh
npm install
npm run dev        # http://127.0.0.1:4012
npm run build      # outputs ./dist
npm run preview    # serve ./dist on http://127.0.0.1:4012
```

## Deploy to Cloudflare (Workers Static Assets)

Configured via `wrangler.jsonc` (`name: "grajcar-homes"`, `assets.directory: "./dist"`):
- **Build command:** `npm run build`
- **Deploy command:** `npx wrangler deploy`

## Curated album photos (`public/images/work/`)

| File | Dimensions | Placement |
| --- | --- | --- |
| `hero.jpg` | 2400×1346 | Full-screen golden-hour aerial foothills hero |
| `front-elevation.jpg` | 2400×1350 | Featured 01 — Completed stucco & limestone facade |
| `kitchen.jpg` | 2400×1350 | Featured 02 — Custom kitchen, marble counters & plaster hood |
| `great-room.jpg` | 2400×1350 | Featured 03 — Floor-to-ceiling limestone hearth & great room |
| `staircase.jpg` | 1800×2400 | Gallery 01 — White oak staircase & iron balustrade |
| `primary-bath.jpg` | 1800×2400 | Gallery 02 — Primary bath, marble shower & soaking tub |
| `foundation-sunrise.jpg` | 1800×2400 | Gallery 03 — Poured concrete foundation at sunrise |
| `vaulted-trusses.jpg` | 2400×1800 | Gallery 04 — Exposed vaulted timber roof trusses |
| `snow-framing.jpg` | 2400×1800 | Gallery 05 — Two-story framed shell & boulder wall in snow |
| `crane-trusses.jpg` | 2400×1800 | Gallery 06 — Crane hoisting roof trusses |
| `foundation-pour.jpg` | 2400×1800 | Gallery 07 — Foundation & structural pier forms |
| `cad-massing.jpg` | 1600×801 | Gallery 08 — In-house 3D SketchUp architectural model |
| `wall-framing.jpg` | 2400×1800 | Full-bleed craft & framing quote band |

## Adding more photos

1. Drop originals into `photos-inbox/`.
2. Run `npm run photos` (auto-rotates EXIF portrait orientation, caps long edge at 2400px, exports 82% JPEG into `public/images/work/`).
