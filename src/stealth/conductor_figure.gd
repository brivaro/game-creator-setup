class_name ConductorFigure
extends Node3D
## Cuerpo del Revisor. Mezcla las poses del generador (tools/world/conductor.mjs) y les suma lo que las hace vivas:
## la cabeza que te sigue sin mover el cuerpo, los tics, los dedos que tamborilean, el abrigo que se queda atrás
## y el farol colgando a plomo. Lo usan el perseguidor y todas sus apariciones.

signal stepped(dragging: bool)

const MODEL: String = "res://assets/world/props/conductor.glb"
const DATA: String = "res://assets/world/conductor.json"
## Metros por ciclo completo (dos pasos). Casan con las poses: con otro valor, los pies patinan.
const WALK_CYCLE_M: float = 1.62
const RUN_CYCLE_M: float = 2.9
const SKIRTS: int = 8
const MAX_TURN: float = 2.3
const FACE: Vector3 = Vector3(0.0, 0.10, -0.09)
const MOUTH: Vector3 = Vector3(0.0, 0.035, -0.05)

static var _names: PackedStringArray = PackedStringArray()
static var _index: Dictionary = {}
static var _rots: Dictionary = {}
static var _moves: Dictionary = {}

var lamp: OmniLight3D
## Con false no suena: para sombras, reflejos y figuras lejanas.
var audible: bool = false

var _skel: Skeleton3D
var _ids: PackedInt32Array = PackedInt32Array()
var _rest: PackedVector3Array = PackedVector3Array()
var _rot: Array[Quaternion] = []
var _off: PackedVector3Array = PackedVector3Array()
var _materials: Array[ShaderMaterial] = []
var _tongue: MeshInstance3D
var _lamp_mesh: MeshInstance3D

var _held: String = ""
var _rate: float = 5.0
var _phase: float = 0.0
var _time: float = 0.0
var _snap: float = 0.0
var _mouth: float = 0.0
var _gaze_on: bool = false
var _gaze: Vector3 = Vector3.ZERO
var _yaw: float = 0.0
var _pitch: float = 0.0
var _twitch: Vector3 = Vector3.ZERO
var _twitch_in: float = 4.0
var _swing: Vector2 = Vector2.ZERO
var _swing_v: Vector2 = Vector2.ZERO
var _drag: Vector2 = Vector2.ZERO
var _last_pos: Vector3 = Vector3.INF
var _last_vel: Vector3 = Vector3.ZERO

## visual_layer permite que solo lo vea una cámara concreta (telescopio, espejo).
static func build(visual_layer: int = 1, with_lamp: bool = true) -> ConductorFigure:
	_load_poses()
	var fig := ConductorFigure.new()
	var model := (load(MODEL) as PackedScene).instantiate() as Node3D
	fig.add_child(model)
	WorldMaterials.apply(model)
	fig._skel = model.find_children("*", "Skeleton3D", true, false)[0] as Skeleton3D
	fig._bind_bones()
	fig._dress(model, visual_layer, with_lamp)
	fig.pose_now("idle")
	return fig

static func _load_poses() -> void:
	if not _names.is_empty():
		return
	var raw := JSON.parse_string(FileAccess.get_file_as_string(DATA)) as Dictionary
	_names = PackedStringArray(raw["bones"] as Array)
	for i in _names.size():
		_index[_names[i]] = i
	var poses := raw["poses"] as Dictionary
	for key: String in poses:
		var flat := (poses[key] as Dictionary)["rot"] as Array
		var rots: Array[Quaternion] = []
		var moves := PackedVector3Array()
		for i in _names.size():
			rots.append(Quaternion(float(flat[i * 4]), float(flat[i * 4 + 1]), float(flat[i * 4 + 2]), float(flat[i * 4 + 3])).normalized())
			moves.append(Vector3.ZERO)
		var shift := (poses[key] as Dictionary)["move"] as Dictionary
		for bone: String in shift:
			moves[int(_index[bone])] = WorldData.to_vec3(shift[bone])
		_rots[key] = rots
		_moves[key] = moves

func _bind_bones() -> void:
	for i in _names.size():
		var id := _skel.find_bone(_names[i])
		_ids.append(id)
		_rest.append(_skel.get_bone_rest(id).origin)
		_rot.append(Quaternion.IDENTITY)
		_off.append(Vector3.ZERO)

