class_name ConductorFigure
extends Node3D
## Cuerpo del Revisor. Mezcla las poses del generador (tools/world/conductor.mjs) y les suma lo que las hace vivas:
## el peso sobre cada pierna, el tronco y los brazos que llegan tarde, la cabeza que te sigue sin mover el cuerpo, los tics,
## el abrigo empapado y el farol, que se calculan en el mundo. Lo usan el perseguidor y todas sus apariciones.

signal stepped(dragging: bool)

const MODEL: String = "res://assets/world/props/conductor.glb"
const DATA: String = "res://assets/world/conductor.json"
## Poses y metros de cada ciclo. Los metros casan con las poses: con otro valor, los pies patinan.
const GAITS: Dictionary = {"walk": [4, 1.62], "run": [4, 2.9], "beast": [8, 2.5]}
const SKIRTS: int = 8
const LINKS: PackedStringArray = ["a", "b", "c"]
## El último tramo del faldón sigue la línea del anterior y es algo más largo.
const HEM: float = 1.17
## Arrodillado o sentado, el faldón descansa en el suelo: manda la pose.
const SEATED: PackedStringArray = ["sit", "seiza"]
const TRUNK: Array[Array] = [["spine1", 0.35], ["spine2", 0.35], ["chest", 0.30]]
const NECK: Array[Array] = [["neck1", 0.22], ["neck2", 0.28], ["head", 0.50]]
## Dónde cae cada apoyo dentro del ciclo de la carrera baja: pie izquierdo, pie derecho y mano.
const BEAST_BEATS: Array[float] = [0.0, 0.13, 0.52]
## Parte del ciclo en la que el pie izquierdo está clavado en el suelo. El derecho, medio ciclo después.
const PLANTED: Array[float] = [0.13, 0.18, 0.43, 0.50]
const SLIP_M: float = 0.20
const MAX_TURN: float = 2.3
## Largo del brazo de un viajero hasta la muñeca, y el fondo del abrigo del que salen.
const GUEST_ARM_M: float = 0.22
const GUEST_ROOT_Z: float = 0.12
const FACE: Vector3 = Vector3(0.0, 0.10, -0.09)
const MOUTH: Vector3 = Vector3(0.0, 0.035, -0.05)

static var _names: PackedStringArray = PackedStringArray()
static var _index: Dictionary = {}
static var _rots: Dictionary = {}
static var _moves: Dictionary = {}
## Nombres de las poses de cada marcha, en orden.
static var _cycles: Dictionary = {}

var lamp: OmniLight3D
## Lo que lo lleva a él con su ropa, como un tren: la inercia se cuenta respecto a eso.
var carrier: Node3D
## Con false no suena: para sombras, reflejos y figuras lejanas.
var audible: bool = false

