extends RefCounted
const Chart = preload("res://game/chart.gd")
const OCEAN = preload("res://game/ocean.gdshader")
const ASSETS = preload("res://assets/Coast.glb")
const BEACON = Chart.BEACON
var meshes = {}
var chart
var root
var water
var boat
var sites = []
var finds = []
var gulls = []
var rng
var batches = {}
var paint = StandardMaterial3D.new()
var surface = SurfaceTool.new()
var scale_color = Color.WHITE


func _init():
	var bank = ASSETS.instantiate()
	for part in bank.find_children("*", "MeshInstance3D", true, false):
		meshes[str(part.name)] = part.mesh
	bank.free()
	paint.vertex_color_use_as_albedo = true
	paint.vertex_color_is_srgb = true
	paint.cull_mode = BaseMaterial3D.CULL_DISABLED
	paint.roughness = 0.97
	print("Coast library: ", meshes.size(), " meshes")
	var enamel = ShaderMaterial.new()
	enamel.shader = preload("res://game/enamel.gdshader")
	for key in meshes:
		meshes[key].surface_set_material(0, enamel)
	meshes["Rock"] = _stone()


func model(key, parent, position = Vector3.ZERO):
	var obj = MeshInstance3D.new()
	obj.mesh = meshes[key]
	obj.name = key
	parent.add_child(obj)
	obj.position = position
	return obj


func world(p, y):
	return Vector3(p.x, y, p.y)


func build(parent, c):
	root = parent
	chart = c
	rng = Chart.Stream.new(c.number ^ 0x592a0)
	_land()
	_decorate()
	model("Beacon", root, world(BEACON, Chart.LEVEL[0]))
	model("Jetty", root, Vector3(1.5, 0.22, 4.94)).rotation.y = 0.32
	boat = model("Cutter", root)
	for s in chart.sites:
		sites.append(model("High" if s.high else "Plinth", root, world(s.p, s.y)))
	for d in chart.finds:
		finds.append(model(d.kind, root, world(d.p, Chart.LEVEL[d.level])))
	for i in 6:
		var bird = Node3D.new()
		root.add_child(bird)
		for j in 3:
			model("Gull" + str(j), bird).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		gulls.append(bird)
	water = MeshInstance3D.new()
	water.name = "Sea"
	water.mesh = PlaneMesh.new()
	water.mesh.size = Vector2(220, 220)
	water.material_override = ShaderMaterial.new()
	water.material_override.shader = OCEAN
	water.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	root.add_child(water)


func update(g, time):
	var t = smoothstep(0, 1, g.tide) if g.phase == "tide" else 1.0
	var y = lerpf(Chart.SEA[maxi(0, g.level - 1)], Chart.SEA[g.level], t)
	water.position.y = y
	water.material_override.set_shader_parameter("clock", time)
	var bob = sin(time * 1.92) * clampf((y + 1.27) * 4, 0, 1)
	boat.position = Vector3(3.61, maxf(-1.26, y + 0.027 * bob), 6.67)
	boat.rotation = Vector3(0.06 * bob, 0.26, 0.034 * bob)
	for i in sites.size():
		sites[i].visible = Chart.LEVEL[chart.sites[i].level] > y
	for i in finds.size():
		finds[i].visible = Chart.LEVEL[chart.finds[i].level] > y
	for i in gulls.size():
		var bird = gulls[i]
		var a = time * 0.055 + (2.75 if i < 3 else -0.63) + i * 0.071
		var r = 8.9 + (i % 3) * 0.59
		bird.position = Vector3(r * cos(a), 2.66 + 0.32 * sin(i * 4 + time), r * sin(a) * 0.88)
		bird.rotation.y = -a
		var flap = 0.36 * sin(time * 5 + i) * clampf(1.44 * sin(0.93 * time + i), 0, 1)
		bird.get_child(0).rotation.z = -0.085 - flap
		bird.get_child(1).rotation.z = 0.085 + flap


func triangle(a, b, c, color):
	var normal = (c - a).cross(b - a).normalized()
	if normal.y < 0:
		var swap = b
		b = c
		c = swap
		normal = -normal
	surface.set_normal(normal)
	surface.set_color(color)
	for point in [a, b, c]:
		surface.add_vertex(point)


