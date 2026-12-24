extends RefCounted
## Fixed-step game state. Rendering and input never advance a projectile.
const B = preload("res://game/book.gd")
const Chart = preload("res://game/chart.gd")
signal fired(shot)
signal breached
signal defeated(enemy)
var chart
var rewards
var condition
var keeper = "Lamplighter"
var phase = "plan"
var level = 0
var hp = 20
var gold = 150
var kills = 0
var relocated = false
var angle = -0.32
var energy = 100.0
var focused = 0.0
var tide = 0.0
var time = 0.0
var relics = []
var choices = []
var discoveries = {}
var towers = []
var enemies = []
var flights = []
var spawned = 0
var next = 0.0
var sequence = 0


func _init(number):
	chart = Chart.new(number)
	rewards = Chart.Stream.new(number ^ 0xb37592)
	condition = B.CONDITIONS.keys()[rewards.pick(B.CONDITIONS.size())]


func second_landing():
	return 1 if condition == "Spring tide" else 2


func lane(index):
	return int(
		(
			level >= second_landing()
			and index % 2 == 1
			and not (discoveries.get("wall") == 0 and index % 4 == 1)
		)
	)


func cost():
	return 40 if keeper == "Lamplighter" else 50


func price(t):
	return (65 if t.rank == 1 else 110) - (20 if discoveries.get("ruins") == 0 else 0)


func resale(t):
	return floori(t.paid * 0.8)


func reach(kind, site):
	var s = chart.sites[site]
	var visibility = 1.16 if s.high else (0.9 if condition == "Sea mist" else 1.0)
	var coast = 1.25 if s.level > 0 and discoveries.get("ruins") == 1 else 1.0
	return B.WEAPONS[kind].range * visibility * coast * (1.2 if "Spyglass" in relics else 1.0)


func tower(site):
	for t in towers:
		if t.site == site:
			return t
	return null


func available(site):
	return (
		site >= 0
		and site < chart.sites.size()
		and chart.sites[site].level <= level
		and tower(site) == null
	)


func build(kind, site):
	if phase != "plan" or kind < 0 or kind >= 3 or not available(site):
		return false
	var paid = B.WEAPONS[kind].price
	if gold < paid:
		return false
	gold -= paid
	sequence += 1
	towers.append(
		{
			"id": sequence,
			"site": site,
			"kind": kind,
			"rank": 1,
			"branch": 0,
			"path": "",
			"paid": paid,
			"priority": 0,
			"charged": false,
			"cool": 0.0,
			"angle": 0.0,
			"last": -10.0
		}
	)
	return true


func manage(t, action, choice = -1):
	if phase != "plan" or t == null or t not in towers:
		return false
	match action:
		"sell":
			gold += resale(t)
			towers.erase(t)
		"upgrade":
			var amount = price(t)
			if amount > gold or t.rank >= 3:
				return false
			if t.rank == 1:
				if choice not in [0, 1]:
					return false
				t.path = B.PATHS[t.kind][choice].name
				t.branch = choice + 1
			elif choice != -1:
				return false
			gold -= amount
			t.paid += amount
			t.rank += 1
		"move":
			if relocated or not available(choice):
				return false
			t.site = choice
			relocated = true
		_:
			return false
	return true


func start():
	if phase != "plan":
		return
	phase = "fight"
	spawned = 0
	next = 0.0
	for t in towers:
		t.cool = 0
		t.charged = false


func beams():
	return [angle, angle + PI] if "Broken Lens" in relics else [angle]


func bearing(t):
	return (chart.sites[t.site].p - Chart.BEACON).angle()


func focus(direction):
	if phase != "fight" or energy < cost() or focused > 0:
		return
	energy -= cost()
	focused = 2.0
	angle = direction
	for t in towers:
		for a in beams():
			if cos(bearing(t) - a) > cos(0.28):
				t.charged = true


func draft():
	var pool = B.RELICS.keys().filter(func(r): return r not in relics)
	choices = []
	for i in 3:
		var total = 0
		for r in pool:
			total += B.WEIGHTS[B.RARITY[r]]
		var draw = rewards.roll() * total
		for r in pool:
			draw -= B.WEIGHTS[B.RARITY[r]]
			if draw < 0:
				choices.append(r)
				pool.erase(r)
				break