var _skel: Skeleton3D
var _ids: PackedInt32Array = PackedInt32Array()
var _rest: PackedVector3Array = PackedVector3Array()
## Pose mezclada, sin lo vivo: giros y desplazamientos.
var _rot: Array[Quaternion] = []
var _off: PackedVector3Array = PackedVector3Array()
## La de este fotograma, con todo sumado.
var _now: Array[Quaternion] = []
var _now_off: PackedVector3Array = PackedVector3Array()
var _parent: PackedInt32Array = PackedInt32Array()
## Muslo, espinilla y pie de cada pierna.
var _leg: Array[PackedInt32Array] = []
var _skirt: PackedInt32Array = PackedInt32Array()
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
var _coat: ConductorCoat
var _coat_near: bool = false
var _legs_now: PackedVector3Array = PackedVector3Array()
var _lamp_hang := Pendulum.new()
## El tronco y los brazos, que llegan tarde a lo que hace la cadera: cabeceo, torsión y ladeo.
var _trunk := Spring.new()
var _arms := Spring.new()
var _last: Transform3D
var _moved: bool = false
## Velocidad y giro, seguidos deprisa y despacio. La diferencia es el tirón que nota el cuerpo.
var _quick: Vector3 = Vector3.ZERO
var _slow: Vector3 = Vector3.ZERO
var _turn_quick: float = 0.0
var _turn_slow: float = 0.0
## Cuánto cojea en este ciclo. Ninguno es igual al anterior.
var _limp: float = 1.0
var _gait_mix: float = 0.0
## Lo que se agacha para pasar por una puerta.
var _stoop: float = 0.0
var _stoop_goal: float = 0.0
## Dónde se clavó cada pie. INF: está en el aire.
var _nailed := PackedVector3Array([Vector3.INF, Vector3.INF])
## De pie (0) o corriendo bajo (1).
var _low: float = 0.0
var _low_goal: float = 0.0
## Puntos del mundo a los que lleva las manos (izquierda, derecha) y cuánto tira de cada una; palm, hacia dónde mira la palma.
var _reach_at := PackedVector3Array([Vector3.ZERO, Vector3.ZERO])
var _reach_palm := PackedVector3Array([Vector3.DOWN, Vector3.DOWN])
var _reach_by: Array[float] = [0.0, 0.0]
## Lo mismo para las manos de los viajeros, y lo abierto que lleva el abrigo para que salgan.
var _guest_at := PackedVector3Array()
var _guest_by: float = 0.0
## Mirada fija: la cara queda justo de frente a lo que mira, con la cabeza ladeada.
var _stare: float = 0.0
var _stare_roll: float = 0.0
var _stretched: bool = false
var _open: float = 0.0
## Las manos de los cinco viajeros que se agarran a su abrigo. Cada una suelta cuando se devuelve lo suyo.
var _grip: Array[float] = []

## visual_layer permite que solo lo vea una cámara concreta (telescopio, espejo).
static func build(visual_layer: int = 1, with_lamp: bool = true) -> ConductorFigure:
	_load_poses()
	var fig := ConductorFigure.new()
	var model := (load(MODEL) as PackedScene).instantiate() as Node3D
	fig.add_child(model)
	WorldMaterials.apply(model)
	fig._skel = model.find_children("*", "Skeleton3D", true, false)[0] as Skeleton3D
	fig._bind_bones()
	fig._cut_coat()
	fig._dress(model, visual_layer, with_lamp)
	for id in GameState.LOST:
		fig._grip.append(0.0 if GameState.has_flag("back_" + id) else 1.0)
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
	for gait: String in GAITS:
		var names := PackedStringArray()
		for i in int((GAITS[gait] as Array)[0]):
			names.append("%s%d" % [gait, i])
		_cycles[gait] = names

func _bind_bones() -> void:
	for i in _names.size():
		var id := _skel.find_bone(_names[i])
		_ids.append(id)
		_rest.append(_skel.get_bone_rest(id).origin)
		_rot.append(Quaternion.IDENTITY)
		_off.append(Vector3.ZERO)
		_now.append(Quaternion.IDENTITY)
		_now_off.append(Vector3.ZERO)
		var up := _skel.get_bone_parent(id)
		_parent.append(-1 if up < 0 else int(_index.get(_skel.get_bone_name(up), -1)))
	for side: String in ["l", "r"]:
		_leg.append(PackedInt32Array([int(_index["thigh_" + side]), int(_index["shin_" + side]), int(_index["foot_" + side])]))
	_legs_now.resize(6)

## El abrigo sabe su corte por los huesos del faldón: anclaje, dos articulaciones y el bajo de cada cadena.
func _cut_coat() -> void:
	var cut := PackedVector3Array()
	for i in SKIRTS:
		var at := Vector3.ZERO
		for link in LINKS:
			var id := int(_index["skirt%d%s" % [i, link]])
			_skirt.append(id)
			at += _rest[id]
			cut.append(at)
		cut.append(at + _rest[_skirt[-1]] * HEM)
	_coat = ConductorCoat.new(cut)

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

