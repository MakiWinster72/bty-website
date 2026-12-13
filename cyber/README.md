# Amaya

English · [简体中文](README-zh-CN.md) · [All scenes](../README.md)

Amaya is a rainy port built around a tidal power and water reclamation network. The floating jellyfish in Tide Market is the harbour gauge. Click it to receive a short bulletin. Six signals are hidden across the four viewpoints.

![Amaya's Tide Market](screenshots/tide-market.jpg)

## Run locally

Use Node.js 22.12 or newer and a WebGL 2 browser. Run `npm ci`, then `npm run dev`. Open the URL Vite prints. The client uses no remote services. Audio starts when the speaker button is pressed.

Use `npm run build` to generate the production site in `dist/` and `npm run preview` to serve it from the web root.

## Explore

| Action | Desktop |
| --- | --- |
| Look around | Drag |
| Travel | W A S D |
| Rise or descend | E or Q |
| Speed up | Hold Shift |
| Jump between districts | Left or right arrow |
| Return to the selected viewpoint | R |
| Receive a bulletin | Click a landmark or press F for the selected district |
| Photograph without interface | P |
| Hide or show controls | H |

On touch screens drag on the left to move and the right to turn. The two arrows at the right control altitude. Double tap to toggle the interface. The settings menu includes photography, rain, night and dawn lighting, and rendering quality. The district name identifies the selected starting point. All four viewpoints share the same space.

## Rendering and verification

The scene combines deterministic instanced architecture, individual animated meshes, procedurally drawn sign textures and spatial Web Audio. The road shader distorts a mirrored camera pass with noise and rain ripples. A four-level bloom pass blends highlights before the final tone curve. Auto adjusts resolution using a rolling frame budget. Eco lowers pixel count and reuses alternate reflection frames while stationary.

Run `npx playwright install chromium` once if Chromium is missing. Run `npm test` to type-check, build and exercise the production site in headless Chromium. The tests replace the six images in `screenshots/`. They use software WebGL where needed. Timing and crowd positions vary by machine.

The project includes a subset of Noto Sans CJK JP Bold for the signs. Its SIL Open Font License is in [public/Noto-LICENSE.txt](public/Noto-LICENSE.txt).
