extends "res://game/effects.gd"
## Print on one canvas so mouse, touch and keyboard use the same action map.
const RUST = Color("ae3320")
const LINE = Color("b8854c")
var actions = []
var sheet = ""
var selected = -1
var kind = -1
var hover = -1
var moving = false
var aiming = false
var pressed = null
var start = Vector2.ZERO
var cursor = Vector2.ZERO
var pointer = -1
var dragged = false
var message = ""
var notice_until = 0
var preview
var inventory_page = 0
var silent = false
var touches = {}
var panning = false
var pan_start = Vector2.ZERO


func cut(r, color, edge = Color.TRANSPARENT):
	var a = r.position
	var b = r.end
	var c = minf(6, r.size.y * .13)
	var p = PackedVector2Array(
		[
			a + Vector2(c, 0),
			Vector2(b.x - c, a.y),
			Vector2(b.x, a.y + c),
			b - Vector2(0, c),
			b - Vector2(c, 0),
			Vector2(a.x + c, b.y),
			Vector2(a.x, b.y - c),
			a + Vector2(0, c),
			a + Vector2(c, 0)
		]
	)
	draw_colored_polygon(p, color)
	if edge.a > 0:
		draw_polyline(p, edge, 1.35, true)


func hit(r, command, arg = 0):
	actions.append([r, command, arg])


func button(
	center,
	span,
	title,
	command,
	arg = 0,
	color = INK,
	ink = PAPER,
	height = 39,
	px = 18,
	enabled = true
):
	var r = rect(center, span, height)
	cut(Rect2(r.position + Vector2(0, 3), r.size), Color("05182199"))
	cut(r, color if enabled else Color("675c50"), GOLD if color == INK else Color("ffe1a39e"))
	label(title, center, px, ink if enabled else Color("d9caa8"), TYPE, span - 10)
	if enabled:
		hit(r, command, arg)


func rule(x, y, span):
	draw_dashed_line(Vector2(x - span / 2, y), Vector2(x + span / 2, y), LINE, 1.2, 5)


func paper(r):
	cut(Rect2(r.position + Vector2(1, 5), r.size), Color("031f2daf"))
	cut(r, PAPER, INK)
	draw_rect(r.grow(-5), Color("a9763cb1"), false, 1)
	for i in 42:
		var a = (
			r.position
			+ Vector2(
				fposmod(i * 107.74, r.size.x - 12) + 6, fposmod(i * 53.154, r.size.y - 12) + 6
			)
		)
		draw_line(a, a + Vector2(3, -1), Color("875c292c"), 1)


func _draw():
	actions.clear()
	unit = h / main.camera.size
	field()
	if main.option("capture") and main.option("mode") == "hero":
		return
	if sheet.is_empty():
		pins()
		header()
		controls()
	else:
		dialog()
	if Time.get_ticks_msec() < notice_until:
		var c = Vector2(w * .5, h * .67)
		cut(rect(c, 315, 43), NIGHT, GOLD)
		label(message, c, 17, PAPER, TEXT, 299)


