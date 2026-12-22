# Drowned Coast

A single-player roguelike tower defense about protecting the last light on a drowned island. At high tide, the keeper can walk the whole coast in a minute. Each retreat of the sea reveals another piece of the old world and another way for the drowned to come home.

This is the design target. See [README](README.md) for what the prototype supports. Numbers are playtest defaults.

## The decisions that matter

1. **Read the island.** Each drop in sea level exposes a useful site and a threat. A long new approach might also open a shortcut behind a favorite battery.
2. **Build around the beam.** A row of cannons on one bearing fires a devastating volley. Spread them out and the player gets a steadier defense.
3. **Choose how to expand.** Defend the busy road at the summit or spend gold on a distant, powerful position. Show routes and landings before asking for a commitment.
4. **Give each run an identity.** Combine three-way relic drafts with decisions about what to salvage or restore. Let the player see upcoming terrain through shallow water.
5. **Allow spectacular combinations.** A second beam, quick rotations and chaining lightning should be able to overwhelm an entire wave. Preserve readable hit feedback even when that happens.

## One watch

Start with 20 lighthouse health, 150 gold and a few dry foundations. In planning time the sea is calm and enemies wait. Inspect the incoming roster, landing markers and roads. Build, set targeting, upgrade, sell or move towers. Start the wave explicitly. During combat, aim Focus and adjust speed or pause. A leak costs health according to the enemy. Zero health ends the run immediately.

After the last enemy, collect the wave purse. Let the player watch the ocean fall one level, then choose one of three different relics. Resolve any discovery and survey the new routes before the next wave. Survive the fifth wave to win. Restart with a fresh draft pool.

### First island

| Wave | Water | Opportunity | Danger |
| --- | --- | --- | --- |
| 1 | High tide | Central foundations cover the winding road | Drowned approach the southwest landing |
| 2 | Falling tide | A forward position covers the extended road | Runners can slip through a slow battery |
| 3 | Half tide | Recover the wreck | A second road reaches the summit from the east |
| 4 | Ebb tide | Decide the fate of the old sea wall | Both shores send armored escorts |
| 5 | Low tide | Outer foundations allow an early attack | The Drowned Admiral advances with reinforcements |

Keep the route network authored. Ordinary enemies follow roads, and designated structures can modify specific segments. Foundations never block movement. Preview changes before confirming. Later experiments could include cliff climbers, flyers and burrowers. Store positions, unlock levels and road connections as data so future islands can use the same rules.

### Defenses

| Tower | Role | On entering the beam |
| --- | --- | --- |
| Cannon | Slow shells with splash damage | Triple barrage |
| Harpoon | Fast single-target damage | Pull the target back along the road |
| Storm Rod | Chain lightning between nearby enemies | Double chain count |

An illuminated tower stores one special shot until it has a target. Extra passes cannot stack charges. Focus aims the light at a position, spends energy, then returns to rotation. Energy recharges during combat. Prevent repeated activations from holding a beam still. Elevated platforms extend range. Priorities are first, last, strongest, weakest and closest. Compare remaining road length for enemies on different routes.

Gold pays for building and upgrading. Keep one free relocation per planning phase and return 80% of investment on sale, rounded down. Preserve upgrades on relocation. Only test crew limits if gold and available sites fail to make expansion a real tradeoff.

### Run variety

Use ten distinct relics in the first pool. Mix optical changes, tower specializations, status effects and economic choices. Show owned bonuses and their exact effects. Two authored discoveries should ask the player to choose between immediate relief and a lasting strategic advantage. A wreck could yield gold or a stronger lens. Restoring the sea wall could divert attackers instead of salvaging its stone for repairs.

## Art and sound

Build a miniature coastal diorama with an elevated, rotatable camera. Give the lighthouse a recognizable red-and-ivory silhouette, railings, glowing windows and a warm beam. Frame it with windswept pines, broken rock, bright turf and pale winding paths. Animate white foam on turquoise shallows fading into an inky blue sea. Keep build sites, occupied towers and landings readable at low tide and on a phone. Use brass, navy and old chart lettering for controls. Reserve coral for danger and warm gold for actions. Use surf, bells and distinct weapon sounds with a mute control.

## Milestones and playtest gates

1. **Living island.** Inspect all five water levels, camera controls, hidden foundations, roads and rotating light. Can a new player spot the next landing and a useful platform?
2. **First defense.** Build all three towers, survive a wave, and deliberately lose one. Can the player identify when a tower charges and what it does?
3. **Five-wave slice.** Finish one handcrafted island with three ordinary enemy types, one boss, ten relics, two discoveries, focus, tower management, pause and double speed. Test restarts, route choices and overlapping beam effects.
4. **Balance pass.** Record build locations, leaks, spare gold, Focus use and completion rates. Compare a summit defense with a coastal one. If the summit always wins, improve early interception before adding currencies. If early waves play themselves, test a tighter opening purse.
5. **Further runs.** Try modular island layouts, optional objectives, specialized keepers and tower branches. Favor horizontal unlocks. Revisit crew, weather, curses, ships, fusion and an optional rising-tide finale only after the basic loop holds up.

Open questions for playtests include how long a wave should last, whether elevated sites dominate, and whether players prefer aiming the light or managing towers during combat.
