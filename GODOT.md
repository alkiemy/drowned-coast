# Drowned Coast in Godot 4.8

Open `godot/project.godot` with Godot 4.8 stable. Wait for the editor to import the art and press F5. The island is generated on startup. Its parent nodes look empty in the scene editor. The whole runtime lives under `godot/` and works offline. Blender, Python, npm and a web server are optional authoring tools.

## Launch and play

On Linux x86-64, run from the repository root.

```sh
tools/godot --headless --import
tools/godot
tools/godot -- --seed=454545
```

The launcher checks `GODOT_BIN` or `godot` for 4.8. If needed, it downloads the official Linux x86-64 4.8 stable build and checks its SHA-256 before unpacking it in `.tools/`. It uses local editor settings, templates and caches when the corresponding XDG variables are unset. Use `tools/godot --editor` to configure that same installation. With another OS, use the editor directly or run the 4.8 executable with `--path godot`.

Pinewatch uses seed `123456`, Ember Cay uses `454545` and Winter Reach uses `865765`. A run lasts until restart or exit. The pause menu can replay the current seed.

- Tap the island name or weather to see the chart and select a keeper before the first wave.
- Drag a ticket to a dry platform and release, or tap a ticket and platform in either order. Tap a tower to change targeting, refit, sell or relocate it.
- Check the landing flags and start a wave. Use Focus to charge a tower. The speed control switches between 1× and 2×.
- Drag the sea to orbit. Use a two-finger drag or Shift-drag to pan. Pinch, scroll or use the zoom buttons. Tap the compass to reset.
- Keys 1–3 select towers. F aims Focus, H opens help, R resets the view, M mutes sound and Space pauses. Escape and Android Back cancel, close a sheet or pause.