func header():
	var left = Vector2(15, 16)
	var mark = 45 if portrait else 68
	icon("crest", left + Vector2.ONE * mark * .5, mark)
	var px = 16 if portrait else 23
	for i in 2:
		var p = left + Vector2(mark + px * 3.07, mark * .5 + (i - .5) * (px + 1))
		var text = ["DROWNED", "COAST"][i]
		label(text, p + Vector2(1, 3), px, NIGHT, SIGN)
		label(text, p, px, PAPER, SIGN)
	var y = 77 if portrait else 104
	cut(Rect2(13, y - 17, 200, 35), Color("08222dc4"))
	icon("heart", Vector2(31, y), 23)
	label(str(g.hp) + "/20", Vector2(68, y), 21)
	for i in 5:
		draw_rect(Rect2(94 + i * 9, y - 6, 7, 12), RED if g.hp > i * 4 else Color("64615c"))
	icon("coin", Vector2(161, y), 22)
	label(g.gold, Vector2(192, y), 21, GOLD)
	if g.relics.size():
		button(
			Vector2(71, y + 41),
			114,
			"%d  RELICS" % g.relics.size(),
			"inventory",
			0,
			INK,
			FOAM,
			32,
			16
		)
	var tide = Vector2(w * .5, 167 if portrait else 41)
	var strip = rect(tide, 306, 51)
	cut(strip, NIGHT, GOLD)
	draw_line(strip.position + Vector2(8, 5), strip.position + Vector2(298, 5), LINE, 1)
	label("WAVE", tide + Vector2(-113, 1), 17)
	label("%02d" % [g.level + 1], tide + Vector2(-74, 0), 29, GOLD)
	icon("tideClock", tide, 79)
	label(B.TIDENAMES[g.level].to_upper(), tide + Vector2(94, -5), 19, PAPER, TYPE, 101)
	for i in 5:
		draw_rect(
			Rect2(tide.x + 52 + i * 17, tide.y + 10, 14, 3),
			FOAM if i <= g.level else Color("45616a")
		)
	for i in 3:
		var p = Vector2(w - 37 - (2 - i) * 45, 37)
		button(
			p,
			42,
			["OFF" if silent else "SFX", "?", "II"][i],
			["sound", "guide", "pause"][i],
			0,
			NIGHT,
			GOLD if i == 2 else PAPER,
			39,
			18
		)
	var weather = Vector2(w - 85, 78)
	label(g.condition.to_upper(), weather + Vector2(0, 2), 17, NIGHT)
	label(g.condition.to_upper(), weather, 17, FOAM)
	hit(rect(weather, 152, 32), "chart")
	if portrait:
		button(Vector2(w - 38, 117), 37, "+", "zoom", 1, INK, PAPER, 34, 22)
		button(Vector2(w - 81, 117), 37, "−", "zoom", -1, INK, PAPER, 34, 22)


func pins():
	var t = g.tower(selected)
	var target = hover if hover >= 0 and (kind >= 0 or moving) else selected
	var weapon = kind if kind >= 0 else (t.kind if t else -1)
	if target >= 0 and weapon >= 0 and (g.available(target) or target == selected):
		var center = site(target)
		ellipse(center, unit * g.reach(weapon, target), Color(FOAM, .9), 2.5)
		if kind >= 0 or moving:
			ellipse(center, unit * 1.01, GOLD, 4)
	for i in g.chart.sites.size():
		if not main.board.sites[i].visible:
			continue
		var p = site(i)
		var obj = g.tower(i)
		var span = clampf(unit * 1.5, 36, 120)
		if not obj:
			if g.phase == "plan" and i != hover:
				label("+", p + Vector2(0, -1), clampi(int(unit * .66), 18, 44))
			if kind >= 0 or moving:
				ellipse(p, span * .57, FOAM, 2)
		else:
			if aiming or i == selected:
				ellipse(p, span * .59, GOLD, 3)
			p.y -= span * .23
		hit(rect(p, span, span), "site", i)
	if g.phase != "plan":
		return
	for lane in 2 if g.level >= g.second_landing() else 1:
		var road = g.chart.roads[lane]
		var end = road.ends[g.level]
		var d = 2.1
		while d < end.d - .59:
			var p = surface(road.at(d), .11)
			var a = p.direction_to(surface(road.at(d - .15), .11))
			var r = unit * (.105 + .031 * sin(g.time * 3 + d * 1.31))
			for s in [-1, 1]:
				draw_line(
					p + a * r,
					p - a * r * .45 + a.orthogonal() * r * s,
					Color("fff8daa6"),
					maxf(1, unit * .043),
					true
				)
			d += .82
		var p = surface(end.p) + Vector2(6, -23)
		icon("landingFlag", p, 40)
		hit(rect(p, 38, 50), "roster")


