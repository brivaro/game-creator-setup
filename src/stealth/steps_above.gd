class_name StepsAbove
extends Node3D
## Alguien camina por el tablero, encima de la pasarela: va donde va el jugador y se para un paso más tarde.
## Solo suena, sacude polvo y gotas por las juntas y, una vez, deja pasar una luz fría. Arriba no hay nadie.

enum Mode { FOLLOW, ONWARD, LINGER, BACK, LEAVE }

## Eje de las juntas a la altura de la calzada, de oeste a este.
@export var line: PackedVector3Array = PackedVector3Array()
## Metros a lo largo del eje: el cuarto del guarda, el pie de la escalera de salida y donde se quedan los pasos.
@export var room_from: float = 0.0
@export var room_to: float = 0.0
@export var exit_m: float = 0.0
@export var stop_m: float = 0.0
@export var door_point: Vector3 = Vector3.ZERO

var _total: PackedFloat32Array = PackedFloat32Array()
var _mode: Mode = Mode.FOLLOW
var _at_m: float = -1.0
var _stride: float = 0.0
var _owed: bool = false
var _wait: float = 0.0
var _heard: int = 0
var _entered: bool = false
var _dust: Array[CPUParticles3D] = []
var _next_dust: int = 0
var _light: OmniLight3D
var _light_tween: Tween

func _ready() -> void:
	var sum := 0.0
	for i in line.size():
		if i > 0:
			sum += line[i].distance_to(line[i - 1])
		_total.append(sum)
	var grain := BoxMesh.new()
	grain.size = Vector3(0.012, 0.03, 0.012)
	var matter := StandardMaterial3D.new()
	matter.albedo_color = Color(0.72, 0.68, 0.58)
	grain.material = matter
	for i in 2:
		var dust := CPUParticles3D.new()
		dust.emitting = false
		dust.one_shot = true
		dust.amount = Tuning.STEPS_DUST
		dust.lifetime = 1.1
		dust.explosiveness = 0.75
		dust.mesh = grain
		dust.emission_shape = CPUParticles3D.EMISSION_SHAPE_BOX
		dust.emission_box_extents = Vector3(0.35, 0.01, 0.55)
		dust.gravity = Vector3(0.0, -6.0, 0.0)
		add_child(dust)
		_dust.append(dust)
	_light = OmniLight3D.new()
	_light.light_color = Color(0.45, 0.95, 0.92)
	_light.omni_range = 5.5
	_light.light_energy = 0.0
	_light.visible = false
	add_child(_light)

func _physics_process(delta: float) -> void:
	if not GameState.in_gameplay:
		return
	var player := get_tree().get_first_node_in_group("player") as PlayerController
	if player == null or line.size() < 2:
		return
	var here := player.global_position
	var player_m := _project(here)
	var near := _point(player_m)
	var side := Vector2(here.x - near.x, here.z - near.z).length()
	_shut_door(player, side, player_m)
	if GameState.has_flag("steps_stopped"):
		return
	var under := side < Tuning.STEPS_SIDE_M and here.y < near.y - Tuning.STEPS_UNDER_M
	if not under:
		_at_m = -1.0
		_owed = false
		_mode = Mode.FOLLOW
		return
	if _at_m < 0.0:
		_at_m = maxf(0.0, player_m - Tuning.STEPS_BEHIND_M)
	var speed := Vector2(player.velocity.x, player.velocity.z).length()
	var in_room := side > Tuning.STEPS_ROOM_SIDE_M and player_m > room_from and player_m < room_to
	if in_room and _mode == Mode.FOLLOW and not GameState.has_flag("steps_passed"):
		_mode = Mode.ONWARD
	if _mode == Mode.FOLLOW and player_m >= exit_m and _heard > 0:
		_mode = Mode.LEAVE
	match _mode:
		Mode.FOLLOW:
			_follow(delta, player_m, speed)
		Mode.ONWARD:
			if _walk(delta, minf(room_to + Tuning.STEPS_ONWARD_M, _total[-1]), Tuning.STEPS_SLOW_MPS):
				_mode = Mode.LINGER
				_wait = Tuning.STEPS_LINGER_SEC
		Mode.LINGER:
			_wait -= delta
			if _wait <= 0.0:
				_mode = Mode.BACK
		Mode.BACK:
			if _walk(delta, (room_from + room_to) * 0.5, Tuning.STEPS_SLOW_MPS):
				_mode = Mode.FOLLOW
				GameState.set_flag("steps_passed")
		Mode.LEAVE:
			if _walk(delta, stop_m, Tuning.STEPS_SLOW_MPS):
				GameState.set_flag("steps_stopped")

