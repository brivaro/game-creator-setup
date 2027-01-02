extends Node
## Audio en 5 buses. Los ambientes se funden según los metros recorridos y los efectos suenan en su sitio.

const DIR: String = "res://assets/world/audio/%s.wav"
const STEP_DIR: String = "res://assets/audio/sfx/steps/%s_%02d.wav"
const VOICE_PATH: String = "res://assets/audio/vo/%s/%s.ogg"
const STEP_SURFACES: Array[String] = ["asfalto", "adoquin", "grava_via", "madera_hueca", "metal_estacion", "agua_somera"]
const NEW_SURFACES: Array[String] = ["hierba", "tatami", "madera_vieja", "tierra"]
const BED_DB: float = -9.0
const SILENT_DB: float = -60.0
const POOL_3D: int = 14
const MUSIC_DB: float = -10.0
const MUSIC_FADE_SEC: float = 3.5
## Capas de la persecución: suenan siempre a la vez y solo cambia su volumen, así nunca se descuadran.
const HUNT_LAYERS: Array[String] = ["mus_hunt_low", "mus_hunt_mid", "mus_hunt_high"]
const HUNT_MIX: Dictionary = {
	"calm": [-13.0, -60.0, -60.0], "wary": [-2.0, -1.0, -60.0], "chase": [-6.0, -3.0, 0.0], "silence": [-34.0, -60.0, -60.0],
}

var _streams: Dictionary = {}
var _steps: Dictionary = {}
var _pool: Array[AudioStreamPlayer3D] = []
## Por cada voz 3D: sonido, sitio, cuándo empezó y cuánto la apaga lo que hay en medio (0 a 1).
var _voices: Array[Dictionary] = []
var _ear_turn: int = 0
var _ear_ray := PhysicsRayQueryParameters3D.new()
var _room: AudioEffectReverb
var _room_in: float = 0.0
var _room_wet: float = 0.0
var _room_size: float = 0.3
var _last_voice: int = 0
var _step_player: AudioStreamPlayer
var _ui: AudioStreamPlayer
var _heart: AudioStreamPlayer
var _breath: AudioStreamPlayer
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
## Lo que queda de la pieza o del silencio que la sigue.
var _music_left: float = INF
var _resting: bool = false
var _music_now: String = ""
var _hush: float = 0.0
var _shade: float = 0.0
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
		_voices.append({"sound": "", "at": Vector3.ZERO, "born": -10.0, "wall": 0.0, "db": 0.0})
	_ear_ray.collision_mask = 1
	_build_room()
	_step_player = _flat(&"SFX", 4)
	_ui = _flat(&"UI", 4)
	_heart = _flat(&"SFX", 1)
	_breath = _flat(&"SFX", 2)
	_voice = _flat(&"SFX", 1)
	EventBus.vo_flush_requested.connect(_stop_voice)
	_decks = [_flat(&"Music", 1), _flat(&"Music", 1)]
	_rain = _flat(&"Ambience", 1)
	_rain.volume_db = SILENT_DB
	for surface in STEP_SURFACES + NEW_SURFACES:
		var random := AudioStreamRandomizer.new()
		random.random_pitch = 1.07
		random.random_volume_offset_db = 1.2
		for i in 4:
			var path := (DIR % ("step_%s_%d" % [surface, i])) if NEW_SURFACES.has(surface) else STEP_DIR % [surface, i]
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

## Menú o partida nueva: esto sobrevive al cambio de escena, así que no puede arrastrar la música, el miedo ni los silencios de la anterior.
func reset_run() -> void:
	for deck in _decks:
		deck.stop()
	_stop_voice()
	_music_now = ""
	_forced_music = ""
	_zone_music = ""
	_resting = false
	_music_left = INF
	_threat = 0.0
	_threat_state = "ASLEEP"
	_hush = 0.0
	_duck = 0.0
	_shade = 0.0

func _flat(bus: StringName, voices: int) -> AudioStreamPlayer:
	var player := AudioStreamPlayer.new()
	player.bus = bus
	player.max_polyphony = voices
	add_child(player)
	return player

