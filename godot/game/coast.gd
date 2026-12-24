extends Node3D
const Run = preload("res://game/run.gd")
const Terrain = preload("res://game/terrain.gd")
const Chart = preload("res://game/chart.gd")
const B = preload("res://game/book.gd")
const SIZES = [1.0, .88, 1.23, 1.9]
@onready var camera = $Camera
var board
var game
var clock = 0.0
var zoom = 1.0
var heading = 0.0
var pan = Vector3.ZERO
var units = {}
var batteries = {}
var light
var beams = []
var speed = 1
var hud
var paused = false
var args = OS.get_cmdline_user_args()
var view_size = Vector2.ZERO
var accumulator = 0.0


func option(name, fallback = ""):
	for arg in args:
		if arg.begins_with("--" + name + "="):
			return arg.get_slice("=", 1)
	return fallback


func _ready():
	var env = Environment.new()
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color("ebf2ff")
	env.ambient_light_energy = .495
	camera.environment = env
	var n = int(option("seed", str(randi_range(100000, 999999))))
	setup(n)
	if option("capture") != "":
		capture()


func setup(n):
	game = Run.new(n)
	board = Terrain.new()
	board.build($Island, game.chart)
	light = board.world(Chart.BEACON, 5.24)
	hud = preload("res://game/hud.gd").new()
	$Interface.add_child(hud)
	hud.attach(self)
	hud.silent = AudioServer.is_bus_mute(0)
	game.fired.connect(
		func(s):
			if s.barrel == (-1 if s.tower.path == "Twin Hooks" else 0):
				cue(["cannon", "harpoon", "storm"][s.tower.kind])
	)
	game.breached.connect(func(): cue("cannon"))
	frame()
	refresh()


func frame():
	view_size = get_viewport().get_visible_rect().size
	var k = (
		game.level - 1 + smoothstep(0, 1, game.tide) if game.phase == "tide" else float(game.level)
	)
	var portrait = view_size.y > view_size.x
	var h = maxf(13.55 + 2.88 * k, (17.5 + 4.28 * k) * view_size.y / view_size.x) / zoom
	var target = Vector3(0, 1.24 - .55 * k - (.045 * h if portrait else 0.0), .24 + k * .32) + pan
	var pitch = .664
	if game.phase == "discovery":
		var spot = game.chart.finds[game.level - 2]
		pitch = .42
		h = maxf(5.48, (4.35 if portrait else 8.25) * view_size.y / view_size.x)
		target = board.world(spot.p, Chart.LEVEL[spot.level] + 1.05)
		target += (
			Vector3(0, -h * .29 / cos(pitch), 0)
			if portrait
			else Vector3(h * view_size.aspect() * .225, 0, 0)
		)
	camera.size = h
	camera.position = (
		target + Vector3(sin(heading) * cos(pitch), sin(pitch), cos(heading) * cos(pitch)) * 56
	)
	camera.look_at(target)


func assembly(t, parent):
	var base = board.model("Base%d%d" % [t.kind, t.rank], parent)
	board.model("Gun%d%d" % [t.kind, t.branch], base)
	return base


func refresh():
	hud.layout()
	board.update(game, clock)
	for id in batteries.keys():
		if not game.towers.any(
			func(t): return t.id == id and t.rank == batteries[id].get_meta("rank")
		):
			batteries[id].queue_free()
			batteries.erase(id)
	for t in game.towers:
		if not batteries.has(t.id):
			var m = assembly(t, $Actors)
			m.set_meta("rank", t.rank)
			batteries[t.id] = m
		var base = batteries[t.id]
		base.position = board.sites[t.site].position + Vector3.UP * .255
		var head = base.get_child(0)
		head.rotation.y = clock * 1.65 if t.path == "Maelstrom" else t.angle
		var kick = clampf(1 - (game.time - t.last) / .24, 0, 1)
		head.position = -head.basis.z.normalized() * kick * kick * [.16, .075, 0][t.kind]
		head.scale.y = 1 - kick * .09
	for id in units.keys():
		if not game.enemies.any(func(e): return e.id == id):
			units[id].queue_free()
			units.erase(id)
	for e in game.enemies:
		if not units.has(e.id):
			var m = board.model("Foe" + str(e.kind), $Actors)
			for d in [-1, 1]:
				board.model("Boot" + str(e.kind), m, Vector3(d * .102, .154, 0))
			m.scale = Vector3.ONE * SIZES[e.kind]
			units[e.id] = m
		var body = units[e.id]
		var stride = sin(e.d * 7 / SIZES[e.kind])
		var next = game.chart.roads[e.road].at(e.d - .12) - e.p
		body.position = board.world(e.p, game.chart.ground(e.p) + .1 + .047 * absf(stride))
		body.rotation = Vector3(.18 if e.kind == 1 else .02, atan2(next.x, next.y), stride * .073)
		body.get_child(0).rotation.x = stride * .68
		body.get_child(1).rotation.x = -stride * .68


