# BTY Website

English · [简体中文](README-zh-CN.md)

**GPT-6.3 Astra** generated each of these three interactive scenes in a single response. All three use Three.js, TypeScript and Vite.

## [Amaya](cyber/README.md)

Fly through a rainy port. Click the jellyfish in Tide Market for a harbour bulletin, then look for six hidden signals.

[![Tide Market on a rainy night in Amaya](cyber/screenshots/tide-market.jpg)](cyber/README.md)

## [Summer Railway](rail/README.md)

Watch train 305 pass through Shiomi from five viewpoints, or press **G** to fly along the coast.

[![The Shiomi coast in Summer Railway](rail/docs/shiomi.webp)](rail/README.md)

## [Stillroom](room/README.md)

Explore twelve objects in a studio apartment. Change the weather, play a record or photograph the room at sunset.

[![The apartment interior in Stillroom](room/public/room.webp)](room/README.md)

Open [Stillroom.html](room/Stillroom.html) in a browser from a local checkout to explore offline without installing dependencies.

## Run a scene

Use Node.js 22.12+ and npm. Each directory has its own dependencies and lockfile. Run these commands from the repository root, replacing `cyber` with `rail` or `room` as needed.

```sh
cd cyber
npm ci
npm run dev
```

Open the URL printed by Vite. The 3D views require WebGL 2. Stillroom also has an illustrated view that works without it.

## Build and preview

From the same scene directory:

```sh
npm run build
npm run preview
```

The build checks TypeScript and writes a static site to that scene’s `dist/`. Serve each build at the root of its own site. See the scene guides above for controls and browser tests.