func controls():
	var bottom = h - 51
	var compass = Vector2(42, 217) if portrait else Vector2(67, h - 68)
	var radius = 27.0 if portrait else 51.5
	icon("compass", compass, 2 * radius)
	hit(rect(compass, 2 * radius, 2 * radius), "reset")
	for a in g.beams():
		var ray = Vector2.from_angle(a)
		poly(
			[
				compass,
				compass + ray.rotated(-.13) * radius * .78,
				compass + ray.rotated(.13) * radius * .78
			],
			Color(GOLD, .79)
		)
	for tower in g.towers:
		draw_circle(
			compass + Vector2.from_angle(g.bearing(tower)) * radius * .753,
			3,
			GOLD if tower.charged else FOAM
		)
	if not portrait:
		button(Vector2(141, h - 85), 32, "+", "zoom", 1, INK, PAPER, 32, 21)
		button(Vector2(141, h - 48), 32, "−", "zoom", -1, INK, PAPER, 32, 21)
	var x = 98 if portrait else 250
	var p = Vector2(x, bottom)
	cut(rect(p, 169, 60), Color("09242edb"))
	label(g.chart.title.to_upper() + "  ›", p + Vector2(0, -11), 20, PAPER, TYPE, 158)
	label(g.keeper.to_upper(), p + Vector2(0, 12), 16, FOAM)
	hit(rect(p, 172, 64), "chart")
	var t = g.tower(selected)
	if g.phase == "plan":
		var start_wave = Vector2(w - 114, bottom)
		var post = Vector2(start_wave.x - 96, h - 4)
		draw_line(post, post - Vector2(0, 118), GOLD, 6)
		draw_circle(post - Vector2(0, 118), 7, GOLD)
		var r = rect(start_wave, 192, 55)
		var a = r.position
		var b = r.end
		poly([a, Vector2(b.x, a.y), b - Vector2(14, 27), b, Vector2(a.x, b.y)], RED)
		rule(start_wave.x - 4, start_wave.y - 21, 168)
		rule(start_wave.x - 4, start_wave.y + 21, 168)
		label("START WAVE", start_wave - Vector2(5, 0), 20, PAPER, SIGN, 155)
		hit(r, "start")
		var report = start_wave - Vector2(14, 52)
		cut(rect(report, 151, 35), NIGHT)
		icon("skull", report - Vector2(58, 0), 19)
		label("%d INCOMING   ›" % B.WAVES[g.level].size(), report + Vector2(10, 0), 17)
		hit(rect(report, 155, 38), "roster")
		if t and not moving:
			inspect(t)
		else:
			var y = h - (196 if portrait else 83)
			for i in 3:
				var center = Vector2(w * .5 + (i - 1) * 111, y - (9 if kind == i else 0))
				var card = rect(center, 108, 127)
				paper(card)
				if kind == i:
					draw_rect(card.grow(1), GOLD, false, 4)
				label(i + 1, center + Vector2(-37, -47), 15, INK)
				icon("coin", center + Vector2(12, -46), 16)
				label(B.WEAPONS[i].price, center + Vector2(33, -46), 17, INK)
				icon("weapon" + str(i), center - Vector2(0, 3), 94)
				rule(center.x, center.y + 31, 95)
				label(B.WEAPONS[i].name.to_upper(), center + Vector2(0, 45), 18, INK)
				if g.gold < B.WEAPONS[i].price:
					cut(card, Color("10293273"))
				hit(card, "card", i)
			if selected >= 0 or moving or kind >= 0:
				var text = (
					"Move to a free platform"
					if moving
					else ("Choose a tower ticket" if selected >= 0 else "Choose a free platform")
				)
				button(
					Vector2(w * .5, y - 102), 268, text + "   ×", "cancel", 0, NIGHT, PAPER, 37, 18
				)
			if dragged and pressed and pressed[1] == "card" and kind >= 0 and hover >= 0:
				var cost = Vector2(site(hover).x, site(hover).y - 1.65 * unit - 25)
				cut(rect(cost, 75, 32), NIGHT, FOAM)
				icon("coin", cost + Vector2(-18, 0), 17)
				label(B.WEAPONS[kind].price, cost + Vector2(10, 0), 18, GOLD)
			if dragged and pressed and pressed[1] == "card" and kind >= 0 and hover < 0:
				var pos = cursor - Vector2(0, 44)
				paper(rect(pos, 88, 79))
				icon("weapon" + str(kind), pos, 78)
	elif g.phase == "fight":
		var n = B.WAVES[g.level].size() - g.spawned + g.enemies.size()
		button(
			Vector2(w - 73, bottom),
			116,
			"%d LEFT   %d×" % [n, main.speed],
			"speed",
			0,
			INK,
			GOLD,
			49,
			21
		)
		if t and not aiming:
			inspect(t)
		else:
			var c = Vector2(w / 2, h - (135 if portrait else 56))
			var caption = "Aim at a tower   ×" if aiming else "FOCUS   %d / 100" % int(g.energy)
			button(
				c,
				224,
				caption,
				"focus",
				0,
				INK,
				FOAM,
				53,
				22,
				aiming or (g.energy >= g.cost() and g.focused <= 0)
			)
			draw_rect(Rect2(c.x - 99, c.y + 15, 1.98 * g.energy, 3), FOAM)
	else:
		label("The tide recedes", Vector2(w / 2, h - 128), 26, PAPER, SIGN)


