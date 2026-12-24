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

Drag tickets to dry foundations or tap a ticket and foundation in either order. Start with 20 lighthouse health, 150 gold and a few dry foundations. In planning time the sea is calm and enemies wait. Inspect the incoming roster, landing markers and roads. Build, set targeting, upgrade, sell or move towers. Start the wave explicitly. During combat, aim Focus and adjust speed or pause. A leak costs health according to the enemy. Zero health ends the run immediately.

After the last enemy, collect the wave purse. Let the player watch the ocean fall one level, then choose one of three different relics. Resolve any discovery and survey the new routes before the next wave. Survive the fifth wave to win. Restart with a fresh draft pool.

### Island progression

| Wave | Water | Opportunity | Danger |
| --- | --- | --- | --- |
| 1 | High tide | Central foundations cover the winding road | Drowned approach the first landing |
| 2 | Falling tide | A forward position covers the extended road | Runners arrive. Spring tide opens the other landing early |
| 3 | Half tide | Resolve the first discovery | Both landings are active |
| 4 | Ebb tide | Resolve the second discovery | Both shores send armored escorts |
| 5 | Low tide | Outer foundations allow an early attack | The Drowned Admiral advances with reinforcements |

Join hand-built summit bends to seeded outer paths. Reject layouts where a shelf has no usable firing position. Ordinary enemies follow roads, and designated structures can modify specific segments. Foundations never block movement. Preview changes before confirming. Later experiments could include cliff climbers, flyers and burrowers. Store positions, unlock levels and road connections as data so future islands can use the same rules.

### Defenses

| Tower | Role | On entering the beam |
| --- | --- | --- |
| Cannon | Slow shells with splash damage | Triple barrage |
| Harpoon | Fast single-target damage | Pull the target back along the road |
| Storm Rod | Chain lightning between nearby enemies | Double chain count |

An illuminated tower stores one special shot until it has a target. Extra passes cannot stack charges. Focus aims the light at a position, spends energy, then returns to rotation. Energy recharges during combat. Prevent repeated activations from holding a beam still. Elevated platforms extend range. Priorities are first, last, strongest, weakest and closest. Compare remaining road length for enemies on different routes.

Gold pays for building and upgrading. Keep one free relocation per planning phase and return 80% of investment on sale, rounded down. Preserve upgrades on relocation. Only test crew limits if gold and available sites fail to make expansion a real tradeoff.

### Run variety

One seed sets the seasonal landscape, summit, first shore, coastal approaches, foundations, weather and discoveries. Relic draws use a separate random stream. Replaying a chart and making the same choices reproduces the draft. Each pick draws three distinct unowned relics, with relative weights of 6 for common, 4 for rare, 2 for epic and 1 for legendary.

Choose a keeper before launching the first wave. The Lamplighter reduces Focus cost to 40. The Shipwright adds 15% damage to towers below the summit. The Warden repairs 2 health after clearing a nonfinal wave. Each run has clear skies, sea mist, a thunderstorm or spring tide. The island chart explains the effect and when the other landing opens.

Two different landmarks emerge on the lower shelves. The shipwreck offers cargo or a lantern. The sea wall diverts arrivals or supplies repairs. The smuggler’s chest pays a lump sum or a bounty per kill. The foundry cuts upgrade costs or extends coastal range. The shrine offers stronger charged shots in exchange for health, or a safe blessing. Never allow the offering to spend the last point of health.

## Art and sound

Build a miniature coastal diorama with an elevated, rotatable camera. Give the lighthouse a recognizable red-and-ivory silhouette, railings, glowing windows and a warm beam. Frame it with windswept pines, broken rock, bright turf and pale winding paths. Animate white foam on turquoise shallows fading into an inky blue sea. Keep build sites, occupied towers and landings readable at low tide and on a phone. Use the lighthouse rising out of a breaking wave as the maker’s mark on the keeper’s log. Print tower tickets, keeper portraits and relic cards in dark ink on warm paper. Signal red marks the flags that start a wave and identify landings. On the compass, gold shows the current beam and turquoise marks tower bearings. The tide gauge follows the water level. Use surf, bells and distinct weapon sounds with a mute control.

## Milestones and playtest gates

1. **Living island.** Inspect all five water levels, camera controls, hidden foundations, roads and rotating light. Can a new player spot the next landing and a useful platform?
2. **First defense.** Build all three towers, survive a wave, and deliberately lose one. Can the player identify when a tower charges and what it does?
3. **Five-wave slice.** Finish one handcrafted island with three ordinary enemy types, one boss, ten relics, two discoveries, focus, tower management, pause and double speed. Test restarts, route choices and overlapping beam effects.
4. **Run variety.** Combine seeded islands, tide discoveries, relic rarity, keepers and weather. Test replays, landing changes, foundation access and the health cost at the shrine.
5. **Tower evolution.** At level II, choose a permanent refit for each tower. Level III reinforces that choice. Compare wide blasts with direct hits, paired harpoons with stronger pulls and long lightning chains with radial shocks. Check that beam charges, relics, relocation and sale work across all six paths. The [refit table](README.md#tower-refits) covers the current effects.
6. **Enemy variety.** Introduce new threats and boss patterns with readable warnings.
7. **Presentation.** Refine visual effects, sound and feedback.
8. **Balance pass.** Record build locations, leaks, spare gold, Focus use and completion rates. Compare a summit defense with a coastal one on matching seeds. If the summit always wins, improve early interception before adding currencies. If early waves play themselves, test a tighter opening purse.
9. **Progression.** Favor horizontal unlocks and optional objectives.

Open questions for playtests include how long a wave should last, whether elevated sites dominate, and whether players prefer aiming the light or managing towers during combat.