func _is_loop(sound: String) -> bool:
	if sound.begins_with("mus_end_") or sound == "mus_solved":
		return false
	return sound.begins_with("amb_") or sound.begins_with("mus_") or sound.begins_with("loop_") or sound == "train_loop"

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
	var slot := _free_voice(sound, pos)
	if slot < 0:
		return
	_last_voice = slot
	var player := _pool[slot]
	player.stream = stream(sound)
	player.global_position = pos
	player.max_distance = reach_m * 2.0
	player.unit_size = maxf(2.0, reach_m * 0.22)
	player.pitch_scale = randf_range(0.96, 1.04)
	var voice := _voices[slot]
	voice["sound"] = sound
	voice["at"] = pos
	voice["born"] = Time.get_ticks_msec() * 0.001
	voice["db"] = randf_range(-1.5, 0.0)
	voice["wall"] = 0.0
	_muffle(slot)
	player.play()

## Campanilla de la canción. from_phone la filtra como si llegara por el auricular.
func play_note(index: int, pos: Vector3, from_phone: bool = false) -> void:
	play_at("note_%d" % index, pos, 30.0)
	_pool[_last_voice].pitch_scale = 1.0
	_voices[_last_voice]["db"] = -5.0 if from_phone else 0.0
	_muffle(_last_voice)

func play_ui(sound: String) -> void:
	_play_ui_stream(sound, 0.0)

## Sonido del propio cuerpo: no viene de ningún sitio.
func play_self(sound: String, volume_db: float) -> void:
	_breath.stream = stream(sound)
	_breath.volume_db = volume_db
	_breath.pitch_scale = randf_range(0.95, 1.05)
	_breath.play()

func threat() -> float:
	return _threat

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
	_resting = false
	_music_left = INF
	if id.is_empty():
		return
	_deck = 1 - _deck
	_start_deck(_hunt_stream() if id == "hunt" else stream("mus_" + id))
	# La música no acompaña siempre: cada pieza suena una vez y deja un silencio largo antes de volver.
	if Tuning.MUSIC_REST.has(id):
		_music_left = _decks[_deck].stream.get_length()

func _start_deck(what: AudioStream) -> void:
	var deck := _decks[_deck]
	deck.stream = what
	deck.volume_db = SILENT_DB
	deck.play()

## Suena, calla y vuelve. Un silencio dramático se lleva también la música.
func _tick_music(delta: float) -> void:
	_music_left -= delta
	if _music_left <= 0.0 and Tuning.MUSIC_REST.has(_music_now):
		_resting = not _resting
		if _resting:
			var rest := Tuning.MUSIC_REST[_music_now] as Vector2
			_music_left = randf_range(rest.x, rest.y)
		else:
			_start_deck(_decks[_deck].stream)
			_music_left = _decks[_deck].stream.get_length()
	for i in _decks.size():
		var deck := _decks[i]
		if not deck.playing:
			continue
		var on := i == _deck and not _music_now.is_empty() and not _resting and _hush <= 0.0
		var now := db_to_linear(deck.volume_db)
		var goal := db_to_linear(MUSIC_DB) if on else 0.0
		var pace := 1.0 / (0.5 if _hush > 0.0 else MUSIC_FADE_SEC)
		now = move_toward(now, goal, delta * pace * db_to_linear(MUSIC_DB))
		deck.volume_db = linear_to_db(maxf(0.0001, now))
		if now <= 0.0001 and not on and _hush <= 0.0:
			deck.stop()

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

## Apaga en parte el ambiente de la zona: 0 suena entero, 1 calla. Lo usan los sitios a cubierto.
func set_shade(amount: float) -> void:
	_shade = amount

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
	_tick_music(delta)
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
		var target := SILENT_DB if id != _bed_now or _hush > 0.0 else BED_DB + ducked - 6.0 * _threat + linear_to_db(maxf(0.001, 1.0 - _shade))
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
	_step_player.stream = _steps.get(String(surface), _steps["asfalto"]) as AudioStream
	_step_player.volume_db = linear_to_db(maxf(intensity, 0.15)) - 6.0
	_step_player.play()

