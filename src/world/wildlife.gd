extends Node3D
## Animales del mundo: aves que se espantan, gaviotas en círculo, cangrejos, carpas, libélulas y luciérnagas.

const PROP: String = "res://assets/world/props/%s.glb"
const FLEE_M: Dictionary = {"heron": 11.0, "crow": 7.0, "gull": 9.0, "crab": 2.6}
const DRAW_M: float = 160.0

class Critter:
	var kind: String
	var node: Node3D
	var wings: Array[Node3D] = []
	var home: Vector3
	var flying: float = -1.0
	var dir: Vector3 = Vector3.FORWARD
	var phase: float = 0.0

var _critters: Array[Critter] = []
var _gulls: Array[Dictionary] = []
var _koi: Array[Dictionary] = []
var _koi_curve := Curve3D.new()
var _dragonflies: Array[GPUParticles3D] = []
var _fireflies: Array[GPUParticles3D] = []

func _ready() -> void:
	var raw := WorldData.new().raw
	for item: Variant in raw["wildlife"] as Array:
		_add_critter(item as Dictionary)
	for item: Variant in raw["flocks"] as Array:
		_add_flock(item as Dictionary)
	for p in WorldData.to_path(raw["koi"]):
		_koi_curve.add_point(p)
	for i in 14:
		_koi.append({"node": _prop("koi", 1.0 + randf() * 0.5), "at": randf() * _koi_curve.get_baked_length(), "side": randf_range(-0.6, 0.6), "speed": randf_range(0.25, 0.6)})
	for item: Variant in raw["dragonflies"] as Array:
		_dragonflies.append(_swarm(item as Array, _dragonfly_mesh(), 0.0, Color.WHITE))
	for item: Variant in raw["fireflies"] as Array:
		_fireflies.append(_swarm(item as Array, _firefly_mesh(), 0.25, Color(0.85, 1.0, 0.45)))
	var cat := GuideCat.new()
	cat.name = "GuideCat"
	add_child(cat)
	cat.winding_key = get_node("../Apeadero/WindingKey") as Node3D
	cat.setup(raw["cat"] as Array)
	_on_chapter(GameState.current_chapter, "")
	EventBus.chapter_changed.connect(_on_chapter)

func _on_chapter(chapter: int, _title: String) -> void:
	for swarm in _dragonflies:
		swarm.emitting = chapter <= 3
	for swarm in _fireflies:
		swarm.emitting = chapter >= 6

func _process(delta: float) -> void:
	var camera := get_viewport().get_camera_3d()
	if camera == null:
		return
	var eye := camera.global_position
	var t := Time.get_ticks_msec() * 0.001
	for critter in _critters:
		_tick_critter(critter, eye, delta)
	for gull in _gulls:
		var node := gull["node"] as Node3D
		var a: float = t * float(gull["speed"]) + float(gull["offset"])
		var center := gull["center"] as Vector3
		var r: float = float(gull["radius"]) * (1.0 + 0.22 * sin(a * 1.7 + float(gull["offset"])))
		var next := center + Vector3(cos(a) * r, sin(a * 2.3 + float(gull["offset"])) * 3.0 + float(gull["high"]), sin(a) * r)
		var dir := next - node.global_position
		if dir.length_squared() > 0.0001:
			node.rotation = Vector3(0.0, atan2(-dir.x, -dir.z), 0.24)
		node.global_position = next
		# Aletean un rato y planean otro.
		var flap := sin(t * 7.5 + float(gull["offset"]) * 9.0) * smoothstep(0.1, 0.7, sin(t * 0.5 + float(gull["offset"]) * 3.0))
		var wings := gull["wings"] as Array
		(wings[0] as Node3D).rotation.z = 0.12 + flap * 0.55
		(wings[1] as Node3D).rotation.z = -0.12 - flap * 0.55
	var length := _koi_curve.get_baked_length()
	for fish in _koi:
		var at: float = fposmod(float(fish["at"]) + float(fish["speed"]) * delta, length)
		fish["at"] = at
		var pos := _koi_curve.sample_baked(at)
		var ahead := _koi_curve.sample_baked(minf(at + 0.4, length))
		var fwd := ahead - pos
		if fwd.length_squared() < 0.0001:
			continue
		fwd = fwd.normalized()
		var node := fish["node"] as Node3D
		var wiggle := sin(t * 5.0 + at * 3.0)
		node.position = pos + fwd.cross(Vector3.UP) * (float(fish["side"]) + 0.06 * wiggle)
		node.rotation.y = atan2(-fwd.x, -fwd.z) + 0.16 * wiggle

func _tick_critter(c: Critter, eye: Vector3, delta: float) -> void:
	var dist := eye.distance_to(c.node.global_position)
	c.node.visible = dist < DRAW_M
	if not c.node.visible:
		if c.flying >= 0.0 and eye.distance_to(c.home) > 60.0:
			c.flying = -1.0
			c.node.global_position = c.home
			_show_wings(c, false)
		return
	c.phase += delta
	if c.flying < 0.0:
		if c.kind != "crab":
			c.node.rotation.x = 0.05 * maxf(0.0, sin(c.phase * 0.9)) if c.kind == "crow" else 0.0
		if GameState.in_gameplay and dist < float(FLEE_M[c.kind]):
			c.flying = 0.0
			c.dir = (c.node.global_position - eye)
			c.dir.y = 0.0
			c.dir = c.dir.normalized().rotated(Vector3.UP, randf_range(-0.6, 0.6))
			if c.kind != "crab":
				AudioManager.play_at("caw" if c.kind == "crow" else "flap", c.node.global_position, 40.0)
				_show_wings(c, true)
		return
	c.flying += delta
	if c.kind == "crab":
		var speed := 1.1 * maxf(0.0, 1.0 - c.flying / 1.4)
		c.node.global_position += c.dir * speed * delta
		# Los cangrejos corren de lado.
		c.node.rotation.y = atan2(-c.dir.x, -c.dir.z) + PI * 0.5
		if c.flying > 2.5:
			c.flying = -1.0
		return
	var climb := 2.6 if c.flying < 2.5 else 0.9
	c.node.global_position += (c.dir * minf(2.0 + c.flying * 2.5, 9.0) + Vector3.UP * climb) * delta
	c.node.rotation = Vector3(0.35 if c.kind == "heron" else 0.1, atan2(-c.dir.x, -c.dir.z), 0.0)
	var beat := sin(c.phase * (7.0 if c.kind == "heron" else 13.0)) * 0.75
	c.wings[0].rotation.z = 0.15 + beat
	c.wings[1].rotation.z = -0.15 - beat