func _dress(model: Node3D, visual_layer: int, with_lamp: bool) -> void:
	var own: Dictionary = {}
	for node in model.find_children("*", "MeshInstance3D", true, false):
		var item := node as MeshInstance3D
		item.layers = visual_layer
		# Los brazos se alargan más allá de la caja en reposo.
		item.extra_cull_margin = 1.2
		if String(item.name).begins_with("tongue"):
			_tongue = item
			item.visible = false
		elif String(item.name).begins_with("lamp"):
			item.visible = with_lamp
			_lamp_mesh = item
		for i in item.mesh.get_surface_count():
			var source := item.mesh.surface_get_material(i) as ShaderMaterial
			if source == null:
				continue
			if not own.has(source):
				own[source] = source.duplicate()
				_materials.append(own[source] as ShaderMaterial)
			item.set_surface_override_material(i, own[source] as ShaderMaterial)
	if with_lamp:
		var hook := BoneAttachment3D.new()
		hook.bone_name = "lamp"
		_skel.add_child(hook)
		lamp = OmniLight3D.new()
		lamp.light_color = Color(0.45, 0.95, 0.92)
		lamp.light_energy = 0.9
		lamp.omni_range = 6.0
		lamp.omni_attenuation = 1.4
		lamp.position = Vector3(0.0, -0.17, -0.12)
		lamp.light_cull_mask = 0xFFFFF
		hook.add_child(lamp)

# --- Órdenes ----------------------------------------------------------------------

## Mantiene una pose; con "" vuelve a andar, correr o esperar según la velocidad. rate: rapidez del cambio.
func hold(pose: String, rate: float = 5.0) -> void:
	_held = pose
	_rate = rate

## Coloca la pose sin transición. Solo cuando nadie mira.
func pose_now(pose: String) -> void:
	_held = pose
	var rots := _rots[pose] as Array[Quaternion]
	for i in rots.size():
		_rot[i] = rots[i]
	_off = (_moves[pose] as PackedVector3Array).duplicate()
	_apply(0.0, 0.0)

func watch(point: Vector3) -> void:
	_gaze_on = true
	_gaze = point

func stop_watching() -> void:
	_gaze_on = false

func set_alert(level: float) -> void:
	for mat in _materials:
		mat.set_shader_parameter("alert_level", level)
	if lamp:
		lamp.light_energy = 0.9 + level * 1.3

## 0 cerrada, 1 desencajada.
func set_mouth(open: float) -> void:
	_mouth = open

func click() -> void:
	_snap = 1.0

func face_position() -> Vector3:
	return _skel.global_transform * _skel.get_bone_global_pose(_ids[int(_index["head"])]) * FACE

func mouth_position() -> Vector3:
	return _skel.global_transform * _skel.get_bone_global_pose(_ids[int(_index["head"])]) * MOUTH

func reveal() -> void:
	set_dissolve(1.0)
	show()
	create_tween().tween_method(set_dissolve, 1.0, 0.0, Tuning.REVEAL_SEC).set_trans(Tween.TRANS_SINE)

func set_dissolve(amount: float) -> void:
	for mat in _materials:
		mat.set_shader_parameter("dissolve", amount)
	if lamp:
		lamp.visible = amount < 0.5
		_lamp_mesh.visible = amount < 0.5

## Se deshace en billetes que se lleva el aire.
func vanish(seconds: float) -> void:
	add_child(_tickets(seconds))
	var tw := create_tween()
	tw.tween_method(set_dissolve, 0.0, 1.0, seconds)
	tw.tween_interval(1.6)
	tw.tween_callback(queue_free)

# --- Cada fotograma ------------------------------------------------------------------

## speed en m/s; alert de 0 a 1.
func animate(delta: float, speed: float, alert: float) -> void:
	_time += delta
	var running := alert > 0.9 and speed > 2.2
	var target := _rots["idle"] as Array[Quaternion]
	var shift := _moves["idle"] as PackedVector3Array
	var next := target
	var next_shift := shift
	var t := 0.0
	var rate := _rate
	if not _held.is_empty():
		target = _rots[_held] as Array[Quaternion]
		next = target
		shift = _moves[_held] as PackedVector3Array
		next_shift = shift
	elif speed > 0.12:
		var before := _phase
		_phase = fposmod(_phase + speed * delta / (RUN_CYCLE_M if running else WALK_CYCLE_M), 1.0)
		_tick_steps(before)
		var key := _phase * 4.0
		var gait := "run%d" if running else "walk%d"
		var a := gait % (int(key) % 4)
		var b := gait % ((int(key) + 1) % 4)
		t = key - floorf(key)
		target = _rots[a] as Array[Quaternion]
		next = _rots[b] as Array[Quaternion]
		shift = _moves[a] as PackedVector3Array
		next_shift = _moves[b] as PackedVector3Array
		rate = 16.0
	var k := 1.0 - exp(-rate * delta)
	for i in _rot.size():
		_rot[i] = _rot[i].slerp(target[i].slerp(next[i], t), k)
		_off[i] = _off[i].lerp(shift[i].lerp(next_shift[i], t), k)
	_tick_gaze(delta, alert)
	_tick_cloth(delta)
	_snap = move_toward(_snap, 0.0, delta * 5.0)
	_apply(delta, alert)