func apply_bus_volumes() -> void:
	for bus: String in GameState.bus_volumes:
		var index := AudioServer.get_bus_index(bus)
		if index >= 0:
			var value := clampf(float(GameState.bus_volumes[bus]), 0.0, 1.0)
			AudioServer.set_bus_mute(index, value <= 0.001)
			AudioServer.set_bus_volume_db(index, linear_to_db(maxf(value, 0.001)))

# --- Voces 3D: reparto, paredes y eco del sitio ------------------------------------------

## Una voz libre o, si no queda, la más lejana y vieja. El mismo sonido no se apila en el mismo instante y lugar.
func _free_voice(sound: String, pos: Vector3) -> int:
	var now := Time.get_ticks_msec() * 0.001
	var camera := get_viewport().get_camera_3d()
	var best := -1
	var best_score := -INF
	for i in POOL_3D:
		var voice := _voices[i]
		if voice["sound"] == sound and now - float(voice["born"]) < Tuning.SOUND_STACK_SEC and (voice["at"] as Vector3).distance_to(pos) < 2.0:
			# Cada muesca vuelve a disparar el clic sin apilar varias voces.
			return i if sound == "dial" else -1
		var score := INF if not _pool[i].playing else now - float(voice["born"]) + (camera.global_position.distance_to(voice["at"] as Vector3) * 0.25 if camera else 0.0)
		if score > best_score:
			best_score = score
			best = i
	return best

func _muffle(slot: int) -> void:
	var wall := float(_voices[slot]["wall"])
	_pool[slot].volume_db = float(_voices[slot]["db"]) - Tuning.WALL_DB * wall
	_pool[slot].attenuation_filter_cutoff_hz = lerpf(Tuning.OPEN_AIR_HZ, Tuning.WALL_HZ, sqrt(wall))

## Lo que suena detrás de una pared llega apagado. Cada paso de física escucha una sola voz.
func _physics_process(delta: float) -> void:
	var camera := get_viewport().get_camera_3d()
	if camera == null or not camera.is_inside_tree() or not GameState.in_gameplay:
		return
	var space := camera.get_world_3d().direct_space_state
	_ear_turn = (_ear_turn + 1) % POOL_3D
	if _pool[_ear_turn].playing:
		_ear_ray.from = camera.global_position
		_ear_ray.to = camera.global_position.lerp(_voices[_ear_turn]["at"] as Vector3, 0.96)
		var hidden := 0.0 if space.intersect_ray(_ear_ray).is_empty() else 1.0
		_voices[_ear_turn]["wall"] = move_toward(float(_voices[_ear_turn]["wall"]), hidden, delta * POOL_3D * 3.0)
		_muffle(_ear_turn)
	_room_in -= delta
	if _room_in <= 0.0:
		_room_in = Tuning.ROOM_CHECK_SEC
		_listen_to_room(space, camera.global_position)
	_room.wet = move_toward(_room.wet, _room_wet, delta * 0.25)
	_room.room_size = move_toward(_room.room_size, _room_size, delta * 0.5)

func _build_room() -> void:
	_room = AudioEffectReverb.new()
	_room.wet = 0.0
	_room.dry = 1.0
	_room.damping = 0.55
	_room.hipass = 0.12
	AudioServer.add_bus_effect(AudioServer.get_bus_index("SFX"), _room)

## Mide el sitio con seis rayos: cuanto más cerrado y grande, más eco.
func _listen_to_room(space: PhysicsDirectSpaceState3D, ear: Vector3) -> void:
	var closed := 0
	var reach := 0.0
	for dir: Vector3 in [Vector3.UP, Vector3.LEFT, Vector3.RIGHT, Vector3.FORWARD, Vector3.BACK]:
		_ear_ray.from = ear
		_ear_ray.to = ear + dir * Tuning.ROOM_REACH_M
		var hit := space.intersect_ray(_ear_ray)
		if not hit.is_empty():
			closed += 1
			reach += ear.distance_to(hit["position"] as Vector3)
		elif dir == Vector3.UP:
			break
	var indoors := closed >= 4
	var mean := reach / maxf(1.0, float(closed))
	_room_wet = clampf(0.05 + mean * 0.035, 0.05, 0.34) if indoors else 0.0
	_room_size = clampf(0.18 + mean * 0.10, 0.2, 0.9)