func choose(index):
	if phase == "draft" and index >= 0 and index < choices.size():
		var r = choices[index]
		relics.append(r)
		if r == "Treasure Map":
			gold += 95
		phase = "discovery" if level in [2, 3] else "plan"
	elif phase == "discovery" and index in [0, 1]:
		var key = chart.finds[level - 2].kind
		if key == "shrine" and index == 0 and hp <= 5:
			return
		discoveries[key] = index
		if key == "wreck" and index == 0:
			gold += 80
		if key == "wall" and index == 1:
			hp = mini(20, hp + 10)
		if key == "treasure" and index == 0:
			gold += 65
		if key == "shrine":
			if index == 0:
				hp -= 5
			else:
				hp = mini(20, hp + 4)
				energy = 100
		phase = "plan"


func score(e, t, origin):
	return [e.d, -e.d, -e.hp, e.hp, e.p.distance_to(origin)][t.priority]


func fire(t):
	var origin = chart.sites[t.site].p
	var radius = reach(t.kind, t.site)
	var targets = enemies.filter(func(e): return e.hp > 0 and e.p.distance_to(origin) <= radius)
	if targets.is_empty():
		return
	targets.sort_custom(
		func(a, b):
			var sa = score(a, t, origin)
			var sb = score(b, t, origin)
			return a.id < b.id if sa == sb else sa < sb
	)
	var target = targets[0]
	var weapon = B.WEAPONS[t.kind]
	var charged = t.charged
	var damage = weapon.damage * [1.0, 1.65, 2.55][t.rank - 1]
	if keeper == "Shipwright" and chart.sites[t.site].level > 0:
		damage *= 1.15
	if charged and discoveries.get("shrine") == 0:
		damage *= 1.75
	if charged and "Sunstone" in relics:
		damage *= 1.5
	t.angle = atan2(target.p.x - origin.x, target.p.y - origin.y)
	t.cool = weapon.delay / (1.2 if "Ship’s Bell" in relics else 1.0)
	t.charged = false
	t.last = time
	match t.kind:
		0:
			var blast = [1.0, 1.5, 0.5][t.branch] * (1.8 if "Powder Keg" in relics else 0.9)
			var flight = 0.19 + target.p.distance_to(origin) * 0.045
			launch(t, target, charged, damage, flight, blast)
			if charged:
				launch(t, target, true, damage, flight + 0.068, blast, -1)
				launch(t, target, true, damage, flight + 0.136, blast, 1)
		1:
			var twin = t.path == "Twin Hooks"
			var bolt = damage * (1.65 if "Barbed Steel" in relics else 1.0)
			launch(t, target, charged, bolt, 0.145, 0, -1 if twin else 0)
			if twin and targets.size() > 1:
				launch(t, targets[1], charged, bolt * 0.7, 0.145, 0, 1)
		2:
			var pulse = 0.0
			if t.path == "Maelstrom":
				pulse = (3.2 if charged else 1.6) + (0.6 if "Storm Bottle" in relics else 0.0)
			launch(t, target, charged, damage, 0.0, pulse)


func launch(t, e, charged, damage, duration, radius, barrel = 0):
	var shot = {
		"tower": t,
		"target": e,
		"charged": charged,
		"damage": damage,
		"start": time,
		"flight": duration,
		"radius": radius,
		"barrel": barrel,
		"points": [],
		"angle": t.angle
	}
	if duration > 0:
		flights.append(shot)
	else:
		impact(shot)
	fired.emit(shot)


func hit(e, damage):
	e.hp -= damage
	e.hit = 0.13
	if "Cold Iron" in relics:
		e.slow = 1.0


