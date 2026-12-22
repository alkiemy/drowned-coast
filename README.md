# Drowned Coast

A browser-based roguelike tower defense built with Three.js, TypeScript and Vite. Hold the lighthouse through five waves as the sea retreats. [Game design and milestones](GAME_DESIGN.md)

## Run locally

Use Node 22.18+ or 24 and npm. The game needs a WebGL 2 browser. It makes no requests to game services and requires no credentials.

```sh
npm ci
npm run dev
```

Open the address Vite prints. Run `npm test` for headless simulation tests, `npm run build` for type checking and a production build, and `npm run preview` to serve the built files.

## Play

- Pick a tower and click **+**, or select a foundation first. A cannon at the western landing and a harpoon on the bend make a useful opening.
- The skull marks a landing. Select it to inspect the next wave. Press **Start Wave** when ready.
- The lighthouse charges one special shot per pass. Use **Focus** on a tower to charge it immediately. During combat the speed button switches between 1× and 2×.
- Select a built tower to cycle targeting. Between waves you can also upgrade, sell for 80% of the investment, or move one tower for free.
- After each drop in sea level, choose a relic. Watch the east road from wave three onward. Letting the Admiral reach the gate costs all 20 health.
- Drag to rotate, Shift-drag or right-drag to pan, scroll to zoom and press the compass to reset. On touchscreens, pinch and move with two fingers.
- Keys 1–3 select towers, F aims Focus, Space pauses, Esc cancels or pauses, M toggles audio and H opens the guide.

## Scope

One authored island, five tide levels, two roads, twelve foundations, three tower families, ten relics, two discovery choices and a final boss. Runs live in memory. Reloading starts over. On software WebGL the scenery is cached between camera and tide changes to reduce GPU work.

The simulation in `src/game.ts` runs independently of the renderer. Road geometry, platform positions and heights live in `src/island.ts`. Rendering and effects are in `src/view.ts`, `src/land.ts`, `src/models.ts` and `src/sea.ts`. The interface and controls are in `src/main.ts`, `src/art.ts` and `src/style.css`.