func _patch(a, b, c, palette):
	var slope = maxf(absf(a.y - b.y), maxf(absf(a.y - c.y), absf(b.y - c.y)))
	var n = 0.49 + 0.2 * sin(a.x * 2.3 + a.z) + 0.15 * sin(a.x - a.z * 3) + rng.roll() * 0.16
	var pigment = palette[0].lerp(palette[1], n)
	if slope > 0.05:
		pigment = (
			Color("776572").lerp(Color("e1b877"), 0.14 + n * 0.44)
			if slope > 0.16
			else Color("c7aa78")
		)
	triangle(a, b, c, pigment.darkened(rng.roll() * 0.04))


func _land():
	var palette = [
		[Color("6ba449"), Color("b2c853")],
		[Color("a16b35"), Color("f0bf59")],
		[Color("509a98"), Color("e2f4ed")]
	][chart.biome]
	surface.begin(Mesh.PRIMITIVE_TRIANGLES)
	var prev = []
	for i in range(-61, 62):
		var row = []
		for j in range(-79, 80):
			var p = Vector2(j + rng.roll() * 0.45, i + rng.roll() * 0.45) * 0.21
			var a = world(p, chart.ground(p))
			var k = row.size()
			if prev.size() and k and Vector2(p.x, p.y / 0.76).length() < 16.1:
				_patch(a, prev[k], row[-1], palette)
				_patch(row[-1], prev[k], prev[k - 1], palette)
			row.append(a)
		prev = row
	var ground = MeshInstance3D.new()
	ground.name = "Terraces"
	ground.mesh = surface.commit()
	ground.material_override = paint
	root.add_child(ground)
	surface.clear()
	surface.begin(Mesh.PRIMITIVE_TRIANGLES)
	for lane in 2:
		var road = chart.roads[lane]
		prev = []
		for i in range(40 * lane, road.points.size() - 1):
			var p = road.points[i]
			var side = p.direction_to(road.points[i + 1]).orthogonal()
			var strip = []
			for w in [-0.49, -0.364, -0.18, 0.0, 0.18, 0.364, 0.49]:
				var q = p + side * w * (0.99 + 0.036 * sin(2 * i) + 0.035 * rng.roll())
				strip.append(
					world(q, chart.ground(q) + (0.063 if absf(w) > 0.4 else 0.089) + lane * 0.009)
				)
			if not prev.is_empty():
				for j in 6:
					var color = Color("d6a358" if j in [0, 5] else "f7d694").darkened(
						0.039 * rng.roll()
					)
					triangle(prev[j], strip[j], strip[j + 1], color)
					triangle(prev[j], strip[j + 1], prev[j + 1], color)
			prev = strip
			if i % 2 == 0:
				var q = p + side * (rng.roll() - 0.5) * 0.57
				if chart.ground(q) > -3.4:
					scatter(
						"Rock",
						world(q, chart.ground(q) + 0.091),
						Vector3(.043 + rng.roll() * .074, .024, .058),
						Color("d4a864" if i % 3 else "fff2bc")
					)
	var roads = MeshInstance3D.new()
	roads.name = "Causeways"
	roads.mesh = surface.commit()
	roads.material_override = paint
	roads.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	root.add_child(roads)
	surface.clear()


func _stone():
	var st = SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	st.set_smooth_group(-1)
	var rings = []
	for j in 4:
		var row = []
		for i in 6:
			var a = i * TAU / 6 + j * 0.324
			var w = [0.64, 1.0, 0.84, 0.48][j]
			row.append(Vector3(w * cos(a), [-1.0, -0.13, 0.56, 0.92][j], w * sin(a)))
		rings.append(row)
	for j in 3:
		for i in 6:
			var k = (i + 1) % 6
			for p in [
				rings[j][i],
				rings[j][k],
				rings[j + 1][k],
				rings[j + 1][k],
				rings[j + 1][i],
				rings[j][i]
			]:
				st.set_color(Color.WHITE.darkened(0.22 * (1 - p.y)))
				st.add_vertex(p)
	for i in range(1, 5):
		for p in [rings[3][0], rings[3][i], rings[3][i + 1]]:
			st.set_color(Color.WHITE)
			st.add_vertex(p)
	st.generate_normals()
	var mesh = st.commit()
	mesh.surface_set_material(0, paint)
	return mesh


func scatter(key, at, scale, color = Color.WHITE):
	if not batches.has(key):
		batches[key] = []
	var basis = Basis(Vector3.UP, rng.roll() * TAU) * Basis.from_scale(scale)
	batches[key].append([Transform3D(basis, at), color])


