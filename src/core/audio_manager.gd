extends Node
## 5-bus audio manager with dedicated polyphonic voice pools:
## - 4 rotating footstep players (so steps never cut off chimes/coins/UI)
## - 4 SFX players + dedicated train + UI + heartbeat + ambience + music
## - Loads 24 physically-modeled multi-band Foley footstep WAVs (6 surfaces x 4 variants)
##   from res://assets/audio/sfx/steps/ with procedural fallback if missing.
## - External CC0 .ogg/.wav drops replace files in res://assets/audio/ directly.

const STEP_DIR := "res://assets/audio/sfx/steps/"
const SFX_DIR := "res://assets/audio/sfx/"

var _step_players: Array[AudioStreamPlayer] = []
var _step_idx: int = 0
var _sfx_players: Array[AudioStreamPlayer] = []
var _sfx_idx: int = 0
var _train_player: AudioStreamPlayer
var _ui_player: AudioStreamPlayer
var _heart_player: AudioStreamPlayer
var _amb_player: AudioStreamPlayer
var _music_player: AudioStreamPlayer
var _duck_tween: Tween
var _amb_base_db: float = -3.0
var _music_base_db: float = -4.0

var _step_randomizers: Dictionary = {}
var _ui_click_wav: AudioStream
var _ui_hover_wav: AudioStream
var _paper_wav: AudioStream
var _lantern_wav: AudioStream
var _ignite_wav: AudioStream
var _chime_wav: AudioStream
var _coin_wav: AudioStream
var _bell_wav: AudioStream
var _train_wav: AudioStream
var _alert_wav: AudioStream
var _heart_wav: AudioStream
var _amb_streams: Dictionary = {}
var _music_theme_wav: AudioStream
var _music_tension_wav: AudioStream
var _current_mood: String = "midday"
var _last_alert_state: String = "PATROL"
var _heart_cooldown: float = 0.0

func _ready() -> void:
	for i in 4:
		var sp := AudioStreamPlayer.new()
		sp.bus = &"SFX"
		sp.max_polyphony = 2
		add_child(sp)
		_step_players.append(sp)

	for i in 4:
		var xp := AudioStreamPlayer.new()
		xp.bus = &"SFX"
		xp.max_polyphony = 2
		add_child(xp)
		_sfx_players.append(xp)

	_train_player = AudioStreamPlayer.new()
	_train_player.bus = &"SFX"
	_train_player.max_polyphony = 2
	add_child(_train_player)

	_heart_player = AudioStreamPlayer.new()
	_heart_player.bus = &"SFX"
	_heart_player.max_polyphony = 1
	add_child(_heart_player)

	_ui_player = AudioStreamPlayer.new()
	_ui_player.bus = &"UI"
	_ui_player.max_polyphony = 4
	add_child(_ui_player)

	_amb_player = AudioStreamPlayer.new()
	_amb_player.bus = &"Ambience"
	_amb_player.max_polyphony = 1
	add_child(_amb_player)

	_music_player = AudioStreamPlayer.new()
	_music_player.bus = &"Music"
	_music_player.max_polyphony = 1
	add_child(_music_player)

	_build_streams()
	apply_bus_volumes()

	EventBus.step_taken.connect(_on_step_taken)
	EventBus.lantern_toggled.connect(_on_lantern_toggled)
	EventBus.diary_toggled.connect(_on_diary_toggled)
	EventBus.vo_line_requested.connect(_on_vo_requested)
	EventBus.settings_changed.connect(apply_bus_volumes)
	EventBus.threat_alert_changed.connect(_on_threat_alert_changed)

func _process(delta: float) -> void:
	if _heart_cooldown > 0.0:
		_heart_cooldown -= delta

func _next_sfx() -> AudioStreamPlayer:
	var p := _sfx_players[_sfx_idx]
	_sfx_idx = (_sfx_idx + 1) % _sfx_players.size()
	return p

func _next_step() -> AudioStreamPlayer:
	var p := _step_players[_step_idx]
	_step_idx = (_step_idx + 1) % _step_players.size()
	return p

func apply_bus_volumes() -> void:
	for bus_name: String in ["Master", "Music", "SFX", "Ambience", "UI"]:
		var val: float = clampf(float(GameState.bus_volumes.get(bus_name, 0.85)), 0.0, 1.0)
		set_bus_volume(StringName(bus_name), val)
	_amb_base_db = linear_to_db(maxf(float(GameState.bus_volumes.get("Ambience", 0.8)), 0.001))
	_music_base_db = linear_to_db(maxf(float(GameState.bus_volumes.get("Music", 0.72)), 0.001))

