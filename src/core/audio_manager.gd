extends Node
## Audio en 5 buses. Los ambientes se funden según los metros recorridos y los efectos suenan en su sitio.

const DIR: String = "res://assets/world/audio/%s.wav"
const STEP_DIR: String = "res://assets/audio/sfx/steps/%s_%02d.wav"
const VOICE_PATH: String = "res://assets/audio/vo/%s/%s.ogg"
const STEP_SURFACES: Array[String] = ["asfalto", "adoquin", "grava_via", "madera_hueca", "metal_estacion", "agua_somera"]
const BED_DB: float = -9.0
const SILENT_DB: float = -60.0
const POOL_3D: int = 14
const MUSIC_DB: float = -10.0
const MUSIC_FADE_SEC: float = 3.5
## Capas de la persecución: suenan siempre a la vez y solo cambia su volumen, así nunca se descuadran.
const HUNT_LAYERS: Array[String] = ["mus_hunt_low", "mus_hunt_mid", "mus_hunt_high"]
const HUNT_MIX: Dictionary = {
	"calm": [0.0, -60.0, -60.0], "wary": [-2.0, -1.0, -60.0], "chase": [-6.0, -3.0, 0.0], "silence": [-34.0, -60.0, -60.0],
}

var _streams: Dictionary = {}
var _steps: Dictionary = {}
var _pool: Array[AudioStreamPlayer3D] = []
var _pool_next: int = 0
var _step_player: AudioStreamPlayer
var _ui: AudioStreamPlayer
var _heart: AudioStreamPlayer
var _voice: AudioStreamPlayer
## Dos platos para fundir una pieza con la siguiente.
var _decks: Array[AudioStreamPlayer] = []
var _deck: int = 0
var _hunt: AudioStreamSynchronized
var _hunt_db: Array[float] = [SILENT_DB, SILENT_DB, SILENT_DB]
var _threat_state: String = "ASLEEP"
var _beds: Dictionary = {}
var _zones: Array[Dictionary] = []
var _bed_now: String = ""
var _zone_music: String = ""
var _forced_music: String = ""
var _music_now: String = ""
var _hush: float = 0.0
var _duck: float = 0.0
var _heart_in: float = 0.0
var _threat: float = 0.0
var _rain: AudioStreamPlayer
var _rain_level: float = 0.0
var _rain_inside: float = 0.0

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	for i in POOL_3D:
		var player := AudioStreamPlayer3D.new()
		player.bus = &"SFX"
		player.unit_size = 5.0
		player.attenuation_model = AudioStreamPlayer3D.ATTENUATION_INVERSE_DISTANCE
		add_child(player)
		_pool.append(player)
	_step_player = _flat(&"SFX", 4)
	_ui = _flat(&"UI", 4)
	_heart = _flat(&"SFX", 1)
	_voice = _flat(&"SFX", 1)
	EventBus.vo_flush_requested.connect(_stop_voice)
	_decks = [_flat(&"Music", 1), _flat(&"Music", 1)]
	_rain = _flat(&"Ambience", 1)
	_rain.volume_db = SILENT_DB
	for surface in STEP_SURFACES:
		var random := AudioStreamRandomizer.new()
		random.random_pitch = 1.07
		random.random_volume_offset_db = 1.2
		for i in 4:
			var path := STEP_DIR % [surface, i]
			if ResourceLoader.exists(path):
				random.add_stream(-1, load(path) as AudioStream)
		_steps[surface] = random
	apply_bus_volumes()
	EventBus.step_taken.connect(_on_step)
	EventBus.lantern_toggled.connect(func(_on: bool) -> void: _play_ui_stream("lantern", -4.0))
	EventBus.settings_changed.connect(apply_bus_volumes)
	EventBus.threat_changed.connect(func(level: float, state: String) -> void:
		_threat = level
		_threat_state = state
	)

func _flat(bus: StringName, voices: int) -> AudioStreamPlayer:
	var player := AudioStreamPlayer.new()
	player.bus = bus
	player.max_polyphony = voices
	add_child(player)
	return player

func _is_loop(sound: String) -> bool:
	if sound.begins_with("mus_end_") or sound == "mus_solved":
		return false
	return sound.begins_with("amb_") or sound.begins_with("mus_") or sound == "train_loop"