func _process(delta):
	if not paused:
		var dt = minf(delta, .25)
		clock += dt
		accumulator += dt * (speed if game.phase == "fight" else 1)
		var prev = game.phase
		while accumulator >= 1.0 / 60.0:
			game.tick(1.0 / 60)
			accumulator -= 1.0 / 60
		if game.phase != prev:
			hud.clear()
			reset_view()
			if game.phase in ["draft", "won", "lost"]:
				hud.open(game.phase)
			if game.phase == "tide":
				cue("ebb")
	frame()
	refresh()


func reset_view():
	heading = 0
	zoom = 1
	pan = Vector3.ZERO


func capture():
	var mode = option("mode")
	if mode == "hero":
		game.gold = 800
		for item in [[0, 3, 0], [1, 1, 0], [2, 0, 1], [2, 2, 0]]:
			game.build(item[0], item[1])
			game.manage(game.towers[-1], "upgrade", item[2])
			if item[1] == 3:
				game.manage(game.towers[-1], "upgrade")
		zoom = 1.14
		pan = Vector3(.11, .47, .61)
		heading = -.18
	elif mode == "battle":
		game.build(2, 3)
		game.manage(game.towers[0], "upgrade", 0)
		game.start()
		for i in 421:
			game.tick(1.0 / 60)
	elif mode == "low":
		game.level = 4
		game.gold = 1000
		for i in 6:
			game.build(i % 3, i)
			game.manage(game.towers[-1], "upgrade", i % 2)
		game.relics = ["Broken Lens", "Ship’s Bell", "Spyglass", "Sunstone"]
		game.hp = 15
		game.gold = 190
	elif mode == "chart":
		hud.sheet = "chart"
	elif mode == "report":
		game.level = 4
		hud.sheet = "roster"
	elif mode == "discovery":
		game.level = 2
		game.phase = "discovery"
		hud.sheet = "discovery"
	elif mode == "refit":
		game.build(1, 1)
		hud.selected = 1
		hud.sheet = "refit"
	clock = 2.8
	paused = true
	frame()
	refresh()
	for i in 3:
		await RenderingServer.frame_post_draw
	var image = get_viewport().get_texture().get_image()
	var err = image.save_png(option("capture"))
	print("Capture ", mode, " ", image.get_size(), " ", error_string(err))
	get_tree().quit(err)


func _input(event):
	if hud:
		hud.handle(event)


func restart(number):
	for parent in [$Island, $Actors, $Interface]:
		for obj in parent.get_children():
			parent.remove_child(obj)
			obj.queue_free()
	batteries.clear()
	units.clear()
	reset_view()
	speed = 1
	paused = false
	accumulator = 0.0
	clock = 0.0
	setup(number)


func _notification(what):
	if not is_node_ready() or not hud:
		return
	if what == NOTIFICATION_WM_GO_BACK_REQUEST:
		hud.back()
	if (
		what in [NOTIFICATION_APPLICATION_PAUSED, NOTIFICATION_WM_WINDOW_FOCUS_OUT]
		and game.phase == "fight"
		and not hud.sheet
	):
		hud.open("pause")


func cue(key):
	var path = "res://assets/" + key + ".wav"
	if not ResourceLoader.exists(path):
		return
	var audio = AudioStreamPlayer.new()
	audio.stream = load(path)
	add_child(audio)
	audio.finished.connect(audio.queue_free)
	audio.play()