func inspect(t):
	var plan = g.phase == "plan"
	var width = minf(518, w - 14)
	var c = Vector2(w * .5, h - (215 if portrait else 99))
	paper(rect(c, width, 171))
	var key = "weapon" + str(t.kind) if not t.branch else "upgrade%d%d" % [t.kind, t.branch - 1]
	icon(key, c + Vector2(-width / 2 + 55, -35), 84)
	var title = t.path if t.branch else B.WEAPONS[t.kind].name
	label("%s   ·   LV %d" % [title, t.rank], c + Vector2(23, -58), 21, INK, SIGN, width - 168)
	var stats = B.WEAPONS[t.kind] if not t.branch else B.PATHS[t.kind][t.branch - 1]
	label("Beam · " + stats.special, c + Vector2(28, -28), 16, INK, TEXT, width - 151)
	button(c + Vector2(width / 2 - 25, -60), 31, "×", "cancel", 0, INK, PAPER, 30, 18)
	button(
		c + Vector2(0, 12),
		width - 36,
		"TARGET  ·  " + B.PRIORITIES[t.priority].to_upper() + "   ›",
		"priority",
		0,
		INK,
		FOAM,
		33,
		17
	)
	if plan:
		var dx = (width - 26) / 3
		var cost = g.price(t)
		button(
			c + Vector2(-dx, 54),
			dx - 6,
			"MAX" if t.rank == 3 else "UPGRADE  " + str(cost),
			"upgrade",
			0,
			RUST,
			PAPER,
			37,
			17,
			t.rank < 3 and g.gold >= cost
		)
		button(c + Vector2(0, 54), dx - 6, "MOVE", "move", 0, INK, PAPER, 37, 17, not g.relocated)
		button(
			c + Vector2(dx, 54), dx - 6, "SELL  " + str(g.resale(t)), "sell", 0, INK, GOLD, 37, 17
		)
	else:
		button(
			c + Vector2(0, 54),
			width - 36,
			"FOCUS HERE  ·  " + str(g.cost()),
			"beam",
			0,
			RUST,
			PAPER,
			37,
			18,
			g.energy >= g.cost() and g.focused <= 0
		)


func words(text, center, width, px = 16, color = INK):
	var lines = PackedStringArray()
	var current = ""
	for word in text.split(" "):
		if (
			TEXT.get_string_size(current + " " + word, HORIZONTAL_ALIGNMENT_LEFT, -1, px).x > width
			and current
		):
			lines.append(current)
			current = ""
		current = (current + " " + word).strip_edges()
	lines.append(current)
	for i in lines.size():
		label(
			lines[i],
			center + Vector2(0, (i - (lines.size() - 1) * .5) * (px + 3)),
			px,
			color,
			TEXT,
			width
		)


func option_row(c, width, art, title, info, cmd = "", index = 0, enabled = true):
	var r = rect(c, width, 93)
	cut(r, Color("f1d69d") if enabled else Color("decdb2"), LINE)
	var p = c
	var space = width - 24
	if art:
		icon(art, c + Vector2(-width / 2 + 43, 0), 66)
		p.x += 34
		space -= 76
	label(title, p - Vector2(0, 24), 17, INK, SIGN, space)
	words(info, p + Vector2(0, 13), space, 15, RUST if cmd else INK)
	if cmd != "" and enabled:
		hit(r, cmd, index)