func impact(s):
	var t = s.tower
	var target = s.target
	var chain = [target]
	if s.radius > 0:
		for e in enemies:
			if e.hp > 0 and e.p.distance_to(target.p) <= s.radius:
				hit(e, s.damage * (1.75 if e == target and t.path == "Hullbreaker" else 1.0))
				if t.kind == 2 and e != target:
					chain.append(e)
	elif t.kind == 1:
		if target.hp > 0:
			hit(target, s.damage)
			if t.path == "Keelhaul":
				target.snare = 1.0
			if s.charged:
				target.pull += (
					(0.42 if target.kind == 3 else 1.85) * (2 if t.path == "Keelhaul" else 1)
				)
	else:
		var relay = t.path == "Arc Relay"
		var count = (
			(4 if relay else 3) * (2 if s.charged else 1) + (2 if "Storm Bottle" in relics else 0)
		)
		while chain.size() < count:
			var closest = null
			var distance = 2.18 * (1.5 if relay else 1.0)
			for e in enemies:
				var d = chain[-1].p.distance_to(e.p)
				if e.hp > 0 and e not in chain and d < distance:
					closest = e
					distance = d
			if not closest:
				break
			chain.append(closest)
		for e in chain:
			hit(e, s.damage)
	s.points = chain.map(func(e): return e.p)


func tick(dt):
	if phase not in ["plan", "tide", "fight"]:
		return
	time += dt
	if phase == "tide":
		tide = minf(1.0, tide + dt / 2.5)
		if tide == 1:
			phase = "draft"
			draft()
		return
	var rotation = (
		0.0
		if focused > 0
		else (
			dt
			* (1.45 if "Clockwork Heart" in relics else 1.0)
			* (0.29 if phase == "plan" else 0.88)
		)
	)
	angle = fposmod(angle + rotation, TAU)
	if phase != "fight":
		return
	energy = minf(
		100,
		(
			energy
			+ (
				dt
				* (6 if discoveries.get("wreck") == 1 else 3)
				* (1.5 if condition == "Thunderstorm" else 1.0)
			)
		)
	)
	focused = maxf(0, focused - dt)
	next -= dt
	var wave = B.WAVES[level]
	if spawned < wave.size() and next <= 0:
		var kind = wave[spawned]
		var road = lane(spawned)
		var end = chart.roads[road].ends[level]
		var health = B.FOES[kind].hp * (1 + level * 0.18)
		sequence += 1
		enemies.append(
			{
				"id": sequence,
				"p": end.p,
				"d": end.d,
				"kind": kind,
				"road": road,
				"hp": health,
				"max": health,
				"pull": 0.0,
				"slow": 0.0,
				"snare": 0.0,
				"hit": 0.0
			}
		)
		spawned += 1
		next = 1.35 - level * 0.15
	for e in enemies:
		e.slow -= dt
		e.snare = maxf(0, e.snare - dt)
		var road = chart.roads[e.road]
		if e.pull > 0:
			var step = minf(e.pull, dt * 11)
			e.d = minf(road.ends[level].d, e.d + step)
			e.pull -= step
		e.hit -= dt
		var speed = B.FOES[e.kind].speed * (0.55 if e.snare > 0 else (0.75 if e.slow > 0 else 1.0))
		e.d -= dt * speed * (1.1 if condition == "Thunderstorm" else 1.0)
		e.p = road.at(e.d)
		if e.d <= 0:
			hp = maxi(0, hp - B.FOES[e.kind].leak)
			e.hp = 0
			breached.emit()
			if hp == 0:
				phase = "lost"
				return
	for shot in flights.duplicate():
		if time >= shot.start + shot.flight:
			impact(shot)
			flights.erase(shot)
	for t in towers:
		for beam in beams():
			if fposmod(beam - bearing(t), TAU) < rotation:
				t.charged = true
		t.cool -= dt
		if t.cool <= 0:
			fire(t)
	for e in enemies.duplicate():
		if e.hp <= 0:
			if e.d > 0:
				kills += 1
				gold += 4 if discoveries.get("treasure") == 1 else 2
				defeated.emit(e)
			enemies.erase(e)
	if enemies.is_empty() and flights.is_empty() and spawned == wave.size():
		focused = 0
		if level == 4:
			phase = "won"
			return
		gold += 65
		if keeper == "Warden":
			hp = mini(20, hp + 2)
		relocated = false
		phase = "tide"
		tide = 0.0
		level += 1