func _show_wings(c: Critter, shown: bool) -> void:
	for wing in c.wings:
		wing.visible = shown

func _add_critter(item: Dictionary) -> void:
	var c := Critter.new()
	c.kind = str(item["kind"])
	c.node = _prop("bird_body" if c.kind == "gull" else c.kind, {"heron": 1.0, "crow": 1.25, "gull": 1.15, "crab": 1.6}[c.kind])
	c.home = WorldData.to_vec3(item["p"])
	c.node.global_position = c.home
	c.node.rotation.y = deg_to_rad(float(item["ry"]))
	c.phase = randf() * 10.0
	if c.kind != "crab":
		var high: float = {"heron": 0.62, "crow": 0.16, "gull": 0.02}[c.kind]
		var span: float = {"heron": 1.6, "crow": 0.75, "gull": 1.0}[c.kind]
		c.wings = _add_wings(c.node, high, span, c.kind == "crow")
		_show_wings(c, false)
	_critters.append(c)

func _add_flock(item: Dictionary) -> void:
	for i in int(item["count"]):
		var node := _prop("bird_body", 1.15)
		var offset := randf() * TAU
		_gulls.append({
			"node": node, "wings": _add_wings(node, 0.02, 1.0, false), "center": WorldData.to_vec3(item["center"]),
			"radius": float(item["radius"]) * randf_range(0.35, 1.1), "offset": offset, "speed": randf_range(0.10, 0.19), "high": randf_range(-4.0, 6.0),
		})

func _add_wings(parent: Node3D, high: float, size: float, dark: bool) -> Array[Node3D]:
	var out: Array[Node3D] = []
	for side: float in [1.0, -1.0]:
		var wing := (load(PROP % "bird_wing") as PackedScene).instantiate() as Node3D
		wing.position = Vector3(0.0, high, 0.0)
		# El ala izquierda es la derecha girada, no reflejada: así no se invierten las caras.
		wing.scale = Vector3.ONE * size
		if side < 0.0:
			var holder := Node3D.new()
			holder.position = wing.position
			wing.position = Vector3.ZERO
			wing.rotation.y = PI
			holder.add_child(wing)
			parent.add_child(holder)
			out.append(holder)
		else:
			parent.add_child(wing)
			out.append(wing)
		WorldMaterials.apply(wing)
		if dark:
			for node in wing.find_children("*", "MeshInstance3D", true, false):
				(node as MeshInstance3D).material_override = WorldMaterials.get_material("paint_black")
	return out

func _prop(prop: String, size: float) -> Node3D:
	var node := (load(PROP % prop) as PackedScene).instantiate() as Node3D
	node.scale = Vector3.ONE * size
	add_child(node)
	WorldMaterials.apply(node)
	return node

func _dragonfly_mesh() -> Mesh:
	return WorldMaterials.mesh_of(PROP % "dragonfly")

func _firefly_mesh() -> Mesh:
	var dot := SphereMesh.new()
	dot.radius = 0.022
	dot.height = 0.044
	dot.radial_segments = 6
	dot.rings = 3
	var mat := StandardMaterial3D.new()
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.albedo_color = Color(0.92, 1.0, 0.55)
	mat.emission_enabled = true
	mat.emission = Color(0.80, 1.0, 0.38)
	mat.emission_energy_multiplier = 3.0
	mat.vertex_color_use_as_albedo = true
	dot.material = mat
	return dot

func _swarm(item: Array, mesh: Mesh, pulse: float, tint: Color) -> GPUParticles3D:
	var particles := GPUParticles3D.new()
	particles.position = Vector3(item[0], item[1], item[2])
	particles.amount = int(item[3])
	particles.lifetime = 9.0
	particles.preprocess = 9.0
	particles.draw_pass_1 = mesh
	particles.visibility_aabb = AABB(Vector3(-22.0, -5.0, -22.0), Vector3(44.0, 12.0, 44.0))
	particles.visibility_range_end = 70.0
	var motion := ParticleProcessMaterial.new()
	motion.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	motion.emission_box_extents = Vector3(15.0, 1.4, 15.0)
	motion.direction = Vector3(1.0, 0.1, 0.4)
	motion.spread = 180.0
	motion.initial_velocity_min = 0.2
	motion.initial_velocity_max = 0.7
	motion.gravity = Vector3.ZERO
	motion.turbulence_enabled = true
	motion.turbulence_noise_strength = 1.4
	motion.turbulence_noise_scale = 3.0
	motion.color = tint
	motion.particle_flag_align_y = false
	if pulse > 0.0:
		var size := Curve.new()
		for i in 7:
			size.add_point(Vector2(float(i) / 6.0, 0.0 if i % 2 == 0 else 1.0))
		var tex := CurveTexture.new()
		tex.curve = size
		motion.scale_curve = tex
	particles.process_material = motion
	add_child(particles)
	return particles