## Lleva la mano "l" o "r" a un punto del mundo, con la palma hacia palm. Con weight 0 vuelve a la pose.
func reach(side: String, at: Vector3, palm: Vector3, weight: float) -> void:
	var i := 0 if side == "l" else 1
	_reach_at[i] = at
	_reach_palm[i] = palm
	_reach_by[i] = weight

## Las manos de los viajeros salen del abrigo abierto hacia cinco puntos del mundo.
func reach_guests(at: PackedVector3Array, weight: float) -> void:
	_guest_at = at
	_guest_by = weight
	_open = weight

## Con weight 1 la cara mira de frente al punto de watch(), esté como esté el cuerpo. roll: lo que ladea la cabeza.
func stare(weight: float, roll: float = 0.0) -> void:
	_stare = weight
	_stare_roll = roll

func let_go() -> void:
	_stare = 0.0
	_reach_by = [0.0, 0.0]
	_guest_by = 0.0
	_open = 0.0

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

## Deja de ser un señor: corre a cuatro apoyos, con el farol por delante. Con false se levanta.
func crawl(on: bool) -> void:
	if on == (_low_goal > 0.5):
		return
	_low_goal = 1.0 if on else 0.0
	_trunk.kick(Vector3(-5.0 if on else 3.5, 0.0, randf_range(-2.0, 2.0)))
	if audible:
		AudioManager.play_at("neck_crack", face_position(), 24.0)

## Se encoge para pasar bajo un dintel, sin dejar de andar.
func stoop(amount: float) -> void:
	_stoop_goal = amount

## 0 de pie, 1 corriendo bajo.
func lowness() -> float:
	return _low

## speed en m/s; alert de 0 a 1.
func animate(delta: float, speed: float, alert: float) -> void:
	_time += delta
	_low = move_toward(_low, _low_goal, delta / Tuning.BEAST_FOLD_SEC)
	_stoop = move_toward(_stoop, _stoop_goal * (1.0 - _low), delta * 2.4)
	var k := 1.0 - exp(-_rate * delta)
	if not _held.is_empty():
		_toward(_held, _held, 0.0, k)
		_gait_mix = move_toward(_gait_mix, 0.0, delta * 4.0)
	elif speed > 0.12 or _low > 0.0:
		_walk(delta, speed, alert > 0.9 and speed > 2.2)
	else:
		_toward("idle", "idle", 0.0, k)
		_gait_mix = move_toward(_gait_mix, 0.0, delta * 4.0)
	_tick_gaze(delta, alert)
	_snap = move_toward(_snap, 0.0, delta * 5.0)
	for i in _grip.size():
		if _grip[i] > 0.0 and GameState.has_flag("back_" + GameState.LOST[i]):
			_grip[i] = move_toward(_grip[i], 0.0, delta * Tuning.GRIP_RELEASE_RATE)
	_apply(delta, alert)

func _walk(delta: float, speed: float, running: bool) -> void:
	var gait := "run" if running else "walk"
	var bend := smoothstep(0.0, 1.0, _low)
	var before := _phase
	_phase = fposmod(_phase + speed * delta / lerpf(_cycle_m(gait), _cycle_m("beast"), bend), 1.0)
	_tick_steps(before)
	_gait_mix = move_toward(_gait_mix, 1.0 - bend, delta * 4.0)
	if bend < 1.0:
		_toward_gait(gait, 1.0 - exp(-16.0 * delta))
	if bend > 0.0:
		_toward_gait("beast", 1.0 if bend >= 1.0 else 1.0 - exp(-26.0 * bend * delta))

func _cycle_m(gait: String) -> float:
	return float((GAITS[gait] as Array)[1])

func _toward_gait(gait: String, weight: float) -> void:
	var names := _cycles[gait] as PackedStringArray
	var key := _phase * names.size()
	_toward(names[int(key) % names.size()], names[(int(key) + 1) % names.size()], key - floorf(key), weight)

