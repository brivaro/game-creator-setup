class_name CatchScene
extends CanvasLayer
## Las cuatro maneras de cogerte: de frente, por la espalda, desde el abrigo si te escondías y a cuatro patas por encima.
## Cada una es un solo plano, con la cámara obedeciendo al cuerpo, y termina en negro. Con sustos suaves no hay caída ni contacto.

enum Way { FRONT, BEHIND, UNDER, OVER }

const LINING: String = "res://assets/world/props/coat_lining.glb"
const COLD: Color = Color(0.55, 0.92, 0.90)
## Distancia de los ojos a la cara al final de cada plano.
const FACE_M: float = 0.32
## Radio del abrigo por dentro: con los ojos más cerca que esto, lo que se ve es el forro.
const COAT_M: float = 0.16
const FLOOR_EYE_M: float = 0.30
## Hasta dónde se cierra el plano cuando abre la boca.
const CLOSE_FOV: float = 50.0

## La última que se vio: no se repite si hay otra que encaje.
var _last: int = -1
var _rect: ColorRect
var _cam: Camera3D
var _glow: OmniLight3D
var _lining: Node3D
var _figure: ConductorFigure
var _full: bool = true
var _alert: float = 0.8
var _floor_y: float = 0.0
var _lens: float = 70.0

func _ready() -> void:
	layer = 40
	_rect = ColorRect.new()
	_rect.color = Color.TRANSPARENT
	_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_rect)
	_rect.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)

## Termina con la pantalla en negro; quien la llama recoloca al jugador y llama a release().
func play(player: PlayerController, figure: ConductorFigure) -> void:
	var eye := player.camera_rig.camera
	_last = _choose(eye, figure, player.is_crouched())
	await play_way(_last, eye, figure, player.global_position.y)

func play_way(way: int, eye: Camera3D, figure: ConductorFigure, floor_y: float) -> void:
	_full = GameState.full_scares
	_figure = figure
	_floor_y = floor_y
	_alert = 0.8
	_open_shot(eye)
	var original := figure.transform
	match way:
		Way.BEHIND:
			await _from_behind()
		Way.UNDER:
			await _into_the_coat()
		Way.OVER:
			await _crawl_over()
		_:
			await _face_to_face()
	_rect.color = Color.BLACK
	if _full:
		AudioManager.play_ui("heartbeat")
	figure.show()
	figure.let_go()
	figure.crawl(false)
	figure.set_mouth(0.0)
	figure.pose_now("idle")
	figure.transform = original
	eye.make_current()
	_cam.queue_free()
	_glow.queue_free()
	if _lining:
		_lining.queue_free()
		_lining = null
	await get_tree().create_timer(0.7, false).timeout

func release() -> void:
	create_tween().tween_property(_rect, "color:a", 0.0, 0.9)

## La que mejor casa con cómo te ha pillado, sin repetir la anterior.
func _choose(eye: Camera3D, figure: ConductorFigure, crouched: bool) -> int:
	var ways: Array[int] = []
	var to := _flat(figure.global_position - eye.global_position, -eye.global_basis.z)
	if figure.lowness() > 0.4:
		ways.append(Way.OVER)
	if crouched or GameState.is_hidden:
		ways.append(Way.UNDER)
	if to.dot(_flat(-eye.global_basis.z, to)) < 0.35:
		ways.append(Way.BEHIND)
	ways.append(Way.FRONT)
	if ways.size() == 1:
		ways.append(Way.UNDER)
	return ways[0] if ways[0] != _last else ways[1]

func _open_shot(eye: Camera3D) -> void:
	_cam = Camera3D.new()
	add_child(_cam)
	_cam.cull_mask = eye.cull_mask
	_lens = eye.fov
	_cam.fov = _lens
	_cam.near = 0.02
	_cam.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	_cam.global_transform = eye.global_transform
	_cam.make_current()
	# Luz fría desde abajo: solo se ve la cara.
	_glow = OmniLight3D.new()
	_glow.light_color = COLD
	_glow.light_energy = 0.0
	_glow.omni_range = 2.2
	add_child(_glow)
	_figure.let_go()
	_figure.set_mouth(0.0)
	_figure.watch(_cam.global_position)
	EventBus.vo_flush_requested.emit()
	AudioManager.hush(3.5)
	AudioManager.play_ui("catch_breath")

# --- De frente --------------------------------------------------------------------