func set_bus_volume(bus_name: StringName, value_0_to_1: float) -> void:
	var bus_idx: int = AudioServer.get_bus_index(bus_name)
	if bus_idx == -1:
		return
	AudioServer.set_bus_mute(bus_idx, value_0_to_1 <= 0.001)
	if value_0_to_1 > 0.001:
		AudioServer.set_bus_volume_linear(bus_idx, value_0_to_1)

func play_ui_click() -> void:
	_ui_player.stream = _ui_click_wav
	_ui_player.pitch_scale = randf_range(0.95, 1.06)
	_ui_player.volume_db = randf_range(-2.2, -0.5)
	_ui_player.play()

func play_ui_hover() -> void:
	_ui_player.stream = _ui_hover_wav
	_ui_player.pitch_scale = randf_range(0.96, 1.05)
	_ui_player.volume_db = -10.5
	_ui_player.play()

func play_paper() -> void:
	_ui_player.stream = _paper_wav
	_ui_player.pitch_scale = randf_range(0.92, 1.08)
	_ui_player.volume_db = -3.0
	_ui_player.play()

func play_chime(pitch_mult: float = 1.0) -> void:
	var p := _next_sfx()
	p.stream = _chime_wav
	p.pitch_scale = pitch_mult * randf_range(0.985, 1.015)
	p.volume_db = -2.0
	p.play()

func play_coin() -> void:
	var p := _next_sfx()
	p.stream = _coin_wav
	p.pitch_scale = randf_range(0.95, 1.05)
	p.volume_db = -1.5
	p.play()

func play_stone_ignite() -> void:
	var p := _next_sfx()
	p.stream = _ignite_wav
	p.pitch_scale = randf_range(0.94, 1.06)
	p.volume_db = -2.0
	p.play()

func play_crossing_bell() -> void:
	var p := _next_sfx()
	p.stream = _bell_wav
	p.pitch_scale = randf_range(0.99, 1.01)
	p.volume_db = -6.5
	p.play()

func play_train_pass() -> void:
	_train_player.stream = _train_wav
	_train_player.pitch_scale = randf_range(0.97, 1.03)
	_train_player.volume_db = -2.5
	_train_player.play()

func play_alert_pulse() -> void:
	var p := _next_sfx()
	p.stream = _alert_wav
	p.pitch_scale = randf_range(0.94, 1.04)
	p.volume_db = -4.5
	p.play()

func start_ambience() -> void:
	set_ambience_mood(_current_mood)

func set_ambience_mood(preset_id: String) -> void:
	_current_mood = preset_id
	var bus_idx: int = AudioServer.get_bus_index(&"Ambience")
	if bus_idx != -1:
		var lpf := AudioServer.get_bus_effect(bus_idx, 0) as AudioEffectLowPassFilter
		if lpf:
			match preset_id:
				"midday":
					lpf.cutoff_hz = 16500.0
				"dusk":
					lpf.cutoff_hz = 6400.0
				"night":
					lpf.cutoff_hz = 2200.0
				"dawn":
					lpf.cutoff_hz = 10500.0

	var target_amb: AudioStream = _amb_streams.get(preset_id, _amb_streams.get("midday")) as AudioStream
	if target_amb and (_amb_player.stream != target_amb or not _amb_player.playing):
		_amb_player.stream = target_amb
		_amb_player.volume_db = -10.0
		_amb_player.play()

	var target_mus: AudioStream = _music_tension_wav if preset_id == "night" else _music_theme_wav
	if target_mus and (_music_player.stream != target_mus or not _music_player.playing):
		_music_player.stream = target_mus
		_music_player.volume_db = -12.5 if preset_id == "night" else -14.5
		_music_player.play()

func _on_step_taken(surface_type: StringName, intensity: float) -> void:
	var rand_stream: AudioStreamRandomizer = _step_randomizers.get(String(surface_type), _step_randomizers.get("asfalto")) as AudioStreamRandomizer
	if rand_stream == null:
		return
	var p := _next_step()
	p.stream = rand_stream
	p.pitch_scale = randf_range(0.94, 1.07)
	var vol_offset: float = linear_to_db(maxf(intensity, 0.15)) + randf_range(-1.2, 1.0)
	p.volume_db = clampf(vol_offset - 5.5, -24.0, -1.0)
	p.play()

func _on_lantern_toggled(_is_on: bool) -> void:
	var p := _next_sfx()
	p.stream = _lantern_wav
	p.pitch_scale = randf_range(0.92, 1.08)
	p.volume_db = -5.0
	p.play()

