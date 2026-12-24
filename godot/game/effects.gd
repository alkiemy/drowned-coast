extends Control
## Camera-projected ink effects. Shots share their impact points with the simulation.
const B = preload("res://game/book.gd")
const INK = Color("102932")
const NIGHT = Color("09242e")
const PAPER = Color("fff0cb")
const GOLD = Color("ffc458")
const RED = Color("ee4329")
const FOAM = Color("83f1df")
const ICE = Color("52eaff")
const SIGN = preload("res://ui/alfa-slab-one.ttf")
const TYPE = preload("res://ui/barlow-condensed.ttf")
const TEXT = preload("res://ui/barlow.ttf")
var main
var g
var w
var h
var factor = 1.0
var unit = 1.0
var portrait = false
var volleys = []
var splashes = []
var icons = {}
var vignette
var halo


func attach(node):
	main = node
	g = main.game
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	g.fired.connect(func(s): volleys.append(s))
	g.defeated.connect(
		func(e): splashes.append({"p": e.p, "start": g.time, "size": main.SIZES[e.kind]})
	)
	var radial = GradientTexture2D.new()
	radial.fill = GradientTexture2D.FILL_RADIAL
	radial.fill_from = Vector2(.5, .5)
	radial.fill_to = Vector2(1, .5)
	radial.gradient = Gradient.new()
	radial.gradient.offsets = PackedFloat32Array([0, .2, .55, 1])
	radial.gradient.colors = PackedColorArray(
		[Color.WHITE, Color(1, 1, 1, .68), Color(1, 1, 1, .17), Color(1, 1, 1, 0)]
	)
	halo = radial
	vignette = radial.duplicate(true)
	vignette.fill_to = Vector2(1, .88)
	vignette.gradient.colors = PackedColorArray(
		[
			Color(0, 0, 0, 0),
			Color(0, 0, 0, 0),
			Color(.012, .08, .12, .01),
			Color(.008, .06, .1, .64)
		]
	)


func layout():
	var bounds = get_viewport_rect().size
	portrait = bounds.y > bounds.x
	factor = bounds.x / 422.0 if portrait else minf(bounds.x / 1170.0, bounds.y / 732.0)
	factor = minf(factor, bounds.y / 640.0) if portrait else factor
	scale = Vector2.ONE * factor
	size = bounds / factor
	w = size.x
	h = size.y
	unit = h / main.camera.size
	queue_redraw()


func screen(p):
	return main.camera.unproject_position(p) / factor


func site(i):
	return screen(main.board.sites[i].position + Vector3.UP * .31)


func surface(p, height = .11):
	return screen(main.board.world(p, g.chart.ground(p) + height))


func rect(center, x, y):
	return Rect2(center - Vector2(x, y) * .5, Vector2(x, y))


func poly(points, color):
	draw_colored_polygon(PackedVector2Array(points), color)


func icon(key, center, width, height = -1):
	if not icons.has(key):
		icons[key] = load("res://ui/" + key + ".svg")
	var tex = icons[key]
	var sy = width * tex.get_height() / tex.get_width() if height < 0 else height
	draw_texture_rect(tex, rect(center, width, sy), false)


func label(s, p, px, color = PAPER, font = TYPE, max_width = 0):
	var line = str(s)
	var width = font.get_string_size(line, HORIZONTAL_ALIGNMENT_LEFT, -1, px).x
	if max_width > 0 and width > max_width:
		px = maxi(9, floori(px * max_width / width))
		width = font.get_string_size(line, HORIZONTAL_ALIGNMENT_LEFT, -1, px).x
	var baseline = (font.get_ascent(px) - font.get_descent(px)) * .5
	draw_string(
		font, p + Vector2(-width * .5, baseline), line, HORIZONTAL_ALIGNMENT_LEFT, -1, px, color
	)


func glow(p, r, color):
	draw_texture_rect(halo, rect(p, 2 * r, 2 * r), false, color)


func ellipse(center, r, color, line = 2.0, ratio = .617):
	var path = PackedVector2Array()
	for i in 57:
		path.append(center + Vector2.from_angle(i * TAU / 56) * Vector2(r, r * ratio))
	draw_polyline(path, color, line, true)