## Abre los brazos, te sujeta la cabeza con las dos manos y pica el billete.
func _face_to_face() -> void:
	var to := _flat(_figure.global_position - _cam.global_position, -_cam.global_basis.z)
	_figure.hold("grab", 7.0)
	var from := _cam.global_transform
	var start_yaw := _figure.global_rotation.y
	await _run(0.45, func(t: float) -> void:
		var k := smoothstep(0.0, 1.0, t)
		_figure.global_rotation.y = lerp_angle(start_yaw, atan2(to.x, to.z), k)
		_face_to(0.56, k)
		_light(1.1 * k)
		_cam.global_transform = from.interpolate_with(from.looking_at(_figure.face_position(), Vector3.UP), k)
	)
	# Se queda quieto un instante, con la boca todavía tapada, mientras los dedos entran por los bordes de la vista.
	await _run(0.75, func(t: float) -> void:
		_face_to(lerpf(0.56, FACE_M + 0.05, smoothstep(0.0, 0.8, t)), 1.0)
		_cam.look_at(_figure.face_position(), Vector3.UP)
		_figure.stare(t, 0.20 * t)
		_hands(smoothstep(0.1, 0.85, t) if _full else 0.0, 0.25)
	)
	_punch()
	if not _full:
		await _fade(1.1)
		return
	_figure.hold("hold", 7.0)
	AudioManager.play_ui("catch_tear")
	await _run(0.46, func(t: float) -> void:
		var k := smoothstep(0.0, 1.0, t)
		_figure.set_mouth(k)
		_figure.stare(1.0, 0.20 + 0.25 * k)
		_face_to(lerpf(FACE_M + 0.05, FACE_M - 0.06, k), 1.0)
		_hands(1.0, lerpf(0.25, 0.21, k))
		_cam.fov = lerpf(_lens, CLOSE_FOV, k)
		_cam.look_at(_figure.face_position().lerp(_figure.mouth_position(), k * 0.7), Vector3.UP)
	)
	await _drop(0.62)

# --- Por la espalda ----------------------------------------------------------------

## Una mano entra por el hombro, el picabilletes suena junto al oído y te gira despacio hacia su cara.
func _from_behind() -> void:
	var to := _flat(_figure.global_position - _cam.global_position, _cam.global_basis.z)
	var start := _figure.global_position
	_figure.global_rotation.y = atan2(to.x, to.z)
	_figure.hold("rise", 6.0)
	var near := _ground(_cam.global_position + to * 0.62, start)
	# El hombro por el que entra es el que queda de su lado derecho.
	var level := Basis.looking_at(_flat(-_cam.global_basis.z, -to), Vector3.UP)
	var from := Transform3D(level, _cam.global_position)
	var first := _cam.global_transform
	await _run(0.75, func(t: float) -> void:
		_figure.global_position = start.lerp(near, smoothstep(0.0, 0.5, t))
		_cam.global_transform = first.interpolate_with(from, smoothstep(0.0, 0.6, t))
		_shoulder(smoothstep(0.25, 0.95, t))
		_light(0.5 * t)
	)
	_punch()
	await _run(0.42, func(_t: float) -> void:
		_shoulder(1.0)
	)
	_figure.hold("grab", 4.0)
	var turn := angle_difference(from.basis.get_euler().y, atan2(-to.x, -to.z))
	await _run(1.05, func(t: float) -> void:
		var k := t * t * (3.0 - 2.0 * t)
		_shoulder(1.0 - smoothstep(0.35, 0.8, t))
		var pose := Transform3D(Basis(Vector3.UP, turn * k) * from.basis, from.origin)
		_cam.global_transform = pose.interpolate_with(pose.looking_at(_figure.face_position(), Vector3.UP), smoothstep(0.55, 1.0, t))
		_figure.stare(smoothstep(0.1, 0.6, t), 0.75 * k)
		_face_to(FACE_M + 0.06, smoothstep(0.2, 0.8, t))
		_light(0.5 + 0.7 * k)
	)
	if not _full:
		await _fade(1.0)
		return
	await _run(0.50, func(t: float) -> void:
		_figure.set_mouth(smoothstep(0.35, 1.0, t))
		_figure.stare(1.0, 0.75)
		_face_to(lerpf(FACE_M + 0.06, FACE_M - 0.08, t), 1.0)
		_cam.fov = lerpf(_lens, CLOSE_FOV, t)
		_cam.look_at(_figure.face_position(), Vector3.UP)
	)
	AudioManager.play_ui("catch_scream")
	await _drop(0.45)

# --- Desde el abrigo ----------------------------------------------------------------

