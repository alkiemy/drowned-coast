extends SceneTree
const Run = preload("res://game/run.gd")
var failures = 0


func check(ok, label):
	if not ok:
		push_error(label)
		failures += 1


func finish(g):
	for i in 6600:
		if g.phase not in ["fight", "tide"]:
			return
		g.tick(1.0 / 60)
	check(false, "Wave failed to end")


func _init():
	var g = Run.new(123456)
	check(g.chart.title == "Pinewatch" and g.chart.sites.size() == 12, "chart")
	for wave in 5:
		match wave:
			0:
				g.build(0, 0)
				g.build(1, 1)
			1:
				g.build(2, 2)
			2:
				g.build(0, 3)
			_:
				g.manage(g.towers[wave - 3], "upgrade", 0)
		g.start()
		if wave in [0, 4]:
			g.focus(g.bearing(g.towers[0]))
		finish(g)
		print(
			wave + 1,
			" ",
			g.phase,
			" health ",
			g.hp,
			" gold ",
			g.gold,
			" kills ",
			g.kills,
			" ",
			g.choices
		)
		if wave < 4:
			check(g.phase == "draft", "draft")
			g.choose(0)
			if g.phase == "discovery":
				g.choose(0)
	check(g.phase == "won" and g.hp == 15, "victory")
	for kind in 3:
		for branch in 2:
			g = Run.new(454545)
			check(not g.build(kind, 6), "submerged")
			check(g.build(kind, 3) and g.manage(g.towers[0], "upgrade", branch), "upgrade")
			var shots = []
			g.fired.connect(func(s): shots.append(s))
			g.start()
			finish(g)
			check(not shots.is_empty() and g.kills > 0, "shots")
			if g.phase == "draft":
				g.choose(0)
				check(g.manage(g.towers[0], "move", 1), "move")
				check(not g.manage(g.towers[0], "move", 2), "move limit")
				check(g.manage(g.towers[0], "sell"), "sell")
	g = Run.new(865765)
	for wave in 2:
		g.start()
		finish(g)
		if g.phase == "draft":
			g.choose(0)
	check(g.phase == "lost", "loss")
	print("Failures: ", failures)
	quit(failures)