func lighthouse():
	var start = screen(main.light)
	for angle in g.beams():
		var ray = Vector3(cos(angle), -.36, sin(angle)).normalized()
		var normal = Vector3(-sin(angle), 0, cos(angle))
		var length = (11 + g.level * 2) * 1.44
		for layer in 6:
			var r = (.2 + .22 * layer) * (1.6 if g.focused > 0 else 1.0)
			var color = Color(1, .77, .28, .058 if layer else .149)
			var left = start
			var right = start
			for j in range(1, 11):
				var ratio = j * .1
				var middle = main.light + ray * length * ratio
				var spread = normal * (r * ratio * 2.2 + .044) + Vector3.UP * ratio * r * .75
				var a = screen(middle + spread)
				var b = screen(middle - spread)
				poly([left, a, b, right], Color(color, color.a * (1 - ratio)))
				left = a
				right = b
	glow(start, unit * 1.41, Color(1, .54, .04, .49))
	glow(start, unit * .61, Color(1, .91, .34, .98))
	draw_circle(start, unit * .108, Color("fffbc4"))
	var flag = screen(main.light + Vector3.UP * 1.31)
	var end = flag + Vector2(.93, -.041 * sin(main.clock * 4)) * unit
	var v = Vector2.DOWN * unit * .135
	poly([flag - v, end - v, end - Vector2.RIGHT * unit * .174, end + v, flag + v], RED)
	draw_line(flag - v, flag + v, GOLD, unit * .084)
	for i in 5:
		var f = fposmod(main.clock * .32 + i * .2, 1)
		var p = main.light + Vector3(-1.88 + 1.55 * f * f, -2.2 + 1.39 * f, -.27)
		draw_circle(screen(p), unit * .153 * sin(f * PI), Color(1, .92, .82, .23))


func field():
	if g.phase != "discovery":
		lighthouse()
	else:
		var find = g.chart.finds[g.level - 2]
		var point = main.board.world(find.p, main.Chart.LEVEL[find.level])
		var lamp = Vector3(-.83, .92, .48) if find.kind == "wreck" else Vector3(0, 1.3, .39)
		var tint = FOAM if find.kind == "shrine" else GOLD
		glow(screen(point + lamp), unit * .51, Color(tint, .58))
		for i in 18:
			var pos = (
				point
				+ Vector3(
					1.46 * sin(i * 2.4),
					.4 + fposmod(i * .59 + main.clock * .22, 1.76),
					.74 * cos(i * 2.4)
				)
			)
			draw_circle(screen(pos), unit * .022, tint)
	for t in g.towers:
		if t.charged and g.phase == "fight":
			var p = site(t.site) - Vector2(0, unit * 1.57)
			glow(p, unit * .47, GOLD)
			poly(
				[p + Vector2(-6, 0), p + Vector2(0, -9), p + Vector2(6, 0), p + Vector2(0, 9)],
				PAPER
			)
	for e in g.enemies:
		if not main.units.has(e.id):
			continue
		var p = screen(main.units[e.id].position + Vector3.UP * [1.14, 1.04, 1.51, 2.63][e.kind])
		var span = clampf(unit * .72, 19, 60) * main.SIZES[e.kind]
		var bar = rect(p, span, clampf(unit * .082, 3, 7))
		draw_rect(bar.grow(1.4), INK)
		bar.size.x *= clampf(e.hp / e.max, 0, 1)
		draw_rect(bar, FOAM if e.snare > 0 or e.slow > 0 else RED)
		if e.hit > 0:
			glow(surface(e.p, .53), unit * .55, Color(GOLD, e.hit * 6))
	attacks()
	if g.condition == "Thunderstorm":
		for i in 76:
			var a = Vector2(
				fposmod(i * 327.1 - main.clock * 124, w), fposmod(i * 97.2 + main.clock * 492, h)
			)
			draw_line(a, a + Vector2(-3, 11), Color(.77, .98, 1, .25), 1.2)
	draw_texture_rect(vignette, Rect2(Vector2.ZERO, size), false)


func sparks(p, t, color, r):
	if t < 0 or t > 1:
		return
	glow(p, r * (.86 - .44 * t), Color(color, 1 - t))
	for i in 9:
		var dir = Vector2.from_angle(2.4 * i) * r * (.36 + .15 * (i % 4)) * (.2 + t)
		draw_line(p + dir * .48, p + dir, Color(color, 1 - t), maxf(1, r * .074 * (1 - t)), true)