## Escondido no te ve él: te encuentran los que lleva dentro, y te meten con ellos.
func _into_the_coat() -> void:
	var to := _flat(_figure.global_position - _cam.global_position, -_cam.global_basis.z)
	var start := _figure.global_position
	_figure.global_rotation.y = atan2(to.x, to.z)
	_figure.hold("rise", 6.0)
	_figure.stop_watching()
	var near := _ground(_cam.global_position + to * 0.74, start)
	var from := _cam.global_transform
	var belly := func() -> Vector3: return _figure.global_position + Vector3(0.0, 1.02, 0.0) - to * 0.1
	await _run(0.6, func(t: float) -> void:
		var k := smoothstep(0.0, 1.0, t)
		_figure.global_position = start.lerp(near, k)
		_cam.global_transform = from.interpolate_with(from.looking_at(belly.call() as Vector3, Vector3.UP), k)
		_light(0.8 * k)
	)
	if not _full:
		_punch()
		await _fade(1.2)
		return
	AudioManager.play_ui("catch_tear")
	await _run(0.72, func(t: float) -> void:
		_guests(smoothstep(0.0, 0.75, t), 0.0)
		_cam.look_at(belly.call() as Vector3, Vector3.UP)
		_light(0.8 + 0.3 * t)
	)
	# Tiran de ti a sacudidas. Lo último que se ve es el forro, lleno de billetes picados.
	_lining = (load(LINING) as PackedScene).instantiate() as Node3D
	_lining.hide()
	add_child(_lining)
	WorldMaterials.apply(_lining)
	_lining.global_position = _figure.global_position + Vector3(0.0, 1.0, 0.0)
	_lining.global_rotation.y = _figure.global_rotation.y
	var held := _cam.global_transform
	var inside := held.looking_at(held.origin + to, Vector3.UP)
	inside.origin = Vector3(_figure.global_position.x, held.origin.y + 0.05, _figure.global_position.z) - to * 0.05
	await _run(0.95, func(t: float) -> void:
		var tug := (floorf(t * 3.0) + smoothstep(0.0, 0.5, fposmod(t * 3.0, 1.0))) / 3.0
		_cam.global_transform = held.interpolate_with(inside, minf(tug, 1.0))
		_guests(1.0, tug)
		_light(1.1)
		if _cam.global_position.distance_to(inside.origin) < COAT_M:
			_lining.show()
			_figure.hide()
	)
	_punch()
	await _run(0.55, func(t: float) -> void:
		_glow.global_position = _cam.global_position + Vector3(0.0, -0.10, 0.0)
		_glow.light_energy = 0.22 * (1.0 - t * 0.5)
		_cam.global_transform = inside.rotated_local(Vector3.FORWARD, 0.35 * t)
		_rect.color = Color(0, 0, 0, smoothstep(0.5, 1.0, t))
	)

# --- A cuatro patas por encima -------------------------------------------------------

## Te tira de espaldas y pasa por encima hasta dejar la cara sobre la tuya.
func _crawl_over() -> void:
	var to := _flat(_figure.global_position - _cam.global_position, -_cam.global_basis.z)
	var start := _figure.global_position
	_figure.global_rotation.y = atan2(to.x, to.z)
	_figure.crawl(true)
	_alert = 1.0
	_figure.hold("")
	var from := _cam.global_transform
	var down := from
	down.origin = Vector3(from.origin.x, _floor_y + FLOOR_EYE_M, from.origin.z)
	var back := _ground(_cam.global_position + to * 1.45, start)
	AudioManager.play_ui("knockout" if _full else "catch_breath")
	await _run(0.38, func(t: float) -> void:
		var k := t * t if _full else 0.0
		_figure.global_position = start.lerp(back, smoothstep(0.0, 1.0, t))
		var pose := from.interpolate_with(down, k)
		_cam.global_transform = pose.interpolate_with(pose.looking_at(_figure.face_position(), Vector3.UP), smoothstep(0.3, 1.0, t))
		_light(0.6 * t)
	)
	if not _full:
		_punch()
		await _fade(1.1)
		return
	# Se acerca a tirones, con el farol barriendo el suelo junto a tu cabeza, hasta tener la cara sobre la tuya.
	var far := _figure.face_position() - _cam.global_position
	await _run(1.30, func(t: float) -> void:
		var pace := minf((floorf(t * 4.0) + smoothstep(0.0, 0.7, fposmod(t * 4.0, 1.0))) / 4.0, 1.0)
		var face := _cam.global_position + far.lerp(to * 0.17 + Vector3(0.0, 0.33, 0.0), pace)
		_figure.global_position += (face - _figure.face_position()) * minf(get_process_delta_time() * 12.0, 1.0)
		_figure.stare(smoothstep(0.2, 0.7, t), -0.5 * t)
		_cam.look_at(_figure.face_position(), Vector3.UP)
		_light(0.6 + 0.4 * t)
	, 0.9)
	_punch()
	await _run(0.55, func(t: float) -> void:
		_figure.set_mouth(smoothstep(0.1, 0.9, t))
		_figure.stare(1.0, -0.5)
		var face := _cam.global_position + to * 0.14 + Vector3(0.0, lerpf(0.33, 0.24, t), 0.0)
		_figure.global_position += (face - _figure.face_position()) * minf(get_process_delta_time() * 12.0, 1.0)
		_cam.look_at(_figure.face_position().lerp(_figure.mouth_position(), t * 0.6), Vector3.UP)
		_cam.fov = lerpf(_lens, CLOSE_FOV, t)
		if t > 0.94:
			_rect.color = Color.BLACK
	)
	AudioManager.play_ui("catch_scream")

