class_name MusicRoom
extends Node3D
## La sala de música de la escuela: la canción de esta partida en la pizarra, los retratos que bajan
## la vista, el metrónomo que arranca al coger la armónica, la tecla que suena al salir y la tapa.

## Caja de la sala en coordenadas locales.
@export var room_origin: Vector3 = Vector3.ZERO
@export var room_size: Vector3 = Vector3.ZERO
## Sitio de cada nota de la pizarra, de izquierda a derecha.
@export var note_slots: PackedVector3Array = PackedVector3Array()
## Lo que se dice al descubrir que los retratos miran.
@export var seen_vo: String = ""

const TAKEN_FLAG: String = "lost_harmonica"
const LEFT_FLAG: String = "school_key"

var _portraits: Array[Node3D] = []
var _seen: Array[bool] = []
var _low: Array[bool] = []
var _notes_set: bool = false
var _beat: float = 0.0
var _ticks: int = 0
var _look_sec: float = 0.0
var _closing: bool = false

@onready var _arm: Node3D = $MetroArm
@onready var _lid: Node3D = $PianoLid

func _ready() -> void:
	for child: Node in get_children():
		if child.name.begins_with("Portrait"):
			_portraits.append(child as Node3D)
			_seen.append(false)
			_low.append(false)
	if GameState.has_flag(LEFT_FLAG):
		_lid.rotation.x = deg_to_rad(Tuning.PIANO_LID_DEG)
	EventBus.flag_set.connect(_on_flag_set)

func _process(delta: float) -> void:
	if not GameState.in_gameplay:
		return
	var camera := get_viewport().get_camera_3d()
	if camera == null or camera.global_position.distance_to(global_position) > Tuning.MUSIC_ROOM_WAKE_M:
		return
	if not _notes_set:
		_write_song()
	var inside := AABB(room_origin, room_size).has_point(to_local(camera.global_position))
	_watch_portraits(camera, inside, delta)
	_run_metronome(delta)
	if _closing and not _visible_to(camera, _lid.global_position):
		_closing = false
		_lid.rotation.x = deg_to_rad(Tuning.PIANO_LID_DEG)
		AudioManager.play_at("thud", _lid.global_position, 9.0)

## Los dibujos se ordenan como las campanillas que hay que tocar en la calle.
func _write_song() -> void:
	_notes_set = true
	var song := RunVariation.solution("song")
	for slot: int in song.size():
		(get_node("Note%d" % song[slot]) as Node3D).position = note_slots[slot]

## Un retrato solo cambia mientras está fuera de la vista, y solo después de haberlo visto normal.
func _watch_portraits(camera: Camera3D, inside: bool, delta: float) -> void:
	var caught := false
	for i: int in _portraits.size():
		var portrait := _portraits[i]
		var centre := portrait.global_position + Vector3.UP * 0.4
		if _visible_to(camera, centre):
			if inside and camera.global_position.distance_to(centre) < Tuning.PORTRAIT_SEEN_M:
				_seen[i] = true
				caught = caught or _low[i]
		elif _seen[i]:
			_lower(i, camera)
	if not caught or GameState.has_flag("heard_" + seen_vo):
		return
	_look_sec += delta
	if _look_sec > Tuning.PORTRAIT_LINE_SEC:
		GameState.set_flag("heard_" + seen_vo)
		EventBus.vo_line_requested.emit("speaker.protagonist", seen_vo)

func _lower(i: int, camera: Camera3D) -> void:
	var portrait := _portraits[i]
	_low[i] = true
	portrait.rotation.x = deg_to_rad(Tuning.PORTRAIT_TILT_DEG)
	var side := clampf(portrait.to_local(camera.global_position).x * 0.02, -Tuning.PORTRAIT_GAZE_M, Tuning.PORTRAIT_GAZE_M)
	(portrait.get_node("Eyes") as Node3D).position = Vector3(side, -Tuning.PORTRAIT_GAZE_M, 0.0)

## En pantalla y sin pared por medio.
func _visible_to(camera: Camera3D, point: Vector3) -> bool:
	var around := camera.global_basis.x * 0.5
	if not (camera.is_position_in_frustum(point) or camera.is_position_in_frustum(point + around) or camera.is_position_in_frustum(point - around)):
		return false
	var ray := PhysicsRayQueryParameters3D.create(camera.global_position, camera.global_position.lerp(point, 0.9), 1)
	return get_world_3d().direct_space_state.intersect_ray(ray).is_empty()

func _run_metronome(delta: float) -> void:
	if not GameState.has_flag(TAKEN_FLAG) or GameState.has_flag(LEFT_FLAG):
		_arm.rotation.z = move_toward(_arm.rotation.z, 0.0, delta * 2.0)
		return
	_beat += delta / Tuning.METRONOME_BEAT_SEC
	_arm.rotation.z = sin(_beat * PI) * deg_to_rad(Tuning.METRONOME_SWING_DEG)
	var ticks := int(_beat + 0.5)
	if ticks != _ticks:
		_ticks = ticks
		AudioManager.play_at("metro_tick", _arm.global_position, 10.0)

## Al salir al pasillo, el metrónomo calla y suena una sola tecla; la tapa se cierra sin que se vea.
func _on_flag_set(flag: String) -> void:
	if flag != LEFT_FLAG:
		return
	AudioManager.hush(Tuning.PIANO_KEY_DELAY_SEC + 3.0)
	await get_tree().create_timer(Tuning.PIANO_KEY_DELAY_SEC, false).timeout
	AudioManager.play_at("piano_key", _lid.global_position, 18.0)
	await get_tree().create_timer(2.0, false).timeout
	_closing = true