func lightning(a, b, t, color):
	var path = PackedVector2Array([a])
	var n = clampi(roundi(a.distance_to(b) / unit * 5), 4, 18)
	var side = a.direction_to(b).orthogonal()
	for j in range(1, n):
		var f = sin(j * 17.6 + floor(t * 6) * 23) * .16 + (.09 if j % 2 else -.09)
		path.append(a.lerp(b, j / float(n)) + side * f * unit)
	path.append(b)
	draw_polyline(path, Color("244dc67f"), maxf(4, unit * .25), true)
	draw_polyline(path, Color(color, 1 - t * t), maxf(2.6, unit * .14), true)
	draw_polyline(path, Color(1, 1, 1, 1 - t * t), maxf(1, unit * .043), true)


func attacks():
	for s in splashes.duplicate():
		var age = (g.time - s.start) / .47
		if age >= 1:
			splashes.erase(s)
			continue
		var p = surface(s.p)
		ellipse(p, unit * s.size * .61 * age, Color(FOAM, 1 - age))
		for i in 7:
			var d = Vector2((i - 3) * age * .154, -age * (1 - age) * (1.2 + .61 * (i % 3)))
			draw_circle(
				p + d * unit * s.size, unit * .083 * s.size * (1 - age), FOAM if i % 2 else PAPER
			)
	for s in volleys.duplicate():
		var age = g.time - s.start
		var since = age - s.flight
		if since > .54:
			volleys.erase(s)
			continue
		var t = s.tower
		var side = Vector3(cos(s.angle), 0, -sin(s.angle))
		var front = Vector3(sin(s.angle), 0, cos(s.angle))
		var tip = (
			[Vector2(.73, .95), Vector2(.57, 1.28), Vector2(1.08, .85)][t.branch]
			if t.kind == 0
			else (Vector2(.81, .91) if t.kind == 1 else Vector2(0, 1.35))
		)
		var muzzle = main.board.sites[t.site].position + Vector3.UP * (tip.y + .255) + front * tip.x
		if t.kind == 1:
			muzzle += side * s.barrel * .21
		var a = screen(muzzle)
		var q = s.target.p if s.points.is_empty() else s.points[0]
		var aim = main.board.world(q, g.chart.ground(q) + .46)
		var b = screen(aim)
		var f = clampf(age / maxf(.001, s.flight), 0, 1)
		var color = GOLD if s.charged else [RED, FOAM, ICE][t.kind]
		if t.kind == 2:
			var last = a
			for i in s.points.size():
				var pt = surface(s.points[i], .5)
				var life = (age - mini(6, i) * .017) / .34
				if life >= 0 and life < 1:
					lightning(last, pt, life, color)
					sparks(pt, life, ICE, unit * .67)
				last = b if s.radius else pt
		elif t.kind == 0:
			if s.barrel == 0:
				sparks(a, age / .21, RED, unit * .64)
			if since < 0:
				var offset = (
					Vector3.UP * ([1.04, 2.12, .44][t.branch] + abs(s.barrel) * .28)
					+ side * s.barrel * .68
				)
				var path = PackedVector2Array()
				for i in 9:
					var u = maxf(0, f - (8 - i) * .044)
					path.append(screen(muzzle.lerp(aim, u) + offset * (4 * u * (1 - u))))
				draw_polyline(path, RED, unit * .13, true)
				draw_polyline(path, GOLD, unit * .072, true)
				var p = path[-1]
				glow(p, unit * .37, GOLD)
				draw_circle(p, unit * .15, PAPER)
				draw_circle(p, unit * .121, INK)
				draw_circle(p - Vector2.ONE * unit * .034, unit * .037, PAPER)
			else:
				sparks(b, since / .38, color, unit)
		else:
			if since < .115:
				var p = a.lerp(b, f)
				var d = a.direction_to(b) * unit
				var r = d.orthogonal() * (.24 if t.path == "Keelhaul" else .155)
				draw_line(a, p, INK, .094 * unit, true)
				draw_line(a, p, color, .034 * unit, true)
				var points = [p, p - d * .43 + r, p - d * .32, p - d * .43 - r, p]
				poly(points, color)
				draw_polyline(PackedVector2Array(points), INK, unit * .039, true)
				draw_line(p - d * .72, p, PAPER, unit * .036)
			sparks(b, since / .26, color, unit * .61)
		if s.radius > 0 and since >= 0:
			var k = clampf(since / .5, 0, 1)
			var radius = unit * s.radius * (1 - pow(1 - k, 3))
			ellipse(surface(q), radius, Color(color, 1 - k), unit * .107)
			ellipse(surface(q), radius, Color(PAPER, 1 - k), unit * .043)