## Acerca la pose mezclada al punto t entre dos poses.
func _toward(from: String, to: String, t: float, weight: float) -> void:
	var a := _rots[from] as Array[Quaternion]
	var b := _rots[to] as Array[Quaternion]
	var a_off := _moves[from] as PackedVector3Array
	var b_off := _moves[to] as PackedVector3Array
	for i in _rot.size():
		_rot[i] = _rot[i].slerp(a[i].slerp(b[i], t), weight)
		_off[i] = _off[i].lerp(a_off[i].lerp(b_off[i], t), weight)

func _tick_steps(before: float) -> void:
	if _low > 0.5:
		for i in BEAST_BEATS.size():
			if fposmod(BEAST_BEATS[i] - before, 1.0) < fposmod(_phase - before, 1.0):
				stepped.emit(i == 2)
				if audible:
					AudioManager.play_at("con_slap" if i == 2 else "con_step", global_position, 30.0)
		return
	# En 0 pisa el pie izquierdo; en 0,5 llega el derecho, que lo arrastra.
	if _phase < before:
		_limp = randf_range(0.55, 1.55)
		if _limp > 1.45:
			_trunk.kick(Vector3(-1.4, 0.0, -0.9))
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

func _apply(delta: float, alert: float) -> void:
	for i in _rot.size():
		_now[i] = _rot[i]
		_now_off[i] = _off[i]
	if delta > 0.0:
		_tick_weight(delta)
		_bear_weight()
		_bring_alive(alert)
		_tick_reach()
	else:
		_moved = false
		_coat.forget()
		_lamp_hang.forget()
	for i in _now.size():
		_skel.set_bone_pose_rotation(_ids[i], _now[i])
		_skel.set_bone_pose_position(_ids[i], _rest[i] + _now_off[i])
	if delta > 0.0:
		_hang(delta)

## Sitio donde se calcula lo que cuelga: el mundo, o aquello que lo lleva. Sin la escala, que solo lo aplana para hacer de sombra.
func _place() -> Transform3D:
	var at := global_transform if carrier == null else carrier.global_transform.affine_inverse() * global_transform
	return Transform3D(at.basis.orthonormalized(), at.origin)

## Al arrancar el tronco se queda atrás, al parar se le va hacia delante y al girar los hombros llegan después.
func _tick_weight(delta: float) -> void:
	var here := _place()
	if not _moved or here.origin.distance_to(_last.origin) > 1.5:
		_moved = true
		_last = here
		_coat.forget()
		_lamp_hang.forget()
	var vel := here.basis.inverse() * ((here.origin - _last.origin) / delta)
	var turn := angle_difference(_last.basis.get_euler().y, here.basis.get_euler().y) / delta
	_last = here
	var fast := 1.0 - exp(-14.0 * delta)
	var late := 1.0 - exp(-3.5 * delta)
	_quick = _quick.lerp(vel, fast)
	_slow = _slow.lerp(vel, late)
	_turn_quick = lerpf(_turn_quick, turn, fast)
	_turn_slow = lerpf(_turn_slow, turn, late)
	var tug := _quick - _slow
	var upright := 1.0 - _low
	_trunk.pull(Vector3(clampf(-tug.z * 0.20, -0.34, 0.34), clampf(-_turn_quick * 0.17, -0.5, 0.5), clampf(tug.x * 0.18, -0.25, 0.25)) * upright, 1.15, 0.34, delta)
	_arms.pull(Vector3(clampf(tug.z * 0.42, -0.6, 0.6), 0.0, clampf(-tug.x * 0.35 - _turn_quick * 0.06, -0.4, 0.4)) * upright, 0.85, 0.20, delta)