See [the refit table](README.md#tower-refits) for attacks and beam effects.

## Edit the models through Blender MCP

The project includes a stdio MCP server for four Blender operations. Each call starts a local background Blender process. It reads a saved file, so save changes in Blender before exporting. The server has no open network port and does not attach to a running Blender UI.

Use Blender on PATH or set `BLENDER_BIN` to the executable. The scripts were tested with Blender 4.3.2, uv and Python 3.12. The uv script metadata pins the MCP SDK. The first start may download the dependencies. Run MCP clients with the repository as the working directory.

- Codex can load `.codex/config.toml` in a trusted project. If the project entry does not appear, start Codex with `tools/codex-with-blender`. Run `tools/codex-with-blender mcp get drowned-coast-blender` to check the entry.
- Other clients can use the `drowned-coast-blender` entry in `.mcp.json`. The configuration is local to this project.
- To exercise the actual MCP connection independently, run the included client.

```sh
uv run --cache-dir .tools/uv-cache --script tools/blender/client.py inspect_library
```

| Tool | What it does |
| --- | --- |
| `inspect_library` | Opens `art/Coast.blend` and reports triangle counts by object. The initial library contains 48 meshes. |
| `export_library` | Exports the saved Blender file to `godot/assets/Coast.glb`. The next Godot import picks it up. |
| `render_library` | Renders the lighthouse, jetty and cutter in a temporary studio scene to `.tools/workshop.png`. |
| `build_library` | **Replaces both the editable Blender file and GLB** from the original recipes. Back up any manual edits before rebuilding. Requires Node 22.18+ or 24 and `npm ci`. |

For regular art edits, open `art/Coast.blend`, edit the mesh, save, then run the following commands.

```sh
uv run --cache-dir .tools/uv-cache --script tools/blender/client.py export_library
tools/godot --headless --import
```

Keep object names, local origins and the vertex color attribute named `Color`. Edit geometry in Edit Mode or apply rotation and scale. Godot extracts meshes by name and places them independently of their positions on the Blender display grid. Each tower has a base by rank and a separate rotating gun by refit. Enemy feet and gull wings have separate pivots.

The cutter and jetty are built in Blender by `tools/blender/workshop.py`. The other models use painted geometry from the original game, converted by `tools/blender/source.mjs` and assembled in Blender. The GLB is included so the engine can import the art on machines without Blender.

## Native code and assets

| File in `godot/game/` | Responsibility |
| --- | --- |
| `chart.gd` | Seeded terrain, roads, platform placement, discovery locations and landings |
| `run.gd` | Fixed 60 Hz simulation, targeting, shots, tide progression, economy and rewards |
| `coast.gd` | Scene lifecycle, camera, actors, audio and the step accumulator |
| `terrain.gd`, `ocean.gdshader`, `enamel.gdshader` | Terraces, instanced scenery, Blender meshes, water and paint |
| `hud.gd`, `effects.gd` | Illustrated interface, touch and mouse input, projected lighthouse and attack effects |
| `book.gd` | Shared game data, used directly by GDScript |

After editing shared rules or SVG illustrations in the original TypeScript, use `node tools/prints.mjs` from the root to regenerate `book.gd` and the woodcuts under `godot/ui/`. The runtime does not load TypeScript. The included Alfa Slab One, Barlow and Barlow Condensed fonts have licenses alongside the font files. Short WAV effects were taken from an earlier Drowned Coast gameplay recording. Their sound differs from the web edition.

## Verification

Run the import once before the checks. The last two commands need a graphical display. They exercise the real scene with synthetic touch and mouse input, including an accelerated five-wave playthrough.

```sh
tools/godot --headless -s tests/chart_check.gd
tools/godot --headless -s tests/simulation.gd
tools/godot --audio-driver Dummy --resolution 1080x672 -s tests/play.gd -- --seed=454545
tools/godot --audio-driver Dummy --resolution 430x900 -s tests/play.gd -- --seed=454545
```

Capture a reproducible PNG of the game on a display. The capture command exits after saving. The modes `plan`, `hero`, `battle`, `low`, `refit`, `chart`, `report` and `discovery` stage different views for visual checks.

```sh
tools/godot --audio-driver Dummy --resolution 1280x800 -- --seed=454545 --mode=battle --capture="$PWD/attack.png"
```

## Export

Install the official matching Godot 4.8 stable templates using **Editor → Manage Export Templates**. For Android, set the Java SDK path, Android SDK path and a local debug keystore in **Editor Settings → Export → Android**. The cloud build used JDK 21, Android SDK Platform 36, platform-tools, command-line tools and Build Tools 36.0.0. Keep signing keys out of the repository. Both presets use the standard Godot exporter.

```sh
mkdir -p .tools/build
tools/godot --headless --export-release Linux
tools/godot --headless --export-debug Android
```

Linux produces `.tools/build/Drowned-Coast.x86_64` with embedded game data. Android produces `.tools/build/Drowned-Coast-Godot.apk` for arm64-v8a and x86_64. The Android package `com.alkiemy.drownedcoast.godot` can be installed alongside the Capacitor package. This debug APK is for testing. A store release requires a release signing key.

## GitHub releases

Run **Actions → Godot release → Run workflow** on the default branch. Leave **Publish** checked to create a release for the version in the project. Uncheck it to build and test without publishing. Workflow artifacts are available for 14 days. Published files stay on [GitHub Releases](https://github.com/alkiemy/drowned-coast/releases).

For a new version, update `config/version` in `godot/project.godot` and `version/name` in `godot/export_presets.cfg`. Increment the Android `version/code`, commit and push. You can also trigger publication by pushing a matching Git tag such as `v0.3.1`. Each version needs a new release tag. A mismatched tag fails before export.

The workflow exports the committed tree with Godot 4.8 stable. It checks the seeded charts and combat simulation, boots the Linux binary, and verifies the Android signature, alignment, architecture and game assets. It publishes both builds, a source ZIP including the Blender library and `SHA256SUMS.txt`. Download all four files into one directory and run `sha256sum -c SHA256SUMS.txt` to check them.

### Android signing

By default each run generates a temporary test certificate and publishes a **prerelease**. These APKs use the optimized Android release template. A different signing certificate prevents Android from updating an existing installation in place. Uninstalling an earlier copy removes its app data.

For consistent signing, configure all three Actions secrets in the repository before publishing a new version. Keep a secure backup of the dedicated signing key. Never commit it.

| Secret | Value |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | Base64 of the complete Android keystore |
| `ANDROID_KEY_ALIAS` | Signing key alias |
| `ANDROID_KEYSTORE_PASSWORD` | Shared keystore and private key password |

With all three secrets the workflow signs the APK with that key and publishes a regular release. An incomplete set of secrets fails the build.

### Local release check

Run `tools/release` on Linux x86-64 with JDK 21 in `JAVA_HOME` and the Android SDK in `ANDROID_HOME`. Install SDK Platform 36, Build Tools 36.0.0, platform-tools and the command-line tools. The script uses **HEAD**, so commit changes first. It downloads checksum-verified Godot templates unless `GODOT_TEMPLATE_ARCHIVE` points to a local 4.8 stable TPZ. Output goes under `.tools/releases/vX.Y.Z/`. The local script never publishes to GitHub.
