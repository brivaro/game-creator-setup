# CREDITS & LEGAL PROVENANCE — Summer Tide (`SummerTide`)

> Keep this file updated before any public demo, itch.io upload, or Steam build.

## Engine & Runtime
- **Godot Engine 4.8-stable** (Standard Edition, GDScript) — MIT License.
- **Jolt Physics** (integrated in Godot 4.6+) — MIT License.

## Third-Party Assets (CC0 / OFL / MIT)
| Asset / Pack | Author | License | Source | Used In | Notes |
|---|---|---|---|---|---|
| Modular Japanese Kit (19 GLBs) | Original (Blender 5.3.1, `tools/blender/build_modular_kit.py`) | Original | In-house | Ch. 1–5 | Joined meshes, fictional signage, zero real trademarks |
| Display / Diary Font — `Shippori Mincho` (Medium & Bold) | FONTDASU / Fontworks | SIL OFL 1.1 (`assets/fonts/ShipporiMincho-OFL.txt`) | Google Fonts | Titles / Diary / Chapter HUD | Bundled locally with license |
| Body / HUD / Subtitle Font — `Noto Sans` (Variable) | Google | SIL OFL 1.1 (`assets/fonts/NotoSans-OFL.txt`) | Google Fonts | Buttons / HUD / Subtitles | Full ES accents & EN support, bundled locally |
| Coastal Audio Suite (5 buses, 3-variant footsteps, ambience & piano motif) | Original procedural synthesis (`src/core/audio_manager.gd`) | Original | In-house | Ch. 1–5 | Zero external dependencies; ready for CC0 WAV/OGG drop-in |

## Steamworks Section 3 — AI Content Disclosure
- **Development-time code/docs assistance:** Internal only (not player-facing; not required for disclosure under Steam rules, documented here for transparency).
- **Pre-Generated AI Audio (Deferred / Optional post-v1):** v1 ships with **text and subtitles only** (no AI audio). If protagonist VO (ES / EN) is later generated with local AI, the exact model, version, and commercial license MUST be verified and recorded here and declared on Steam prior to release.
- **Live-Generated AI Content:** None. The game makes zero runtime AI/API calls.

## Fictionalization Policy
All railway lines, station names (e.g., *Shiokaze Line*, *Umishima Station*, *Shioya Pier*), vending machine beverages, and street signage are 100% fictional and inspired aesthetically by coastal rural Japan.
