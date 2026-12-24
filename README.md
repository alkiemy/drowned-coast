# Drowned Coast

Hold the lighthouse through five waves as the sea retreats. [Game design and milestones](GAME_DESIGN.md)

![A Storm Rod chains lightning across the landing on Ember Cay](docs/ember-cay.png)

## Godot 4.8

Download the Android APK, Linux game or source from [GitHub Releases](https://github.com/alkiemy/drowned-coast/releases). Android files ending in `-test.apk` use a temporary signing key. See [release instructions](GODOT.md#github-releases) for the automated build and signing options.

Open [godot/project.godot](godot/project.godot) in Godot 4.8 and press F5. On Linux x86-64, you can also run the native game from this directory.

```sh
tools/godot --headless --import
tools/godot -- --seed=123456
```

The game includes its own 3D scene, simulation, input, graphics and sound assets. The editable Blender library lives in [art/Coast.blend](art/Coast.blend). See [Godot and Blender setup](GODOT.md) for the Blender MCP tools, exports and tests.

## Web edition

The original Three.js, TypeScript and Vite edition remains available for comparison and for regenerating shared art.

Use Node 22.18+ or 24 and npm. The game needs a WebGL 2 browser. It makes no requests to game services and requires no credentials.

```sh
npm ci
npm run dev
```

Open the address Vite prints. Run `npm test` for headless simulation tests, `npm run build` for type checking and a production build, and `npm run preview` to serve the built files.

Run `npm run test:ui` to build the game and exercise mouse and touch placement, cancellation, refits, relocation and pause in headless Chromium. Set `CHROME_BIN` if Chromium is installed somewhere other than `/usr/bin/chromium`.

### Capacitor Android APK

The Capacitor 8 app bundles the game and its fonts for offline play. It supports portrait and landscape on Android 7.0 or later with an up-to-date Android System WebView and WebGL 2.

Install JDK 21, Android SDK Platform 36 and Android SDK Build Tools 35.0.0. Set `JAVA_HOME` and `ANDROID_HOME` to the JDK and SDK directories. After `npm ci`, run the following in a Unix shell.

```sh
npm run android:apk
```

The command builds the web game, syncs Capacitor and creates `android/app/build/outputs/apk/debug/app-debug.apk` with the local Android debug key. Use this APK for device testing. Store releases need a separate signing key. To update an Android Studio project after changing the game, run `npm run android:sync` and open the `android` directory.

Android Back closes a menu or cancels a selection, then pauses the game when the island is clear. Press Back from pause to minimize the app. Switching away pauses combat. Runs live in memory and end if Android stops the process.

## Play

- Drag a tower ticket onto a **+** to preview its model, price and range. Drop it to build, or release away from a platform to cancel. You can also tap the ticket and platform in either order. Tapping a selected ticket again cancels it. A cannon by the first landing and a harpoon at a bend make a useful opening.
- A skull flag marks each active landing. Select one to inspect the next wave. Raise the red **Start Wave** pennant when ready.
- The lighthouse charges one special shot per pass. A gold star marks a stored charge. The gold sweep on the compass shows the beam and the turquoise dots mark your towers. Use **Focus** on a tower to charge it immediately. During combat the speed button switches between 1× and 2×.
- Select a built tower to cycle targeting. Between waves you can also upgrade, sell for 80% of the investment, or move one tower for free.
- After each drop in sea level, choose a relic. The second landing opens on wave three, or wave two during spring tide. Letting the Admiral reach the gate costs all 20 health.
- Drag to rotate, Shift-drag or right-drag to pan, scroll to zoom and press the compass to reset. On touchscreens, pinch and move with two fingers.
- Keys 1–3 select towers, F aims Focus, Space pauses, Esc cancels or pauses, M toggles audio and H opens the guide.

## Tower refits

Select a tower between waves and open **Refit** to compare two permanent level II paths. Either costs 65 gold and raises base damage by 65%. The level III upgrade costs 110 gold, keeps the chosen path and raises base damage to 255% of level I. The foundry can cut either price by 20. Moving a tower preserves its path.

| Tower | Refit | Attack | When charged |
| --- | --- | --- | --- |
| Cannon | Bombard | High arc, 50% wider explosion | Three wide blasts |
| Cannon | Hullbreaker | 75% more direct damage, half blast radius | Three heavy hits |
| Harpoon | Twin Hooks | Second target takes 70% damage | Pull both enemies back |
| Harpoon | Keelhaul | Slow by 45% for one second | Pull twice as far |
| Storm Rod | Arc Relay | Four targets, 50% longer jumps | Up to eight targets |
| Storm Rod | Maelstrom | Shockwave around the first target | Double the radius |

Shells and harpoons do damage on impact. Lightning strikes immediately. Powder Keg doubles either cannon's blast radius. Storm Bottle adds two chain targets or 0.6 to the shockwave radius.

## Replaying an island

Select the island name beside the compass or the weather to see the chart, seed and landing schedule. The contour map shows roads, dry platforms and active landings in red. Before wave one, choose the Lamplighter for cheaper Focus, the Shipwright for more coastal damage or the Warden for repairs between waves. Fog reduces range on ordinary platforms. Storms accelerate attackers and Focus recharge.

**New run** rolls a different seed. **Replay this island** resets the watch on the same chart. Both actions are available on pause and after victory or defeat. In the web edition you can add `?seed=865765` to the game URL to play Winter Reach or `?seed=454545` for Ember Cay. The same seed reproduces the island, weather, discoveries and relic offers given the same previous picks. It does not replay combat inputs. The name alone identifies a landscape and summit layout, so use the number to share a specific run.

## Scope

Five tide levels, two roads, twelve foundations, three tower families and the Drowned Admiral. Every run draws two different landmarks from a shipwreck, sea wall, smuggler’s chest, foundry and shrine. Choose their rewards after the relic drafts before waves three and four. Open your relics to review these decisions. The ten relics have four rarities that affect how often each is offered.

Runs live in memory. Reloading starts over. On software WebGL the scenery is cached between camera and tide changes to reduce GPU work.

In the web edition, the simulation in `src/game.ts` runs independently of the renderer. The seeded chart generator in `src/island.ts` combines authored summit bends with variable coastlines, approaches and build sites. The renderer and simulation share the resulting chart. Landmark models live in `src/landmarks.ts`. Rendering and effects are in `src/view.ts`, `src/attacks.ts`, `src/land.ts`, `src/models.ts` and `src/sea.ts`. The interface and controls live in `src/main.ts`, `src/placement.ts` and `src/style.css`. The lighthouse crest in `src/crest.svg` is shared by the wordmark and browser tab. `src/art.ts` draws the instruments and tower tickets. `src/prints.ts` draws the chart, keeper portraits and relic illustrations.