func _tick_steps(before: float) -> void:
	# En 0 pisa el pie izquierdo; en 0,5 llega el derecho, que lo arrastra.
	if _phase < before:
		_step(false)
	elif before < 0.5 and _phase >= 0.5:
		_step(true)

func _step(dragging: bool) -> void:
	stepped.emit(dragging)
	if audible:
		AudioManager.play_at("con_drag" if dragging else "con_step", global_position, 17.0)

func _tick_gaze(delta: float, alert: float) -> void:
	var yaw := 0.28 * sin(_time * 0.31) + 0.12 * sin(_time * 0.83)
	var pitch := 0.0
	if _gaze_on:
		var to := global_basis.inverse() * (_gaze - face_position())
		yaw = clampf(atan2(-to.x, -to.z), -MAX_TURN, MAX_TURN)
		pitch = clampf(atan2(to.y, Vector2(to.x, to.z).length()), -0.6, 0.5)
	# Gira despacio y de un tirón al final: así se nota que ya te había visto.
	var k := 1.0 - exp(-(2.2 + 5.0 * alert) * delta)
	_yaw = lerpf(_yaw, yaw, k)
	_pitch = lerpf(_pitch, pitch, k)
	_twitch_in -= delta
	if _twitch_in <= 0.0:
		_twitch_in = randf_range(2.6, 8.5) * lerpf(1.0, 0.45, alert)
		_twitch = Vector3(randf_range(-0.16, 0.22), randf_range(-0.30, 0.30), randf_range(-0.42, 0.42))
		if audible:
			AudioManager.play_at("neck_crack", face_position(), 12.0)
	_twitch = _twitch.lerp(Vector3.ZERO, 1.0 - exp(-3.4 * delta))

## El faldón y el farol van con retraso respecto al cuerpo.
func _tick_cloth(delta: float) -> void:
	if delta <= 0.0 or not is_inside_tree():
		return
	var here := global_position
	var vel := Vector3.ZERO
	if _last_pos != Vector3.INF and here.distance_to(_last_pos) < 1.5:
		vel = global_basis.inverse() * ((here - _last_pos) / delta)
	_last_pos = here
	var push := (vel - _last_vel) / delta
	_last_vel = _last_vel.lerp(vel, 1.0 - exp(-10.0 * delta))
	_drag = _drag.lerp(Vector2(clampf(vel.z * 0.09, -0.35, 0.35), clampf(-vel.x * 0.09, -0.3, 0.3)), 1.0 - exp(-5.0 * delta))
	_swing_v += (Vector2(push.z, -push.x) * 0.05 - _swing * 30.0 - _swing_v * 1.7) * delta
	_swing = (_swing + _swing_v * delta).limit_length(0.7)