func _on_diary_toggled(_is_open: bool) -> void:
	play_paper()

func _on_vo_requested(_speaker_key: String, _text_key: String, duration_sec: float) -> void:
	_duck_for(maxf(duration_sec, 1.8))

func _on_threat_alert_changed(alert_level: float, state_name: String) -> void:
	if state_name == "SUSPECT" and _last_alert_state == "PATROL":
		play_alert_pulse()
	elif state_name == "PURSUIT" and _last_alert_state != "PURSUIT":
		play_alert_pulse()
	_last_alert_state = state_name

	if alert_level > 0.28 and _heart_cooldown <= 0.0 and _heart_wav:
		_heart_player.stream = _heart_wav
		_heart_player.pitch_scale = lerpf(0.9, 1.35, alert_level)
		_heart_player.volume_db = lerpf(-18.0, -4.0, alert_level)
		_heart_player.play()
		_heart_cooldown = lerpf(1.25, 0.62, alert_level)

func _duck_for(hold_sec: float) -> void:
	var amb_idx: int = AudioServer.get_bus_index(&"Ambience")
	var mus_idx: int = AudioServer.get_bus_index(&"Music")
	if amb_idx == -1 or mus_idx == -1:
		return
	if _duck_tween and _duck_tween.is_valid():
		_duck_tween.kill()
	_duck_tween = create_tween()
	_duck_tween.set_parallel(true)
	_duck_tween.tween_method(func(db: float) -> void: AudioServer.set_bus_volume_db(amb_idx, db), _amb_base_db, _amb_base_db + Tuning.ducking_ambience_db, Tuning.ducking_fade_sec)
	_duck_tween.tween_method(func(db: float) -> void: AudioServer.set_bus_volume_db(mus_idx, db), _music_base_db, _music_base_db + Tuning.ducking_music_db, Tuning.ducking_fade_sec)
	_duck_tween.chain().tween_interval(hold_sec)
	_duck_tween.chain().set_parallel(true)
	_duck_tween.tween_method(func(db: float) -> void: AudioServer.set_bus_volume_db(amb_idx, db), _amb_base_db + Tuning.ducking_ambience_db, _amb_base_db, Tuning.ducking_fade_sec * 1.4)
	_duck_tween.tween_method(func(db: float) -> void: AudioServer.set_bus_volume_db(mus_idx, db), _music_base_db + Tuning.ducking_music_db, _music_base_db, Tuning.ducking_fade_sec * 1.4)

func _try_load_audio(path: String) -> AudioStream:
	if ResourceLoader.exists(path):
		var res := load(path)
		if res is AudioStream:
			return res as AudioStream
	return null

func _build_streams() -> void:
	var surfaces: Array[String] = ["asfalto", "adoquin", "grava_via", "madera_hueca", "metal_estacion", "agua_somera"]
	for surf: String in surfaces:
		var rnd := AudioStreamRandomizer.new()
		rnd.random_pitch = 1.07
		rnd.random_volume_offset_db = 1.2
		var loaded: int = 0
		for v in 4:
			var s_path := "%s%s_%02d.wav" % [STEP_DIR, surf, v]
			var stream := _try_load_audio(s_path)
			if stream:
				rnd.add_stream(loaded, stream, 1.0)
				loaded += 1
		if loaded == 0:
			# Filtered fallback only if WAVs are not imported yet
			for v in 3:
				rnd.add_stream(v, _synth_filtered_step(0.14, 150.0 + v * 20.0, 100 + v * 73), 1.0)
		_step_randomizers[surf] = rnd

	_paper_wav = _try_load_audio(SFX_DIR + "paper_flip.wav")
	if _paper_wav == null:
		_paper_wav = _synth_filtered_step(0.14, 1800.0, 991)
	_heart_wav = _try_load_audio(SFX_DIR + "heartbeat.wav")
	_alert_wav = _try_load_audio(SFX_DIR + "anomaly_telegraph.wav")
	if _alert_wav == null:
		_alert_wav = _synth_tone(0.85, 65.4, 0.28, 1.5)

	_ui_click_wav = _synth_tone(0.055, 520.0, 0.14, 1.0)
	_ui_hover_wav = _synth_tone(0.032, 740.0, 0.08, 1.0)
	_lantern_wav = _synth_filtered_step(0.12, 320.0, 412)
	_ignite_wav = _synth_filtered_step(0.36, 260.0, 523)
	_chime_wav = _synth_chime(1.45, 1318.5, 0.28)
	_coin_wav = _synth_chime(0.45, 1864.7, 0.22)
	_bell_wav = _synth_crossing_bell(1.4)
	_train_wav = _synth_train_pass(4.2)

	_amb_streams["midday"] = _synth_coastal_ambience(5.0, true, 0.22)
	_amb_streams["dusk"] = _synth_coastal_ambience(5.0, false, 0.18)
	_amb_streams["night"] = _synth_night_ambience(5.0)
	_amb_streams["dawn"] = _synth_coastal_ambience(5.0, false, 0.25)

	_music_theme_wav = _synth_coastal_piano_loop(8.0)
	_music_tension_wav = _synth_tension_drone(6.0)