func chart_print(center):
	var chart = g.chart
	var scale_map = 4.4
	cut(rect(center, 147, 112), Color("b0d6c8"), LINE)
	for level in range(4, -1, -1):
		var points = PackedVector2Array()
		for j in 97:
			var a = TAU * j / 96
			var radius = 6.65 + 1.94 * level + chart.edge(a)
			points.append(center + Vector2(cos(a), .76 * sin(a)) * radius * scale_map)
		if level <= g.level:
			draw_colored_polygon(points, Color("f0d69f"))
		draw_polyline(
			points,
			Color("286166") if level <= g.level else Color("609d96"),
			1.8 if level == g.level else .75,
			true
		)
	for i in 2:
		var road = chart.roads[i]
		var landing = road.ends[g.level]
		var route = PackedVector2Array()
		for j in range(road.distances.bsearch(landing.d)):
			route.append(center + road.points[j] * scale_map)
		var p = center + landing.p * scale_map
		route.append(p)
		draw_polyline(route, INK, 1.5, true)
		if i == 0 or g.level >= g.second_landing():
			draw_circle(p, 5, PAPER)
			draw_circle(p, 4, RED)
	for spot in chart.sites:
		if spot.level <= g.level:
			var p = center + spot.p * scale_map
			draw_circle(p, 3, INK)
			draw_circle(p, 1.9, PAPER)
	var p = center + main.Chart.BEACON * scale_map
	draw_rect(Rect2(p - Vector2(3, 8), Vector2(6, 10)), PAPER)
	draw_rect(Rect2(p - Vector2(3, 8), Vector2(6, 10)), INK, false, 1)
	poly([p - Vector2(5, 8), p - Vector2(0, 14), p + Vector2(5, -8)], RUST)