func _apply(delta: float, alert: float) -> void:
	for i in _rot.size():
		_skel.set_bone_pose_rotation(_ids[i], _rot[i])
		_skel.set_bone_pose_position(_ids[i], _rest[i] + _off[i])
	if delta <= 0.0:
		return
	var breath := sin(_time * lerpf(1.0, 2.6, alert))
	_add("chest", Quaternion(Vector3.RIGHT, 0.020 * breath))
	_add("spine2", Quaternion(Vector3.RIGHT, -0.012 * breath))
	# Cuello y cabeza se reparten el giro alrededor de la vertical, esté como esté el tronco.
	var up := _chain(["hips", "spine1", "spine2", "chest"])
	for part: Array in [["neck1", 0.22], ["neck2", 0.28], ["head", 0.50]]:
		var i := int(_index[part[0]])
		var share := float(part[1])
		var turn := Quaternion(Vector3.UP, _yaw * share) * Quaternion(Vector3.RIGHT, _pitch * share)
		var local := up.inverse() * turn * up * _rot[i]
		if part[0] == "head":
			local = local * Quaternion.from_euler(_twitch)
		_skel.set_bone_pose_rotation(_ids[i], local)
		up = up * local
	for side: String in ["l", "r"]:
		var s := 1.0 if side == "l" else -1.0
		for f in range(1, 5):
			_add("%s_f%d1" % [side, f], Quaternion(Vector3.BACK, s * 0.10 * sin(_time * 2.7 - float(f) * 0.8)))
		_add("eye_" + side, Quaternion.from_euler(Vector3(0.10 * sin(_time * 7.0) * sin(_time * 0.9), 0.14 * sin(_time * 0.7 + 2.0 * sin(_time * 0.37)), 0.0)))
	var jaw := _rot[int(_index["jaw"])].get_angle() / 0.8
	var open := clampf(maxf(_mouth, jaw), 0.0, 1.0)
	_add("jaw", Quaternion(Vector3.RIGHT, -0.80 * _mouth + 0.018 * sin(_time * 41.0) * smoothstep(0.25, 0.7, alert)))
	_add("flap1", Quaternion(Vector3.RIGHT, 0.05 * breath + 0.9 * _mouth))
	_tongue.visible = open > 0.3
	_skel.set_bone_pose_scale(_ids[int(_index["tongue1"])], Vector3(1.0, 1.0, clampf((open - 0.3) / 0.6, 0.05, 1.0)))
	for i in range(1, 6):
		_add("tongue%d" % i, Quaternion(Vector3.RIGHT, 0.13 * sin(_time * 5.2 - float(i) * 0.9)))
	for i in SKIRTS:
		var flutter := 0.022 * sin(_time * 1.9 + float(i) * 1.7)
		for link: Array in [["a", 0.35], ["b", 0.45], ["c", 0.7]]:
			var w := float(link[1])
			_add("skirt%d%s" % [i, link[0]], Quaternion.from_euler(Vector3((-_drag.x + flutter) * w, 0.0, _drag.y * w)))
	for i in 5:
		_add("guest%db" % i, Quaternion.from_euler(Vector3(0.12 * sin(_time * 1.3 + float(i) * 2.0), 0.16 * sin(_time * 0.9 + float(i)), 0.0)))
	_add("punch", Quaternion(Vector3.RIGHT, 0.55 * sin(_snap * PI)))
	var hand := _chain(["hips", "spine1", "spine2", "chest", "clav_l", "arm_l", "fore_l", "hand_l"])
	_skel.set_bone_pose_rotation(_ids[int(_index["lamp"])], hand.inverse() * Quaternion.from_euler(Vector3(_swing.x, 0.0, _swing.y)))

func _add(bone: String, extra: Quaternion) -> void:
	var i := int(_index[bone])
	_skel.set_bone_pose_rotation(_ids[i], _rot[i] * extra)

func _chain(bones: Array) -> Quaternion:
	var q := Quaternion.IDENTITY
	for bone: String in bones:
		q = q * _rot[int(_index[bone])]
	return q

func _tickets(seconds: float) -> GPUParticles3D:
	var out := GPUParticles3D.new()
	var process := ParticleProcessMaterial.new()
	process.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	process.emission_box_extents = Vector3(0.24, 0.95, 0.18)
	process.direction = Vector3(0.3, 1.0, 0.2)
	process.spread = 70.0
	process.initial_velocity_min = 0.3
	process.initial_velocity_max = 1.5
	process.angular_velocity_min = -220.0
	process.angular_velocity_max = 220.0
	process.gravity = Vector3(0.35, -0.45, 0.1)
	process.damping_min = 0.4
	process.damping_max = 1.1
	var quad := SurfaceTool.new()
	quad.begin(Mesh.PRIMITIVE_TRIANGLES)
	for v: Vector2 in [Vector2(0, 0), Vector2(1, 0), Vector2(1, 1), Vector2(0, 0), Vector2(1, 1), Vector2(0, 1)]:
		quad.set_normal(Vector3.BACK)
		quad.set_uv(Vector2(0.004 + v.x * 0.242, 0.129 + (1.0 - v.y) * 0.117))
		quad.add_vertex(Vector3((v.x - 0.5) * 0.06, (v.y - 0.5) * 0.031, 0.0))
	out.draw_pass_1 = quad.commit()
	out.material_override = WorldMaterials.get_material("con_ticket")
	out.process_material = process
	out.amount = 90
	out.lifetime = seconds + 1.5
	out.explosiveness = 0.35
	out.one_shot = true
	out.position.y = 1.15
	out.emitting = true
	return out
