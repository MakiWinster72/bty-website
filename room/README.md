# Stillroom

English · [简体中文](README-zh-CN.md) · [All scenes](../README.md)

Open [Stillroom.html](Stillroom.html) in a modern browser to explore the apartment offline. The same experience is available as a Vite project. Use Node 22.12 or newer, run `npm ci`, then `npm run dev`.

## Exploring the studio

- Select a light point or open the **?** guide to find any of the twelve objects.
- On desktop, drag the room or use WASD or the arrow keys to enter the walkable scene. Scroll to adjust the lens. On phones, swipe across the opening view or tap **Walk** and use the thumbstick.
- Click the time to change weather and lighting. The room starts at 17:42 and advances in real time. Choose 60× or 600× to see a whole day go by faster.
- Select the speaker for synthesized ambience. Starting a record or playing a guitar chord also enables sound.
- Press **P** for photo controls, **H** to hide or restore the interface, and **Space** in photo mode to download a JPEG. On touch screens, tap the view to restore hidden controls.
- **Esc** closes a panel or returns to the wide shot. The Stillroom wordmark returns to the wide shot too.
- **2D** opens an illustrated cutaway and a measured plan. The environment, journal, desktop notes and selected record are shared between views. They save in local browser storage when available. Use the journal download button to keep a separate copy.

## Rendering

The opening and close-ups composite generated daylight, golden-hour and night images in Canvas 2D. Free walking uses a separate Three.js scene with procedurally modeled furniture, animated fabric, lights, shadows and a depth-based camera shader. The two views differ in fine detail and light response. The illustrated view works without WebGL 2.

## Building and checking changes

- `npm run build` type-checks the TypeScript and builds the static site in `dist/`.
- `npm run portable` refreshes the self-contained Stillroom.html after changes.
- Install Chromium with `npx playwright install chromium` before running the browser tests. Set `CHROMIUM_PATH` to use a local Chromium binary instead.
- `npm test` builds and checks environment settings, object actions, photo export, persistence and mobile layouts. After building, `node tests/ui.mjs` checks control placement, `node tests/render.mjs` captures camera views, `node tests/optics.mjs` checks movement and depth of field, and `node tests/portable.mjs` checks the offline file. Screenshots go to the stillroom-tests folder in the OS temporary directory.
