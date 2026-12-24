extends SceneTree
## Fixtures from the original island generator.
const Chart = preload("res://game/chart.gd")
const CHARTS = {
	123456: ["Pinewatch", Vector2(-4.28, .48), ["wall", "shrine"]],
	454545: ["Ember Cay", Vector2(4.36, -.48), ["shrine", "wall"]],
	865765: ["Winter Reach", Vector2(-4.28, 3.6), ["wreck", "treasure"]]
}
var failures = 0


func check(ok, description):
	if not ok:
		push_error(description)
		failures += 1


func _init():
	for n in CHARTS:
		var expected = CHARTS[n]
		var c = Chart.new(n)
		check(c.title == expected[0], str(n) + " biome")
		check(
			c.sites.size() == 12 and c.sites[0].p.is_equal_approx(expected[1]), c.title + " sites"
		)
		check(c.finds.map(func(d): return d.kind) == expected[2], c.title + " discoveries")
		check(c.roads.size() == 2, c.title + " road count")
		for road in c.roads:
			var last = 0.0
			for level in Chart.SEA.size():
				var end = road.ends[level]
				check(end.d > last, c.title + " retreat")
				check(absf(c.ground(end.p) - Chart.SEA[level]) < .002, c.title + " landing")
				last = end.d
	print("Chart failures: ", failures)
	quit(failures)