## La cadera cae sobre la pierna que pisa, más sobre la mala, y los pies siguen plantados donde estaban.
func _bear_weight() -> void:
	var hips := int(_index["hips"])
	var late := _limp * _gait_mix
	var drop := (0.010 * _pulse(0.09, 0.10) + 0.034 * late * _pulse(0.61, 0.13)) * _gait_mix
	drop += Tuning.STOOP_DROP_M * _stoop
	var shift := -0.020 * sin(TAU * _phase) * _gait_mix
	var roll := (-0.030 * sin(TAU * _phase) - 0.055 * late * _pulse(0.62, 0.15)) * _gait_mix + _trunk.at.z * 0.3
	if _gait_mix > 0.0 or absf(roll) > 0.0005 or _stoop > 0.0:
		var left_knee := _in_model(_leg[0][1]).origin
		var right_knee := _in_model(_leg[1][1]).origin
		var left := _nail(0, _in_model(_leg[0][2]))
		var right := _nail(1, _in_model(_leg[1][2]))
		_now_off[hips] += Vector3(shift, -drop, 0.0)
		_now[hips] = _now[hips] * Quaternion(Vector3.BACK, roll)
		_plant(_leg[0], left_knee, left)
		_plant(_leg[1], right_knee, right)
	for part: Array in TRUNK:
		_add(str(part[0]), Quaternion.from_euler((_trunk.at + Vector3(-Tuning.STOOP_LEAN * _stoop, 0.0, 0.0)) * float(part[1])))

## Mientras un pie pisa, se queda en el punto del suelo donde cayó.
func _nail(side: int, sole: Transform3D) -> Transform3D:
	var t := fposmod(_phase + 0.5 * side, 1.0)
	var firm := smoothstep(PLANTED[0], PLANTED[1], t) * (1.0 - smoothstep(PLANTED[2], PLANTED[3], t)) * _gait_mix
	if firm <= 0.0:
		_nailed[side] = Vector3.INF
		return sole
	var here := _place()
	if _nailed[side] == Vector3.INF or (here.affine_inverse() * _nailed[side]).distance_to(sole.origin) > SLIP_M:
		_nailed[side] = here * sole.origin
	var kept := here.affine_inverse() * _nailed[side]
	kept.y = sole.origin.y
	sole.origin = sole.origin.lerp(kept, firm)
	return sole

## Subida y bajada suave alrededor de un punto del ciclo.
func _pulse(centre: float, width: float) -> float:
	var away := absf(fposmod(_phase - centre + 0.5, 1.0) - 0.5) / width
	return exp(-away * away)

## Dobla una pierna para que el pie quede como en sole con la cadera donde está ahora.
func _plant(leg: PackedInt32Array, knee: Vector3, sole: Transform3D) -> void:
	var thigh := _in_model(leg[0])
	var upper := _rest[leg[1]]
	var lower := _rest[leg[2]]
	var bend := knee - (thigh.origin + sole.origin) * 0.5 + Vector3(0.0, 0.0, -0.04)
	var mid := LimbIK.joint(thigh.origin, sole.origin, upper.length(), lower.length(), bend)
	var hip_q := thigh.basis.get_rotation_quaternion()
	var thigh_q := Quaternion((hip_q * upper).normalized(), (mid - thigh.origin).normalized()) * hip_q
	_now[leg[0]] = (_now[leg[0]] * hip_q.inverse() * thigh_q).normalized()
	var shin_q := thigh_q * _now[leg[1]]
	shin_q = Quaternion((shin_q * lower).normalized(), (sole.origin - mid).normalized()) * shin_q
	_now[leg[1]] = (thigh_q.inverse() * shin_q).normalized()
	_now[leg[2]] = (shin_q.inverse() * sole.basis.get_rotation_quaternion()).normalized()

