extends RefCounted
## The run seed controls the shore, two measured roads and twelve platforms.
const Book = preload("res://game/book.gd")
const BEACON = Vector2(-0.72, -1.12)
const DOCK = Vector2(1.9, 4.75)
const LEVEL = Book.LEVELS
const SEA = Book.SEAS
var number: int
var biome: int
var title: String
var shores: Array
var phases: Array
var sites: Array = []
var roads: Array = []
var finds: Array = []


class Stream:
	var state: int

	func _init(n):
		state = n & 0xffffffff

	func roll() -> float:
		state = (state * 1664525 + 1013904223) & 0xffffffff
		return state / 4294967296.0

	func pick(n):
		return int(roll() * n)


class Road:
	var points := PackedVector2Array()
	var distances := PackedFloat64Array()
	var ends: Array = []

	func _init(knots, chart):
		for i in knots.size() - 1:
			var a = knots[max(0, i - 1)]
			var b = knots[i]
			var c = knots[i + 1]
			var d = knots[min(knots.size() - 1, i + 2)]
			for j in 20:
				var p = b.cubic_interpolate(c, a, d, j / 20.0)
				distances.append(
					0.0 if points.is_empty() else distances[-1] + p.distance_to(points[-1])
				)
				points.append(p)
		for sea in SEA:
			var i = 1
			while chart.ground(points[i]) > sea:
				i += 1
			var lo = distances[i - 1]
			var hi = distances[i]
			for k in 14:
				var mid = (lo + hi) * 0.5
				if chart.ground(at(mid)) > sea:
					lo = mid
				else:
					hi = mid
			ends.append({"p": at(lo), "d": lo})

	func at(meters: float) -> Vector2:
		var i = clampi(distances.bsearch(meters), 1, distances.size() - 1)
		return points[i - 1].lerp(
			points[i], clampf(inverse_lerp(distances[i - 1], distances[i], meters), 0, 1)
		)

	func nearest(p: Vector2, limit = INF):
		var best = INF
		for i in points.size():
			if distances[i] > limit:
				break
			best = minf(best, p.distance_squared_to(points[i]))
		return sqrt(best)


func _init(n: int):
	number = n
	var rng = Stream.new(n)
	for attempt in 32:
		if _generate(rng):
			return
	_generate(Stream.new(123456))


func edge(a: float) -> float:
	var coast = (
		0.65 * sin(3 * a + phases[0])
		+ 0.45 * sin(5 * a + phases[1])
		+ 0.23 * cos(8 * a + phases[2])
		+ 0.11 * sin(14 * a + phases[3])
	)
	return coast * clampf((absf(a - 1.32) - 0.1) * 3.4, 0, 1)


func ground(p: Vector2) -> float:
	var xy = Vector2(p.x, p.y / 0.76)
	var r = xy.length() - edge(xy.angle())
	var width = 0.54 + 0.49 * clampf(absf(p.x) - 2, 0, 1)
	for i in 5:
		var slope = (r - 6.65 - i * 1.94 + width) / width
		if slope <= 0:
			return LEVEL[i]
		if slope < 1:
			return lerpf(LEVEL[i], LEVEL[i + 1] if i < 4 else -5.0, slope)
	return -5.0


func shelf(level, angle, offset):
	var r = 6.65 + level * 1.94 + edge(angle) - 1.23 - offset * 0.48
	return Vector2(cos(angle), sin(angle) * 0.76) * r


func projected(p, q, dy):
	return Vector2(p.x - q.x, (p.y - q.y) * 0.62 + dy * 0.79).length()


