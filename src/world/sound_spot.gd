class_name SoundSpot
extends Node3D
## Algo que suena siempre en su sitio: un fuego, una gotera, unos relojes. Solo gasta voz si el jugador anda cerca.

@export var sound: String = ""
@export var reach_m: float = 12.0
@export var volume_db: float = 0.0
## Suena con esta bandera y calla con la otra.
@export var needs_flag: String = ""
@export var stop_flag: String = ""

var _player: AudioStreamPlayer3D
var _check_in: float = 0.0

func _ready() -> void:
	_player = AudioStreamPlayer3D.new()
	_player.bus = &"Ambience"
	_player.stream = AudioManager.stream(sound)
	_player.volume_db = volume_db
	_player.unit_size = reach_m * 0.22
	_player.max_distance = reach_m
	_player.attenuation_model = AudioStreamPlayer3D.ATTENUATION_INVERSE_DISTANCE
	add_child(_player)
	# Cada uno mira en un momento distinto para no hacerlo todos en el mismo cuadro.
	_check_in = fmod(absf(position.x + position.z), Tuning.SOUND_SPOT_CHECK_SEC)

func _physics_process(delta: float) -> void:
	_check_in -= delta
	if _check_in > 0.0:
		return
	_check_in = Tuning.SOUND_SPOT_CHECK_SEC
	var camera := get_viewport().get_camera_3d()
	var wanted := camera != null and GameState.has_flag(needs_flag) and (stop_flag.is_empty() or not GameState.has_flag(stop_flag)) and camera.global_position.distance_to(global_position) < reach_m * 1.2
	if wanted and not _player.playing:
		_player.play(fmod(absf(position.x), 3.0))
	elif not wanted and _player.playing:
		_player.stop()