func _bring_alive(alert: float) -> void:
	var breath := sin(_time * lerpf(1.0, 2.6, maxf(alert, _low)))
	_add("chest", Quaternion(Vector3.RIGHT, 0.020 * breath))
	_add("spine2", Quaternion(Vector3.RIGHT, -0.012 * breath))
	_add("arm_r", Quaternion.from_euler(_arms.at))
	_add("fore_r", Quaternion(Vector3.RIGHT, maxf(0.0, _arms.at.x) * 0.6))
	_add("arm_l", Quaternion.from_euler(_arms.at * 0.45))
	# Cuello y cabeza se reparten el giro alrededor de la vertical, esté como esté el tronco.
	var up := _in_model(int(_index["chest"])).basis.get_rotation_quaternion()
	for part: Array in NECK:
		var i := int(_index[part[0]])
		var share := float(part[1])
		var turn := Quaternion(Vector3.UP, _yaw * share) * Quaternion(Vector3.RIGHT, _pitch * share)
		_now[i] = up.inverse() * turn * up * _now[i]
		if part[0] == "head":
			_now[i] = _now[i] * Quaternion.from_euler(_twitch)
			if _stare > 0.0:
				var to := global_transform.affine_inverse() * _gaze - _in_model(i).origin
				var front := Basis.looking_at(to.normalized(), Vector3.UP).get_rotation_quaternion() * Quaternion(Vector3.BACK, _stare_roll)
				_now[i] = _now[i].slerp(up.inverse() * front, _stare)
		up = up * _now[i]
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
	# Las manos de los viajeros buscan a tientas, y se crispan cuando él te ha visto.
	var grasp := lerpf(1.0, 2.6, alert)
	for i in 5:
		_skel.set_bone_pose_scale(_ids[int(_index["guest%da" % i])], Vector3.ONE * maxf(_grip[i], 0.001))
		var phase := _time * grasp + float(i) * 2.0
		_add("guest%da" % i, Quaternion.from_euler(Vector3(0.05 * grasp * sin(phase * 0.7), 0.08 * grasp * sin(phase * 0.53 + 1.0), 0.0)))
		_add("guest%db" % i, Quaternion.from_euler(Vector3(0.12 * sin(phase * 1.3), 0.16 * sin(phase * 0.9), 0.0)))
	_add("punch", Quaternion(Vector3.RIGHT, 0.55 * sin(_snap * PI)))

func _tick_reach() -> void:
	var inverse := global_transform.affine_inverse()
	for i in 2:
		if _reach_by[i] > 0.0:
			_reach_hand("l" if i == 0 else "r", inverse * _reach_at[i], (inverse.basis * _reach_palm[i]).normalized(), _reach_by[i])
	if _guest_by <= 0.0 and not _stretched:
		return
	_stretched = _guest_by > 0.0
	var hips := _in_model(int(_index["hips"]))
	var turn := hips.basis.get_rotation_quaternion().inverse()
	for i in 5:
		var a := int(_index["guest%da" % i])
		var b := int(_index["guest%db" % i])
		var long := 1.0
		if _stretched:
			var at := inverse * _guest_at[i]
			var root := Vector3(at.x * 0.18, lerpf(at.y, 1.0, 0.6), GUEST_ROOT_Z)
			_now[a] = _now[a].slerp(turn * Quaternion(Vector3.FORWARD, (at - root).normalized()), _guest_by)
			_now_off[a] = _now_off[a].lerp(hips.affine_inverse() * root - _rest[a], _guest_by)
			# El brazo se estira hasta llegar; el corte queda siempre dentro del abrigo.
			long = lerpf(1.0, maxf(1.0, root.distance_to(at) / GUEST_ARM_M), _guest_by)
		var thick := maxf(_grip[i], 0.001)
		_skel.set_bone_pose_scale(_ids[a], Vector3(thick, thick, thick * long))
		_skel.set_bone_pose_scale(_ids[b], Vector3(1.0, 1.0, 1.0 / long))