## Sonido por nombre. Los bucles (ambientes, música, tren) se marcan aquí porque el WAV no lo indica.
func stream(sound: String) -> AudioStream:
	if not _streams.has(sound):
		var path := DIR % sound
		var res: AudioStream = load(path) as AudioStream if ResourceLoader.exists(path) else null
		if res == null:
			push_warning("Falta el sonido %s" % sound)
		if res is AudioStreamWAV and _is_loop(sound):
			var wav := res as AudioStreamWAV
			wav.loop_mode = AudioStreamWAV.LOOP_FORWARD
			wav.loop_begin = 0
			wav.loop_end = int(wav.get_length() * float(wav.mix_rate))
		_streams[sound] = res
	return _streams[sound] as AudioStream

func play_at(sound: String, pos: Vector3, reach_m: float = 26.0) -> void:
	var player := _pool[_pool_next]
	_pool_next = (_pool_next + 1) % POOL_3D
	player.stream = stream(sound)
	player.global_position = pos
	player.max_distance = reach_m * 2.0
	player.unit_size = maxf(2.0, reach_m * 0.22)
	player.pitch_scale = randf_range(0.96, 1.04)
	player.volume_db = randf_range(-1.5, 0.0)
	player.play()

## Campanilla de la canción. from_phone la filtra como si llegara por el auricular.
func play_note(index: int, pos: Vector3, from_phone: bool = false) -> void:
	play_at("note_%d" % index, pos, 30.0)
	var player := _pool[(_pool_next + POOL_3D - 1) % POOL_3D]
	player.pitch_scale = 1.0
	player.volume_db = -5.0 if from_phone else 0.0

func play_ui(sound: String) -> void:
	_play_ui_stream(sound, 0.0)

func _play_ui_stream(sound: String, volume_db: float) -> void:
	_ui.stream = stream(sound)
	_ui.volume_db = volume_db
	_ui.pitch_scale = randf_range(0.97, 1.03)
	_ui.play()

func _stop_voice() -> void:
	_voice.stop()
	_duck = 0.0

## Voz grabada de una línea, si existe (assets/audio/vo/<idioma>/<clave>.ogg). Siempre baja ambiente y música.
## Devuelve cuánto dura la línea: el tiempo de lectura o el de la grabación, el que sea mayor.
func play_voice(key: String, reading_sec: float) -> float:
	_duck = reading_sec
	var path := VOICE_PATH % [Localization.current_locale, key]
	if ResourceLoader.exists(path):
		_voice.stream = load(path) as AudioStream
		_voice.play()
		_duck = maxf(reading_sec, _voice.stream.get_length() + 0.25)
	return _duck

## Cambia de pieza fundiendo la que suena con la nueva. "" deja solo el ambiente.
func play_music(id: String) -> void:
	if id == _music_now:
		return
	_music_now = id
	var old := _decks[_deck]
	var out := create_tween()
	out.tween_property(old, "volume_db", SILENT_DB, MUSIC_FADE_SEC)
	out.tween_callback(old.stop)
	if id.is_empty():
		return
	_deck = 1 - _deck
	var next := _decks[_deck]
	next.stream = _hunt_stream() if id == "hunt" else stream("mus_" + id)
	next.volume_db = SILENT_DB
	next.play()
	create_tween().tween_property(next, "volume_db", MUSIC_DB, MUSIC_FADE_SEC).set_trans(Tween.TRANS_EXPO).set_ease(Tween.EASE_OUT)

func _hunt_stream() -> AudioStream:
	if _hunt == null:
		_hunt = AudioStreamSynchronized.new()
		_hunt.stream_count = HUNT_LAYERS.size()
		for i in HUNT_LAYERS.size():
			_hunt.set_sync_stream(i, stream(HUNT_LAYERS[i]))
			_hunt.set_sync_stream_volume(i, _hunt_db[i])
	return _hunt

## Abre y cierra capas según lo que hace el Revisor. Sube deprisa y baja despacio: el susto tarda en irse.
func _mix_hunt(delta: float) -> void:
	var mood := "calm"
	if _threat_state == "LISTEN" or _threat_state == "ATTENTION":
		mood = "silence"
	elif _threat_state == "PURSUIT":
		mood = "chase"
	elif _threat > 0.04 and _threat_state in ["SUSPECT", "INVESTIGATE", "SEARCH"]:
		mood = "wary"
	var mix := HUNT_MIX[mood] as Array
	for i in _hunt_db.size():
		var target := float(mix[i])
		_hunt_db[i] = move_toward(_hunt_db[i], target, delta * (70.0 if target > _hunt_db[i] else 11.0))
		_hunt.set_sync_stream_volume(i, _hunt_db[i])

