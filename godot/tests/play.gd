extends SceneTree
## Play the actual scene. Run under an accelerated display or Xorg with llvmpipe.
var scene
var ui
var failures = 0


func check(value, label):
	if not value:
		push_error(label)
		failures += 1


func target(command, arg = 0):
	for row in ui.actions:
		if row[1] == command and row[2] == arg:
			return row[0].get_center()
	check(false, "Missing control " + command)
	return Vector2.ZERO


func touch(p, down):
	var event = InputEventScreenTouch.new()
	event.position = p * ui.factor
	event.pressed = down
	scene._input(event)


func tap(command, arg = 0):
	var p = target(command, arg)
	touch(p, true)
	touch(p, false)
	await RenderingServer.frame_post_draw
	await RenderingServer.frame_post_draw


func drag(kind, slot):
	var p = target("card", kind)
	var end = ui.site(slot)
	touch(p, true)
	var event = InputEventScreenDrag.new()
	event.position = end * ui.factor
	scene._input(event)
	check(ui.hover == slot and is_instance_valid(ui.preview), "preview")
	touch(end, false)
	await RenderingServer.frame_post_draw
	await RenderingServer.frame_post_draw


func click(command, arg):
	var event = InputEventMouseButton.new()
	event.position = target(command, arg) * ui.factor
	event.button_index = MOUSE_BUTTON_LEFT
	for down in [true, false]:
		event.pressed = down
		scene._input(event)
	await RenderingServer.frame_post_draw
	await RenderingServer.frame_post_draw


func run_to_dialog():
	# Accelerate the same frame loop while drawing each choice screen normally.
	for i in 450:
		if ui.sheet:
			break
		scene._process(.25)
	await RenderingServer.frame_post_draw
	await RenderingServer.frame_post_draw


func _init():
	call_deferred("play")


func play():
	scene = preload("res://coast.tscn").instantiate()
	root.add_child(scene)
	ui = scene.hud
	await RenderingServer.frame_post_draw
	await RenderingServer.frame_post_draw
	await tap("roster")
	check(ui.sheet == "roster", "roster")
	await tap("close")
	await tap("chart")
	await tap("keeper", 1)
	check(scene.game.keeper == "Shipwright", "keeper")
	await tap("close")
	await drag(2, 0)
	check(scene.game.gold == 65 and scene.game.towers.size() == 1, "drag")
	await tap("site", 0)
	await tap("upgrade")
	await tap("branch", 1)
	check(scene.game.towers[0].path == "Maelstrom", "branch")
	await tap("move")
	await tap("site", 2)
	check(scene.game.towers[0].site == 2, "move")
	await tap("site", 2)
	await tap("sell")
	check(scene.game.towers.is_empty() and scene.game.gold == 120, "sell")
	await tap("card", 0)
	await tap("site", 3)
	check(scene.game.gold == 50, "tap build")
	await tap("start")
	await tap("focus")
	await tap("site", 3)
	check(scene.game.energy < 70, "focus")
	await tap("pause")
	check(scene.paused and ui.sheet == "pause", "pause")
	await tap("replay")
	ui = scene.hud
	check(scene.game.gold == 150 and scene.game.towers.is_empty(), "replay")
	scene.restart(123456)
	scene.set_process(false)
	ui = scene.hud
	await RenderingServer.frame_post_draw
	await RenderingServer.frame_post_draw
	await click("site", 0)
	await click("card", 0)
	check(scene.game.tower(0) != null, "platform first with mouse")
	var g = scene.game
	g.build(1, 1)
	for wave in 5:
		match wave:
			1:
				g.build(2, 2)
			2:
				g.build(0, 3)
			3, 4:
				g.manage(g.towers[wave - 3], "upgrade", 0)
		await tap("start")
		if wave in [0, 4]:
			g.focus(g.bearing(g.towers[0]))
		await run_to_dialog()
		if wave == 4 or ui.sheet != "draft":
			break
		await tap("choose", 0)
		if wave in [1, 2]:
			check(ui.sheet == "discovery", "discovery")
			await tap("choose", 0)
		scene._process(0)
		await RenderingServer.frame_post_draw
		check(g.phase == "plan" and not scene.paused, "return to planning")
	check(ui.sheet == "won" and g.hp == 15 and g.kills == 94, "final watch")
	print("Scene input failures: ", failures)
	quit(failures)