func _reach_hand(side: String, at: Vector3, palm: Vector3, weight: float) -> void:
	var arm := int(_index["arm_" + side])
	var fore := int(_index["fore_" + side])
	var hand := int(_index["hand_" + side])
	var shoulder := _in_model(arm)
	var s := -1.0 if side == "l" else 1.0
	var bend := Vector3(s * 0.55, -0.75, 0.35)
	var elbow := LimbIK.joint(shoulder.origin, at, _rest[fore].length(), _rest[hand].length(), bend)
	var was := shoulder.basis.get_rotation_quaternion()
	var arm_q := Quaternion((was * _rest[fore]).normalized(), (elbow - shoulder.origin).normalized()) * was
	_now[arm] = _now[arm].slerp((_now[arm] * was.inverse() * arm_q).normalized(), weight)
	shoulder = _in_model(arm)
	was = _in_model(fore).basis.get_rotation_quaternion()
	var line := (at - elbow).normalized()
	var fore_q := Quaternion((was * _rest[hand]).normalized(), line) * was
	_now[fore] = _now[fore].slerp((_now[fore] * was.inverse() * fore_q).normalized(), weight)
	# En reposo los dedos cuelgan (-Y) y la palma mira al cuerpo: +X en la izquierda, -X en la derecha.
	var y := -line
	var x := (palm - y * palm.dot(y)).normalized() * -s
	var hand_q := Basis(x, y, x.cross(y)).get_rotation_quaternion()
	_now[hand] = _now[hand].slerp(_in_model(fore).basis.get_rotation_quaternion().inverse() * hand_q, weight)

## El faldón y el farol cuelgan en el mundo: el frenazo o el giro les llega por donde están sujetos.
func _hang(delta: float) -> void:
	var here := _place()
	var camera := get_viewport().get_camera_3d()
	_coat_near = camera != null and camera.global_position.distance_to(global_position) < Tuning.COAT_NEAR_M
	if _coat_near and not _held in SEATED:
		for side in 2:
			for part in 3:
				_legs_now[side * 3 + part] = here * _in_model(_leg[side][part]).origin
		_coat.tick(delta, here * _in_model(int(_index["hips"])), _legs_now, here.origin.y, _breeze(), maxf(_low, _open), _low * 0.7)
		for i in _skirt.size():
			_skel.set_bone_pose_rotation(_ids[_skirt[i]], _coat.turns[i])
	else:
		_coat.forget()
		for i in _skirt.size():
			var flutter := 0.022 * sin(_time * 1.9 + floorf(i / 3.0) * 1.7) * (0.35 + 0.2 * float(i % 3))
			_skel.set_bone_pose_rotation(_ids[_skirt[i]], _rot[_skirt[i]] * Quaternion(Vector3.RIGHT, flutter))
	var hook := here * _in_model(int(_index["lamp"]))
	var dir := _lamp_hang.swing(delta, hook.origin, Tuning.LAMP_CHAIN_M, Vector3.DOWN, 0.0, Tuning.LAMP_DAMP)
	var hand := here.basis.get_rotation_quaternion() * _in_model(_parent[int(_index["lamp"])]).basis.get_rotation_quaternion()
	var facing := here.basis.get_rotation_quaternion()
	_skel.set_bone_pose_rotation(_ids[int(_index["lamp"])], hand.inverse() * Quaternion(Vector3.DOWN, dir) * facing)

## Aire que mueve el paño: una brisa del mar que va y viene.
func _breeze() -> Vector3:
	return Tuning.COAT_WIND * (0.55 + 0.45 * sin(_time * 0.37) * sin(_time * 1.13))

func _add(bone: String, extra: Quaternion) -> void:
	var i := int(_index[bone])
	_now[i] = _now[i] * extra

## Sitio y giro de un hueso dentro del modelo, con la pose de este fotograma.
func _in_model(bone: int) -> Transform3D:
	var q := _now[bone]
	var at := _rest[bone] + _now_off[bone]
	var up := _parent[bone]
	while up >= 0:
		at = _now[up] * at + _rest[up] + _now_off[up]
		q = _now[up] * q
		up = _parent[up]
	return Transform3D(Basis(q.normalized()), at)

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