# --- Piezas comunes --------------------------------------------------------------------

func _flat(v: Vector3, fallback: Vector3) -> Vector3:
	var out := Vector3(v.x, 0.0, v.z)
	if out.length() < 0.05:
		out = Vector3(fallback.x, 0.0, fallback.z)
	return out.normalized()

## Punto al que se acerca él, a la altura de sus pies.
func _ground(at: Vector3, start: Vector3) -> Vector3:
	return Vector3(at.x, start.y, at.z)

func _light(energy: float) -> void:
	_glow.global_position = _cam.global_position + Vector3(0.0, -0.55, 0.0) - _cam.global_basis.z * 0.25
	_glow.light_energy = energy

## Las dos manos, a los lados de la cabeza: las yemas tapan los bordes de la vista.
func _hands(weight: float, side_m: float) -> void:
	var frame := _cam.global_transform
	_figure.reach("r", frame * Vector3(-side_m, -0.20, -0.23), frame.basis.x, weight)
	_figure.reach("l", frame * Vector3(side_m, -0.20, -0.23), -frame.basis.x, weight)

## La mano derecha sobre el hombro, con los dedos hacia delante.
func _shoulder(weight: float) -> void:
	var frame := _cam.global_transform
	_figure.reach("r", frame * Vector3(0.17, -0.075, -0.07), -frame.basis.y, weight)

## Cinco manos alrededor de la vista. pull las cierra hacia el centro según te arrastran.
func _guests(weight: float, pull: float) -> void:
	var frame := _cam.global_transform
	var at := PackedVector3Array()
	for p: Vector2 in [Vector2(-0.25, 0.10), Vector2(0.26, 0.13), Vector2(-0.20, -0.14), Vector2(0.22, -0.15), Vector2(0.03, -0.19)]:
		at.append(frame * Vector3(p.x * (1.0 - 0.25 * pull), p.y, lerpf(-0.37, -0.26, pull)))
	_figure.reach_guests(at, weight)

## Lleva al Revisor de modo que su cara quede a esa distancia, algo por encima de los ojos.
func _face_to(distance: float, weight: float) -> void:
	var to := _flat(_figure.global_position - _cam.global_position, -_cam.global_basis.z)
	var wanted := _cam.global_position + to * distance + Vector3(0.0, distance * 0.14, 0.0)
	_figure.global_position += (wanted - _figure.face_position()) * minf(weight * get_process_delta_time() * 14.0, 1.0)

func _punch() -> void:
	_figure.click()
	AudioManager.play_ui("punch")
	EventBus.vo_answer_requested.emit("speaker.conductor", "vo.caught")

## El cuello cede de golpe y la mirada cae sobre su propio eje, sin atravesar al Revisor ni cruzar paredes.
func _drop(seconds: float) -> void:
	var contact := _cam.global_transform
	var roll := GameState.screen_shake_scale * 1.1
	await _run(seconds, func(t: float) -> void:
		var snap := 1.0 - pow(1.0 - t, 4.0)
		var fall := t * t
		var pose := contact
		pose.origin.y = lerpf(contact.origin.y, _floor_y + 0.24, fall * 0.7)
		pose.basis = contact.basis * Basis(Vector3.FORWARD, roll * snap) * Basis(Vector3.RIGHT, -0.3 * fall)
		_cam.global_transform = pose
		_glow.light_energy = 1.1 * (1.0 - fall)
		_rect.color = Color(0, 0, 0, smoothstep(0.22, 0.78, t))
	)

func _fade(seconds: float) -> void:
	await _run(seconds, func(t: float) -> void:
		_glow.light_energy = 1.1 * (1.0 - t)
		_rect.color = Color(0, 0, 0, t)
	)

## speed: a cuánto avanza el Revisor, para que mueva las piernas.
func _run(seconds: float, step: Callable, speed: float = 0.0) -> void:
	var t := 0.0
	while t < 1.0:
		if get_tree().paused:
			await get_tree().process_frame
			continue
		var delta := get_process_delta_time()
		t = minf(1.0, t + delta / seconds)
		_figure.watch(_cam.global_position)
		_figure.animate(delta, speed, _alert)
		step.call(t)
		await get_tree().process_frame