func _place(rng, level, lane, candidates, target = null):
	var best = null
	var score = INF
	var h = LEVEL[level]
	for p in candidates:
		if absf(ground(p) - h) > 0.025 or p.distance_to(DOCK) < 1.9 or p.distance_to(BEACON) < 2.05:
			continue
		if absf(p.x + 2.18) < 1.86 and absf(p.y + 1.05) < 1.65:
			continue
		if sites.any(
			func(s): return p.distance_to(s.p) < 2.03 or projected(p, s.p, s.y - h) < 1.56
		):
			continue
		if roads[lane].nearest(p) < 1.36 or roads[1 - lane].nearest(p) < 1.36:
			continue
		var reach = roads[lane].nearest(p, roads[lane].ends[level].d)
		if reach > 2.7:
			continue
		var crowded = false
		for r in roads:
			for i in range(level, 5):
				if projected(p, r.ends[i].p, SEA[i] - h) < 1.6:
					crowded = true
		var cost = (
			(2.6 if crowded else 0.0)
			+ (p.distance_to(target) if target != null else absf(reach - 1.95) + rng.roll() * 0.76)
		)
		if cost < score:
			score = cost
			best = p
	if best == null:
		return false
	var high = sites.size() in [2, 6, 9]
	sites.append({"p": best, "level": level, "high": high, "y": h + (0.27 if high else 0.0)})
	return true


func _generate(rng):
	sites.clear()
	finds.clear()
	roads.clear()
	biome = rng.pick(3)
	var shape = rng.pick(Book.SUMMITS.size())
	title = Book.NAMES[biome][shape]
	var summit = Book.SUMMITS[shape]
	var flip = 1 if rng.roll() < 0.5 else -1
	shores = ["West", "East"] if flip == 1 else ["East", "West"]
	phases = []
	for i in 4:
		phases.append(rng.roll() * TAU)
	for i in 2:
		var path = [summit.main, summit.side][i]
		var start = path[-1][1]
		var bend = (rng.roll() - 0.5) * 3.7
		var end = (rng.roll() - 0.5) * 9.4
		var knots = [Vector2(-0.62, -0.37)]
		for q in summit.gate + path:
			knots.append(Vector2(q[0] * flip, q[1]))
		for j in 6:
			var x = [6.48, 8.55, 10.62, 12.76, 15.2, 17.5][j]
			knots.append(
				Vector2(
					x * flip * (-1 if i == 0 else 1),
					start + (end - start) * j / 5.0 + bend * sin((j + 1) * 1.58)
				)
			)
		roads.append(Road.new(knots, self))
	var grid = []
	for x in 42:
		for z in 26:
			grid.append(Vector2(-5 + x * 0.24, -2.4 + z * 0.24))
	for i in 4:
		var pad = summit.pads[i]
		var target = Vector2(
			pad[0] * (1 if i == 2 else flip) + rng.roll() - 0.5, pad[1] + rng.roll() - 0.5
		)
		if not _place(rng, 0, 0 if i < 2 else 1, grid, target):
			return false
	for level in range(1, 5):
		for lane in 2:
			var a = PI if roads[lane].ends[level].p.x < 0 else 0.0
			var candidates = []
			for i in 110:
				candidates.append(shelf(level, a + (i - 55) * 0.018, rng.roll()))
			if not _place(rng, level, lane, candidates):
				return false
	var pool = Book.EVENTS.keys()
	for level in [2, 3]:
		var kind = pool.pop_at(rng.pick(pool.size()))
		var side = flip if level == 2 else signf(finds[0].p.x)
		var offsets = []
		for i in 50:
			offsets.append(rng.roll())
		var best = null
		for direction in [side, -side]:
			var score = 2.1
			for i in 50:
				var p = shelf(level, PI / 2 + direction * (0.06 + i * 0.018), offsets[i])
				var space = min(
					roads[0].nearest(p),
					roads[1].nearest(p),
					p.distance_to(Vector2(2.1, 6.3)),
					p.distance_to(Vector2(3.55, 6.57))
				)
				for s in sites:
					space = minf(space, s.p.distance_to(p))
				for d in finds:
					space = minf(space, d.p.distance_to(p) - 0.8)
				if space > score:
					best = p
					score = space
			if best != null:
				break
		if best == null:
			return false
		finds.append({"p": best, "kind": kind, "level": level})
	return true