func dialog():
	var lock = sheet in ["draft", "discovery", "won", "lost"]
	var closeup = sheet == "discovery"
	var c = Vector2(w / 2, h / 2)
	var width = minf(w - 28, 498)
	var rows = B.WAVES[g.level]
	var height = (
		{
			"guide": 483,
			"pause": 442,
			"roster": 553,
			"chart": 625,
			"inventory": 534,
			"refit": 400,
			"draft": 445,
			"discovery": 414
		}
		. get(sheet, 364)
	)
	var titles = {
		"pause": "Watch paused",
		"roster": "Wave " + str(g.level + 1),
		"chart": g.chart.title,
		"inventory": "Salvage",
		"guide": "Keeper’s guide",
		"draft": "Choose a relic",
		"refit": "Choose a refit",
		"won": "The light endures",
		"lost": "Light extinguished"
	}
	var title = titles.get(sheet, "")
	var subtitle = "DROWNED COAST   ·   " + str(g.chart.number)
	if closeup:
		var key = g.chart.finds[g.level - 2].kind
		title = B.EVENTS[key].name
		subtitle = B.TIDENAMES[g.level].to_upper() + " DISCOVERY"
		if portrait:
			c.y = h - height / 2 - 17
		else:
			c.x = w * .74
			width = minf(width, w * .45)
	elif sheet == "roster":
		subtitle = "LANDING REPORT"
		height = 171 + rows.max() * 98 + 98
	elif sheet == "draft":
		subtitle = "WAVE %d CLEARED   •   +65 GOLD" % g.level
	draw_rect(Rect2(Vector2.ZERO, size), Color(0, .045, .083, .23 if closeup else .68))
	var y = c.y - height / 2
	paper(rect(c, width, height))
	var x = c.x
	width -= 42
	label(subtitle, Vector2(x, y + 28), 16, RUST, TYPE, width - 55)
	label(title, Vector2(x, y + 65), 27, INK, SIGN, width - 19)
	rule(x, y + 93, width)
	if not lock:
		button(Vector2(x + width / 2 - 5, y + 29), 32, "×", "close", 0, INK, PAPER, 31, 19)
	match sheet:
		"roster":
			for i in rows.max() + 1:
				var f = B.FOES[i]
				var description = (
					"%d health  ·  %d lighthouse damage"
					% [roundi(f.hp * (1 + .18 * g.level)), f.leak]
				)
				option_row(
					Vector2(x, y + 148 + 98 * i),
					width,
					"foe" + str(i),
					"%d × %s" % [rows.count(i), f.name],
					description
				)
			var east = 0
			for i in rows.size():
				east += g.lane(i)
			label(
				(
					"%s landing · %d       %s landing · %d"
					% [g.chart.shores[0], rows.size() - east, g.chart.shores[1], east]
				),
				Vector2(x, y + height - 35),
				17,
				INK,
				TEXT,
				width
			)
		"pause", "won", "lost":
			words(
				(
					"Wave %d of 5     •     %d defeated     •     %d health"
					% [g.level + 1, g.kills, g.hp]
				),
				Vector2(x, y + 127),
				width,
				17
			)
			var items = (
				[
					["RESUME", "close"],
					["KEEPER’S GUIDE", "guide"],
					["REPLAY ISLAND", "replay"],
					["NEW ISLAND", "restart"],
					["QUIT", "quit"]
				]
				if sheet == "pause"
				else [["REPLAY ISLAND", "replay"], ["NEW ISLAND", "restart"], ["QUIT", "quit"]]
			)
			for i in items.size():
				button(
					Vector2(x, y + 181 + i * 52),
					width - 18,
					items[i][0],
					items[i][1],
					0,
					RUST if i == 0 else INK
				)
		"chart":
			chart_print(Vector2(x - width / 2 + 74, y + 164))
			var forecast = Vector2(x + 79, y + 164)
			label(g.condition.to_upper(), forecast - Vector2(0, 48), 18, RUST)
			var detail = (
				B.CONDITIONS[g.condition] if g.condition in ["Thunderstorm", "Sea mist"] else ""
			)
			var schedule = "Both landings are open."
			if g.level < g.second_landing():
				schedule = (
					"%s first. %s opens on wave %d."
					% [g.chart.shores[0], g.chart.shores[1], g.second_landing() + 1]
				)
			words(
				(detail + " " + schedule).strip_edges(), forecast + Vector2(0, 12), width - 165, 14
			)
			for i in 3:
				var k = B.KEEPERS.keys()[i]
				option_row(
					Vector2(x, y + 282 + i * 98),
					width,
					"keeper" + str(i),
					k + ("  • SELECTED" if k == g.keeper else ""),
					B.KEEPERS[k],
					"keeper",
					i,
					g.level == 0 and g.phase == "plan"
				)
			button(Vector2(x, y + 573), width, "RETURN TO ISLAND", "close", 0, RUST)
		"draft":
			for i in 3:
				var r = g.choices[i]
				option_row(
					Vector2(x, y + 155 + i * 107),
					width,
					"relic" + str(B.RELICS.keys().find(r)),
					r,
					B.RARITY[r] + " · " + B.RELICS[r],
					"choose",
					i
				)
		"discovery":
			var event = B.EVENTS[g.chart.finds[g.level - 2].kind]
			words(event.story, Vector2(x, y + 140), width, 15)
			label("%d / 20 HEALTH       %d GOLD" % [g.hp, g.gold], Vector2(x, y + 189), 17, RUST)
			for i in 2:
				var o = event.options[i]
				var ok = not (g.chart.finds[g.level - 2].kind == "shrine" and i == 0 and g.hp <= 5)
				option_row(
					Vector2(x, y + 247 + 99 * i),
					width,
					"",
					o[0],
					o[1] if ok else "Requires more than 5 health.",
					"choose",
					i,
					ok
				)
		"refit":
			var t = g.tower(selected)
			for i in 2:
				var item = B.PATHS[t.kind][i]
				option_row(
					Vector2(x, y + 157 + 111 * i),
					width,
					"upgrade%d%d" % [t.kind, i],
					item.name,
					item.info + " Beam · " + item.special,
					"branch",
					i
				)
			label(
				"+65%% DAMAGE   ·   %d GOLD   ·   PERMANENT" % g.price(t),
				Vector2(x, y + 352),
				17,
				RUST
			)
		"inventory":
			var entries = []
			for r in g.relics:
				entries.append(["relic" + str(B.RELICS.keys().find(r)), r, B.RELICS[r]])
			for key in g.discoveries:
				var result = B.EVENTS[key].options[g.discoveries[key]]
				entries.append(["", result[0], result[1]])
			var i = 0
			for item in entries.slice(inventory_page * 3, inventory_page * 3 + 3):
				option_row(Vector2(x, y + 157 + i * 108), width, item[0], item[1], item[2])
				i += 1
			if entries.size() > 3:
				button(
					Vector2(x, y + 479),
					width,
					"NEXT PAGE   ›" if inventory_page == 0 else "‹   PREVIOUS PAGE",
					"page"
				)
		"guide":
			for i in 3:
				option_row(
					Vector2(x, y + 151 + i * 99),
					width,
					"weapon" + str(i),
					B.WEAPONS[i].name,
					B.WEAPONS[i].info + " Charged · " + B.WEAPONS[i].special
				)
			words(
				"Drag tickets to platforms or tap both. The beam charges shots. Tap a tower to refit it. Drag the sea to orbit.",
				Vector2(x, y + 431),
				width,
				15
			)


func at(p):
	for i in range(actions.size() - 1, -1, -1):
		if actions[i][0].has_point(p):
			return actions[i]
	return [Rect2(), "sea", 0]