func _synth_filtered_step(duration: float, cutoff_hz: float, seed_val: int) -> AudioStreamWAV:
	var rate: int = 22050
	var count: int = int(duration * rate)
	var data := PackedByteArray()
	data.resize(count * 2)
	var rng := RandomNumberGenerator.new()
	rng.seed = seed_val
	var lp: float = 0.0
	var alpha: float = clampf(cutoff_hz / float(rate), 0.02, 0.65)
	for i in count:
		var t: float = float(i) / float(rate)
		var env: float = exp(-t * (4.2 / maxf(duration, 0.04))) * minf(float(i) / 40.0, 1.0)
		lp = lerpf(lp, rng.randf_range(-1.0, 1.0), alpha)
		_write_pcm16(data, i, lp * env * 0.85)
	return _make_wav(data, rate, false)

func _synth_tone(duration: float, freq_hz: float, amp: float, harmonic_mod: float) -> AudioStreamWAV:
	var rate: int = 22050
	var count: int = int(duration * rate)
	var data := PackedByteArray()
	data.resize(count * 2)
	for i in count:
		var t: float = float(i) / float(rate)
		var env: float = exp(-t * (4.8 / maxf(duration, 0.04))) * minf(float(i) / 56.0, 1.0)
		var s: float = (sin(TAU * freq_hz * t) + 0.24 * sin(TAU * freq_hz * 2.01 * harmonic_mod * t)) * env * amp
		_write_pcm16(data, i, s)
	return _make_wav(data, rate, false)

func _synth_chime(duration: float, freq_hz: float, amp: float) -> AudioStreamWAV:
	var rate: int = 22050
	var count: int = int(duration * rate)
	var data := PackedByteArray()
	data.resize(count * 2)
	for i in count:
		var t: float = float(i) / float(rate)
		var env: float = exp(-t * 2.6) * minf(float(i) / 42.0, 1.0)
		var s: float = (
			sin(TAU * freq_hz * t) * 0.58
			+ sin(TAU * freq_hz * 2.756 * t) * 0.28 * exp(-t * 3.8)
			+ sin(TAU * freq_hz * 5.404 * t) * 0.14 * exp(-t * 5.2)
		) * env * amp
		_write_pcm16(data, i, s)
	return _make_wav(data, rate, false)

func _synth_crossing_bell(duration: float) -> AudioStreamWAV:
	var rate: int = 22050
	var count: int = int(duration * rate)
	var data := PackedByteArray()
	data.resize(count * 2)
	for i in count:
		var t: float = float(i) / float(rate)
		var phase: float = fposmod(t, 0.45)
		var env: float = exp(-phase * 6.5) * minf(phase * 140.0, 1.0)
		var s: float = (sin(TAU * 987.77 * t) * 0.62 + sin(TAU * 1975.53 * t) * 0.26 + sin(TAU * 2959.0 * t) * 0.12) * env * 0.28
		_write_pcm16(data, i, s)
	return _make_wav(data, rate, false)

func _synth_train_pass(duration: float) -> AudioStreamWAV:
	var rate: int = 22050
	var count: int = int(duration * rate)
	var data := PackedByteArray()
	data.resize(count * 2)
	var rng := RandomNumberGenerator.new()
	rng.seed = 4401
	var lp: float = 0.0
	for i in count:
		var t: float = float(i) / float(rate)
		var norm: float = t / duration
		var doppler_env: float = sin(norm * PI)
		var clatter: float = 0.62 + 0.38 * absf(sin(TAU * 4.4 * t) * sin(TAU * 2.2 * t))
		lp = lerpf(lp, rng.randf_range(-1.0, 1.0), 0.09)
		var rumble: float = sin(TAU * (58.0 - norm * 10.0) * t) * 0.28
		var s: float = (lp * 0.72 + rumble) * doppler_env * clatter * 0.62
		_write_pcm16(data, i, s)
	return _make_wav(data, rate, false)