## Silencio dramático: todo el ambiente cae y vuelve.
func hush(seconds: float) -> void:
	_hush = seconds

## Ambiente y música que corresponden a los metros andados. En el menú y el tren, los metros son negativos.
func set_progress(metres: float) -> void:
	if _zones.is_empty():
		for item: Variant in WorldData.new().raw["ambience"] as Array:
			_zones.append(item as Dictionary)
	var bed := ""
	var music := ""
	for zone in _zones:
		if metres >= float(zone["s"]):
			bed = str(zone["bed"])
			music = str(zone["music"])
	if bed != _bed_now:
		_bed_now = bed
		if not _beds.has(bed):
			var player := _flat(&"Ambience", 1)
			player.stream = stream(bed)
			player.volume_db = SILENT_DB
			player.play(randf() * 8.0)
			_beds[bed] = player
	_zone_music = music
	if not _music_now.begins_with("end_"):
		play_music(music if _forced_music.is_empty() else _forced_music)

## Música de una escena, por encima de la del lugar. "" devuelve la del lugar.
func force_music(id: String) -> void:
	_forced_music = id
	play_music(_zone_music if id.is_empty() else id)

## Lluvia: cantidad (0..1) y si el jugador está bajo techo, donde suena más apagada.
func set_rain(level: float, covered: bool) -> void:
	_rain_level = level
	_rain_inside = 1.0 if covered else 0.0

func _process(delta: float) -> void:
	if _hunt and _music_now == "hunt":
		_mix_hunt(delta)
	if _rain_level > 0.01 and not _rain.playing:
		_rain.stream = stream("amb_rain")
		_rain.play()
	elif _rain_level <= 0.01 and _rain.playing and _rain.volume_db < -50.0:
		_rain.stop()
	if _rain.playing:
		var wanted := db_to_linear(-7.0 - 9.0 * _rain_inside) * _rain_level * (0.15 if _hush > 0.0 else 1.0)
		_rain.volume_db = linear_to_db(maxf(0.001, move_toward(db_to_linear(_rain.volume_db), wanted, delta * 0.5)))
	_hush = maxf(0.0, _hush - delta)
	_duck = maxf(0.0, _duck - delta)
	var ducked := Tuning.ducking_ambience_db if _duck > 0.0 else 0.0
	for id: String in _beds:
		var player := _beds[id] as AudioStreamPlayer
		var target := SILENT_DB if id != _bed_now or _hush > 0.0 else BED_DB + ducked - 6.0 * _threat
		# Fundido en amplitud: unos 4 s para cambiar de zona, medio segundo para callarse.
		var now := db_to_linear(player.volume_db)
		player.volume_db = linear_to_db(maxf(0.001, move_toward(now, db_to_linear(target), delta * (0.7 if _hush > 0.0 else 0.10))))
	if _threat > 0.25:
		_heart_in -= delta
		if _heart_in <= 0.0:
			_heart_in = lerpf(1.15, 0.52, _threat)
			_heart.stream = stream("heartbeat")
			_heart.volume_db = lerpf(-20.0, -3.0, _threat)
			_heart.play()

func _on_step(surface: StringName, intensity: float) -> void:
	# La hierba no tiene grabación propia: se usa la grava, más suave.
	var on_grass := surface == &"hierba"
	_step_player.stream = _steps.get("grava_via" if on_grass else String(surface), _steps["asfalto"]) as AudioStream
	_step_player.volume_db = linear_to_db(maxf(intensity, 0.15)) - (13.0 if on_grass else 6.0)
	_step_player.play()

func apply_bus_volumes() -> void:
	for bus: String in GameState.bus_volumes:
		var index := AudioServer.get_bus_index(bus)
		if index >= 0:
			var value := clampf(float(GameState.bus_volumes[bus]), 0.0, 1.0)
			AudioServer.set_bus_mute(index, value <= 0.001)
			AudioServer.set_bus_volume_db(index, linear_to_db(maxf(value, 0.001)))