func nearby(p):
	var best = -1
	var closest = clampf(unit * .86, 23, 81)
	for i in g.chart.sites.size():
		if g.available(i):
			var d = site(i).distance_to(p)
			if d < closest:
				closest = d
				best = i
	return best


func show_notice(text):
	message = text
	notice_until = Time.get_ticks_msec() + 1750


func hide_preview():
	if is_instance_valid(preview):
		preview.queue_free()
	preview = null
	hover = -1


func show_preview(p):
	var i = nearby(p)
	if hover == i:
		return
	hide_preview()
	hover = i
	if hover >= 0:
		var t = g.tower(selected) if moving else {"kind": kind, "rank": 1, "branch": 0}
		preview = main.assembly(t, main.get_node("Actors"))
		preview.position = main.board.sites[i].position + Vector3.UP * .3


func clear():
	hide_preview()
	kind = -1
	selected = -1
	moving = false
	aiming = false
	pressed = null
	pointer = -1
	dragged = false


func open(key):
	pressed = null
	pointer = -1
	dragged = false
	hide_preview()
	sheet = key
	main.paused = not sheet.is_empty()
	if key == "inventory":
		inventory_page = 0
	queue_redraw()


func back():
	if sheet in ["draft", "discovery", "lost", "won"]:
		return
	if sheet:
		open("")
	elif aiming or moving or selected >= 0 or kind >= 0:
		clear()
	else:
		open("pause")


func place(i):
	if g.build(kind, i):
		main.cue("build")
		clear()
	else:
		show_notice("Choose a free platform you can afford")


func action(command, arg = 0):
	if command not in ["sound", "sea", "start", "choose"]:
		main.cue("tap")
	var t = g.tower(selected)
	match command:
		"cancel", "sea":
			if not sheet:
				if command == "sea" and aiming:
					var ray = main.camera.project_ray_normal(cursor * factor)
					var origin = main.camera.project_ray_origin(cursor * factor)
					var point = Plane(Vector3.UP, 1.12).intersects_ray(origin, ray)
					if point != null:
						g.focus((Vector2(point.x, point.z) - main.Chart.BEACON).angle())
				clear()
		"close":
			open("")
		"chart", "roster", "guide", "pause", "inventory":
			open(command)
		"page":
			inventory_page = 1 - inventory_page
		"sound":
			silent = not silent
			AudioServer.set_bus_mute(0, silent)
		"start":
			clear()
			g.start()
			main.cue("bell")
		"zoom":
			main.zoom = clampf(main.zoom * pow(1.15, arg), .7, 2.5)
		"reset":
			main.reset_view()
		"keeper":
			if g.level == 0 and g.phase == "plan":
				g.keeper = B.KEEPERS.keys()[arg]
		"speed":
			main.speed = 3 - main.speed
		"focus":
			if g.energy >= g.cost() and g.focused <= 0:
				var was = aiming
				clear()
				aiming = not was
		"beam":
			g.focus(g.bearing(t))
			clear()
		"card":
			if g.phase != "plan":
				return
			if g.gold < B.WEAPONS[arg].price:
				show_notice("Not enough gold")
				return
			if t:
				selected = -1
			moving = false
			hide_preview()
			kind = arg if kind != arg else -1
			if kind >= 0 and selected >= 0:
				place(selected)
		"site":
			if aiming and g.tower(arg):
				g.focus(g.bearing(g.tower(arg)))
				clear()
			elif moving:
				if g.manage(t, "move", arg):
					clear()
				else:
					show_notice("Choose an empty platform")
			elif kind >= 0 and g.available(arg):
				place(arg)
			elif g.phase == "plan" or g.tower(arg):
				var old = selected
				clear()
				selected = arg if old != arg else -1
		"upgrade":
			if t.rank == 1:
				open("refit")
			elif g.manage(t, "upgrade"):
				main.cue("build")
		"branch":
			if g.manage(t, "upgrade", arg):
				main.cue("build")
				open("")
		"priority":
			t.priority = (t.priority + 1) % B.PRIORITIES.size()
		"sell":
			g.manage(t, "sell")
			clear()
		"move":
			moving = true
		"choose":
			g.choose(arg)
			open("discovery" if g.phase == "discovery" else "")
		"replay", "restart":
			clear()
			main.restart(g.chart.number if command == "replay" else randi_range(100000, 999999))
		"quit":
			get_tree().quit()