func clear(p, r):
	if p.distance_to(BEACON) < r + 1.03 or p.distance_to(Vector2(-2.22, -1.1)) < r + .86:
		return false
	if absf(p.x - 1.55) < r + .71 and p.y > 3.32 and p.y < 7.55:
		return false
	if p.distance_to(Vector2(3.61, 6.67)) < r + 1.16:
		return false
	for s in chart.sites:
		if p.distance_to(s.p) < r + .92:
			return false
	for d in chart.finds:
		if p.distance_to(d.p) < r + 1.41:
			return false
	for road in chart.roads:
		if road.nearest(p) < r + .5:
			return false
	return true


func _decorate():
	var darks = [Color("506073"), Color("6a6770"), Color("3f5167"), Color("62636b")]
	var grass = [Color("619637"), Color("aa5826"), Color("558d91")][chart.biome]
	for k in 5:
		var count = 67 + k * 15
		for i in count:
			var a = (i + .55 * rng.roll()) * TAU / count
			var r = 6.65 + 1.94 * k + chart.edge(a) - .25 + rng.roll() * .4
			var p = Vector2(cos(a), sin(a) * .76) * r
			var w = .451 + rng.roll() * .51
			if not clear(p, .65 * w):
				continue
			var h = (1.12 if k == 0 else .711) * (.72 + rng.roll() * .38)
			var y = Chart.LEVEL[k] - .84 * h - .16 * rng.roll()
			scatter("Rock", world(p, y), Vector3(w, h, w * .9), darks[rng.pick(4)])
			if i % 3:
				scatter(
					"Rock",
					world(p, y + .885 * h),
					Vector3(.57 * w, .124, .51 * w),
					grass.lightened(.29)
				)
	for v in [
		Vector3(-8.95, .84, -3.2),
		Vector3(-9.9, .32, -2.48),
		Vector3(8.6, .77, 3.57),
		Vector3(7.8, .54, -5.2),
		Vector3(-8.1, .4, 5.96),
		Vector3(3, .36, -7.52),
		Vector3(-14, .85, -6),
		Vector3(14, .86, 6),
		Vector3(17, .98, -4),
		Vector3(-16, .65, 4),
		Vector3(5, .75, -13),
		Vector3(-5, .81, 11.45)
	]:
		var p = Vector2(v.x, v.z)
		if not clear(p, v.y * .84):
			continue
		if chart.finds.any(func(d): return p.y > d.p.y and absf(p.x - d.p.x) < 1.88 + v.y):
			continue
		var floor_y = chart.ground(p) - .42
		if floor_y < 0:
			scatter("Rock", world(p, floor_y * .5), Vector3(v.y, floor_y * -.6, v.y), darks[2])
		scatter("Rock", world(p, -.21), Vector3(v.y, .23 + v.y * 1.46, v.y), darks[0])
	for i in 79:
		var p = Vector2(rng.roll() * 11 - 5.5, -1.34 - 2.78 * rng.roll())
		if chart.ground(p) > .98 and clear(p, .36) and rng.roll() < .71:
			scatter(
				"Fir%d%d" % [chart.biome, i % 3],
				world(p, 1.04),
				Vector3.ONE * (1.07 + 1.12 * rng.roll())
			)
	for i in 2050:
		var p = Vector2(rng.roll() * 28 - 14, rng.roll() * 21 - 10.5)
		var y = chart.ground(p)
		if y not in Chart.LEVEL or not clear(p, .12):
			continue
		if i % 13 == 0 and clear(p, .32):
			scatter(
				"Fir%d%d" % [chart.biome, i % 3],
				world(p, y - .05),
				Vector3.ONE * (.42 + .65 * rng.roll())
			)
		elif i % 3:
			var w = .069 + rng.roll() * .174
			scatter(
				"Rock",
				world(p, y),
				Vector3(w, .94 * w, w),
				grass.lightened(.19 * rng.roll()) if i % 4 else darks[3]
			)
		else:
			scatter("Rock", world(p, y + .07), Vector3(.044, .133, .049), grass)
			scatter(
				"Rock",
				world(p, y + .208),
				Vector3(.067, .057, .068),
				[Color("fff9dc"), Color("ef4423"), Color("ffb938")][rng.pick(3)]
			)
	for key in batches:
		var instances = MultiMeshInstance3D.new()
		var mm = MultiMesh.new()
		mm.transform_format = MultiMesh.TRANSFORM_3D
		mm.use_colors = true
		mm.mesh = meshes[key]
		mm.instance_count = batches[key].size()
		for i in mm.instance_count:
			mm.set_instance_transform(i, batches[key][i][0])
			mm.set_instance_color(i, batches[key][i][1])
		instances.multimesh = mm
		root.add_child(instances)
	batches.clear()