## Camina con el jugador; cuando él se para, suena todavía un paso, tarde.
func _follow(delta: float, player_m: float, speed: float) -> void:
	if speed > Tuning.STEPS_MOVING_MPS:
		_owed = true
		_wait = Tuning.STEPS_LATE_SEC
		_at_m = move_toward(_at_m, player_m, (speed + 0.5) * delta)
		_stride += speed * delta
		if _stride >= Tuning.STEPS_STRIDE_M:
			_stride = 0.0
			_step()
	elif _owed:
		_wait -= delta
		if _wait <= 0.0:
			_owed = false
			_stride = 0.0
			_step()
			_noticed()

func _walk(delta: float, target_m: float, speed: float) -> bool:
	_at_m = move_toward(_at_m, target_m, speed * delta)
	_stride += speed * delta
	var done := is_equal_approx(_at_m, target_m)
	if _stride >= Tuning.STEPS_STRIDE_M or done:
		_stride = 0.0
		_step()
	return done

func _step() -> void:
	var over := _point(_at_m)
	AudioManager.play_at("con_step", over + Vector3(0.0, 0.1, 0.0), Tuning.STEPS_REACH_M)
	var dust := _dust[_next_dust]
	_next_dust = (_next_dust + 1) % _dust.size()
	dust.global_position = over + Vector3(0.0, -0.6, 0.0)
	dust.restart()

## La primera vez que se oye el paso de más, el protagonista lo dice; un poco después pasa la luz.
func _noticed() -> void:
	_heard += 1
	if not GameState.has_flag("steps_heard"):
		GameState.set_flag("steps_heard")
		EventBus.vo_line_requested.emit("speaker.protagonist", "vo.works.steps")
	elif _heard > 1 and not GameState.has_flag("steps_cold"):
		_sweep_light()

## Una luz fría recorre las juntas por encima, de atrás adelante. Una sola vez.
func _sweep_light() -> void:
	GameState.set_flag("steps_cold")
	var from := _point(maxf(0.0, _at_m - Tuning.STEPS_LIGHT_M)) + Vector3(0.0, -0.75, 0.0)
	var to := _point(minf(_total[-1], _at_m + Tuning.STEPS_LIGHT_M)) + Vector3(0.0, -0.75, 0.0)
	_light.global_position = from
	_light.visible = true
	if _light_tween and _light_tween.is_valid():
		_light_tween.kill()
	_light_tween = create_tween().set_parallel(true)
	_light_tween.tween_property(_light, "global_position", to, Tuning.STEPS_LIGHT_SEC)
	_light_tween.tween_property(_light, "light_energy", Tuning.STEPS_LIGHT_ENERGY, Tuning.STEPS_LIGHT_SEC * 0.35)
	_light_tween.tween_property(_light, "light_energy", 0.0, Tuning.STEPS_LIGHT_SEC * 0.35).set_delay(Tuning.STEPS_LIGHT_SEC * 0.65)
	_light_tween.chain().tween_callback(_light.hide)

## La puerta que quedó abierta se cierra cuando el jugador ya está lejos y no la mira.
func _shut_door(player: PlayerController, side: float, player_m: float) -> void:
	if GameState.has_flag("keeper_shut") or not GameState.has_flag("keeper_open"):
		return
	if side > Tuning.STEPS_ROOM_SIDE_M and player_m > room_from and player_m < room_to and player.global_position.y < door_point.y + 1.0:
		_entered = true
		return
	var camera := player.camera_rig.camera
	var to_door := door_point - camera.global_position
	if not _entered or to_door.length() < Tuning.STEPS_DOOR_M:
		return
	if (-camera.global_transform.basis.z).dot(to_door.normalized()) < Tuning.STEPS_DOOR_LOOK:
		GameState.set_flag("keeper_shut")

## Metros a lo largo del eje del punto más cercano en planta.
func _project(at: Vector3) -> float:
	var best := INF
	var out := 0.0
	var flat := Vector2(at.x, at.z)
	for i in line.size() - 1:
		var a := Vector2(line[i].x, line[i].z)
		var span := Vector2(line[i + 1].x, line[i + 1].z) - a
		var t := clampf((flat - a).dot(span) / span.length_squared(), 0.0, 1.0)
		var d := (flat - a - span * t).length_squared()
		if d < best:
			best = d
			out = lerpf(_total[i], _total[i + 1], t)
	return out

func _point(m: float) -> Vector3:
	var i := 0
	while i < line.size() - 2 and _total[i + 1] < m:
		i += 1
	return line[i].lerp(line[i + 1], clampf((m - _total[i]) / (_total[i + 1] - _total[i]), 0.0, 1.0))