func press(p, id):
	if pointer != -1:
		return
	start = p
	cursor = p
	pointer = id
	pressed = at(p)
	dragged = false


func motion(p, id):
	cursor = p
	if sheet or pointer != id and pointer != -1:
		return
	if pressed:
		var delta = p - start
		if delta.length() > 7:
			dragged = true
		if dragged and pressed[1] == "card":
			var k = pressed[2]
			if g.gold < B.WEAPONS[k].price:
				return
			kind = k
			moving = false
			selected = -1
		elif dragged and pressed[1] == "sea" and kind < 0 and not moving:
			main.heading -= delta.x * .006
			main.pan.y = clampf(main.pan.y + delta.y / unit, -4, 4)
			start = p
	if kind >= 0 or moving:
		show_preview(p)


func release(p, id, canceled):
	if pointer != id or not pressed:
		return
	var a = pressed
	var was_drag = dragged
	pressed = null
	pointer = -1
	dragged = false
	if canceled:
		clear()
		return
	if was_drag and a[1] == "card":
		var i = nearby(p)
		if i >= 0 and g.gold >= B.WEAPONS[a[2]].price:
			kind = a[2]
			place(i)
		else:
			clear()
	elif not was_drag and (a[1] == "sea" or a[0].grow(5).has_point(p)):
		action(a[1], a[2])
	queue_redraw()


func pan_by(delta):
	var b = main.camera.global_basis
	main.pan -= b.x * (delta.x / unit)
	main.pan += Vector3(b.y.x, 0, b.y.z).normalized() * (delta.y / (unit * .617))
	main.pan = main.pan.limit_length(15)


func finger(event):
	var p = event.position / factor
	var id = event.index
	if event is InputEventScreenTouch:
		if event.pressed:
			touches[id] = p
			if touches.size() == 1:
				press(p, id + 1)
			elif not sheet:
				clear()
		else:
			touches.erase(id)
			release(p, id + 1, event.canceled)
	elif touches.size() == 2 and touches.has(id) and not sheet:
		var old = touches[id]
		var other = touches[touches.keys()[0] if touches.keys()[0] != id else touches.keys()[1]]
		var ratio = p.distance_to(other) / maxf(1, old.distance_to(other))
		main.zoom = clampf(main.zoom * ratio, .7, 2.5)
		pan_by((p - old) * .5)
		touches[id] = p
	elif touches.size() == 1 and pointer == id + 1:
		motion(p, id + 1)
		touches[id] = p


func handle(event):
	if event is InputEventKey and event.pressed and not event.echo:
		if event.keycode == KEY_ESCAPE:
			if dragged:
				clear()
			else:
				back()
		elif event.keycode == KEY_SPACE and sheet not in ["draft", "discovery", "won", "lost"]:
			open("pause" if not sheet else "")
		elif not sheet:
			match event.keycode:
				KEY_1, KEY_2, KEY_3:
					action("card", event.keycode - KEY_1)
				KEY_H:
					action("guide")
				KEY_F:
					if g.phase == "fight":
						action("focus")
				KEY_M:
					action("sound")
				KEY_R:
					action("reset")
				KEY_P:
					action("pause")
	elif event is InputEventMouseButton:
		var p = event.position / factor
		if panning and not event.pressed:
			panning = false
		elif (
			not sheet
			and event.pressed
			and (
				event.button_index == MOUSE_BUTTON_RIGHT
				or (event.button_index == MOUSE_BUTTON_LEFT and event.shift_pressed)
			)
		):
			pan_start = p
			panning = true
		elif event.button_index == MOUSE_BUTTON_LEFT:
			if event.pressed:
				press(p, 0)
			else:
				release(p, 0, event.canceled)
		elif event.pressed and event.button_index == MOUSE_BUTTON_RIGHT:
			back()
		elif (
			event.pressed
			and not sheet
			and event.button_index in [MOUSE_BUTTON_WHEEL_DOWN, MOUSE_BUTTON_WHEEL_UP]
		):
			action("zoom", 1 if event.button_index == MOUSE_BUTTON_WHEEL_UP else -1)
	elif event is InputEventMouseMotion:
		if panning and not sheet:
			pan_by(event.position / factor - pan_start)
			pan_start = event.position / factor
		else:
			motion(event.position / factor, 0)
	elif event is InputEventScreenTouch or event is InputEventScreenDrag:
		finger(event)