func _synth_coastal_ambience(duration: float, with_cicadas: bool, surf_amp: float) -> AudioStreamWAV:
	var rate: int = 16000
	var count: int = int(duration * rate)
	var data := PackedByteArray()
	data.resize(count * 2)
	var rng := RandomNumberGenerator.new()
	rng.seed = 2026 if with_cicadas else 2027
	var lp: float = 0.0
	for i in count:
		var t: float = float(i) / float(rate)
		var swell: float = 0.52 + 0.48 * sin(TAU * (t / duration))
		lp = lerpf(lp, rng.randf_range(-1.0, 1.0), 0.038)
		var s: float = lp * swell * surf_amp
		if with_cicadas:
			var buzz_env: float = 0.55 + 0.45 * sin(TAU * 0.65 * t)
			var cicada: float = sin(TAU * 4120.0 * t + sin(TAU * 22.0 * t) * 0.45) * 0.018 * buzz_env
			s += cicada
		_write_pcm16(data, i, s)
	return _make_wav(data, rate, true)

func _synth_night_ambience(duration: float) -> AudioStreamWAV:
	var rate: int = 16000
	var count: int = int(duration * rate)
	var data := PackedByteArray()
	data.resize(count * 2)
	var rng := RandomNumberGenerator.new()
	rng.seed = 8842
	var lp: float = 0.0
	for i in count:
		var t: float = float(i) / float(rate)
		lp = lerpf(lp, rng.randf_range(-1.0, 1.0), 0.022)
		var chirp_gate: float = maxf(0.0, sin(TAU * 1.4 * t))
		var cricket: float = sin(TAU * 3650.0 * t) * chirp_gate * 0.012
		var wind: float = lp * (0.45 + 0.35 * sin(TAU * (t / duration))) * 0.16
		_write_pcm16(data, i, wind + cricket)
	return _make_wav(data, rate, true)

func _synth_coastal_piano_loop(duration: float) -> AudioStreamWAV:
	var rate: int = 22050
	var count: int = int(duration * rate)
	var data := PackedByteArray()
	data.resize(count * 2)
	var notes: Array[Array] = [
		[0.0, 261.63], [0.5, 329.63], [1.0, 392.00], [1.5, 493.88],
		[2.0, 174.61], [2.5, 261.63], [3.0, 329.63], [3.5, 440.00],
		[4.0, 220.00], [4.5, 261.63], [5.0, 329.63], [5.5, 392.00],
		[6.0, 196.00], [6.5, 261.63], [7.0, 293.66], [7.5, 392.00],
	]
	for i in count:
		var t: float = float(i) / float(rate)
		var s: float = 0.0
		for n_item: Array in notes:
			var dt: float = t - float(n_item[0])
			if dt >= 0.0 and dt < 2.2:
				var f: float = float(n_item[1])
				var env: float = exp(-dt * 1.9) * minf(dt * 85.0, 1.0)
				s += (sin(TAU * f * dt) * 0.68 + sin(TAU * f * 2.0 * dt) * 0.22 * exp(-dt * 2.5)) * env * 0.14
		var seam: float = minf(t * 6.0, 1.0) * minf((duration - t) * 6.0, 1.0)
		_write_pcm16(data, i, s * seam)
	return _make_wav(data, rate, true)

func _synth_tension_drone(duration: float) -> AudioStreamWAV:
	var rate: int = 16000
	var count: int = int(duration * rate)
	var data := PackedByteArray()
	data.resize(count * 2)
	for i in count:
		var t: float = float(i) / float(rate)
		var breathe: float = 0.6 + 0.4 * sin(TAU * (t / duration))
		var s: float = (sin(TAU * 55.0 * t) * 0.55 + sin(TAU * 82.41 * t) * 0.25 + sin(TAU * 110.5 * t) * 0.20) * breathe * 0.11
		_write_pcm16(data, i, s)
	return _make_wav(data, rate, true)

func _write_pcm16(data: PackedByteArray, idx: int, sample: float) -> void:
	var pcm: int = clampi(int(sample * 32767.0), -32767, 32767)
	data[idx * 2] = pcm & 0xFF
	data[idx * 2 + 1] = (pcm >> 8) & 0xFF

func _make_wav(data: PackedByteArray, rate: int, loop: bool) -> AudioStreamWAV:
	var wav := AudioStreamWAV.new()
	wav.format = AudioStreamWAV.FORMAT_16_BITS
	wav.mix_rate = rate
	if loop:
		wav.loop_mode = AudioStreamWAV.LOOP_FORWARD
		wav.loop_end = data.size() / 2
	wav.data = data
	return wav
