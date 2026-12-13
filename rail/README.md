# 夏日鉄道 · Summer Railway

English · [简体中文](README-zh-CN.md) · [All scenes](../README.md)

Spend a summer afternoon at Shiomi, a fictional seaside station. Watch the green and white train 305 from the coast, a window seat, the carriage, the platform and the hillside. The camera switches every 24 seconds, completing a loop in two minutes. Each shot stages the train independently rather than simulating a continuous journey.

![The Shiomi coast in a 1000 × 660 browser window](docs/shiomi.webp)

## Run locally

Use Node.js 22.12+ and npm. Browsers without WebGL 2 show a compatibility notice.

```sh
npm ci
npm run dev -- --port 5174
```

Open the URL printed by Vite. Run `npm run build` to check TypeScript and build the static site in `dist/`. Serve it at the site root or use `npm run preview` locally. Fonts, models and cloud textures are local. No external API is required.

## Controls

| Action | Desktop and touch |
| --- | --- |
| Play or pause the tour | Use the bottom playback button or Space. Reduced motion starts the tour paused. Wind and waves continue when paused. |
| Change shots | Select the location at bottom left, use the arrows, or press 1–5, ← or →. |
| Look around | Drag to turn and scroll to change the field of view. |
| Fly freely | Toggle with the compass or G. Move with WASD and descend or rise with Q/E. On touch screens use the left joystick and drag to turn. There is no collision detection. |
| Adjust the scene | Use the sliders icon for time, wind, cloud cover and quality. |
| Sound and fullscreen | Use the waveform at top right or M for sound. Press F for fullscreen where supported. |
| Hide controls | Use the eye icon or H. Tap the scene or press H or Esc to restore controls. |
| Save a photo | Use the camera icon or P to download a PNG at the current render resolution without the interface. |

## Implementation

- `src/main.ts` runs the Three.js loop, manages rendering budgets and handles offscreen multisampling, bloom and colour grading. Low quality disables shadows and post-processing. Medium and high use 2× and 4× MSAA respectively. Touch devices favour low quality.
- `src/model.ts`, `src/train.ts` and `src/world.ts` instance sleepers, train parts and trees by geometry. Terrain and plants use fixed seeds. Vertex shaders animate grass and treetops. Beyond 115 scene units, mountains use every third grid point on each axis for one ninth of the triangles. Window reflections depend on the viewing angle.
- `src/air.ts` handles the GLSL sky, two moving cloud layers, sea glints, fog and light transitions. Instead of ray tracing clouds at runtime, `scripts/clouds.cpp` precomputes lighting and opacity in `public/cloud*.webp`. Mobile devices use half-resolution textures.
- `src/camera.ts` controls paths, GSAP fades and free flight. `src/ui.ts` handles pointer, touch and keyboard input and environment settings.
- `src/sound.ts` starts Web Audio after a user gesture. Filtered noise and oscillators generate wind, waves, insects, train rumble, crossing bells and music without recordings.

## Browser checks

Keep the dev server running and open a second terminal in this directory:

```sh
npx playwright install chromium
npm run check -- http://127.0.0.1:5174/
# Accelerate time in the test page to check that shot five loops back to shot one.
RAIL_TOUR=1 npm run check -- http://127.0.0.1:5174/
```

`scripts/check.mjs` checks all five shots, environment controls, sound, free flight, hiding and restoring the interface, photo downloads, the 375 × 812 portrait layout and the WebGL fallback. Review the captures in `/tmp/rail-view-*.jpg`. Headless software rendering is useful for regression checks, not GPU benchmarks. The target is 60 FPS. Lower the quality if playback stutters.
