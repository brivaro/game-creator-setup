extends Node
## 5-bus audio manager with layered coastal ambience per time of day,
## 3-variant AudioStreamRandomizer footsteps across all 6 surfaces,
## crossing bell / passing train / stone lantern / warm coastal piano Music motif,
## ±5-12% pitch/volume variation, and sidechain ducking on VO / key sound clues.
## External CC0 .ogg/.wav drops can replace _build_streams() directly without changing callers.

var _sfx_player: AudioStreamPlayer
var _train_player: AudioStreamPlayer
var _ui_player: AudioStreamPlayer
var _amb_player: AudioStreamPlayer
var _music_player: AudioStreamPlayer
var _duck_tween: Tween
var _amb_base_db: float = -3.0
var _music_base_db: float = -4.0

var _step_randomizers: Dictionary = {}
var _ui_click_wav: AudioStreamWAV
var _ui_hover_wav: AudioStreamWAV
var _paper_wav: AudioStreamWAV
var _lantern_wav: AudioStreamWAV
var _ignite_wav: AudioStreamWAV
var _chime_wav: AudioStreamWAV
var _coin_wav: AudioStreamWAV
var _bell_wav: AudioStreamWAV
var _train_wav: AudioStreamWAV
var _alert_wav: AudioStreamWAV
var _amb_streams: Dictionary = {}
var _music_theme_wav: AudioStreamWAV
var _music_tension_wav: AudioStreamWAV
var _current_mood: String = "midday"

func _ready() -> void:
	_sfx_player = AudioStreamPlayer.new()
	_sfx_player.bus = &"SFX"
	_sfx_player.max_polyphony = 8
	add_child(_sfx_player)

	_train_player = AudioStreamPlayer.new()
	_train_player.bus = &"SFX"
	_train_player.max_polyphony = 2
	add_child(_train_player)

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
	_ui_player.volume_db = randf_range(-1.4, 0.2)
	_ui_player.play()

func play_ui_hover() -> void:
	_ui_player.stream = _ui_hover_wav
	_ui_player.pitch_scale = randf_range(0.96, 1.05)
	_ui_player.volume_db = -9.0
	_ui_player.play()

func play_paper() -> void:
	_ui_player.stream = _paper_wav
	_ui_player.pitch_scale = randf_range(0.92, 1.08)
	_ui_player.volume_db = -1.5
	_ui_player.play()

func play_chime(pitch_mult: float = 1.0) -> void:
	_sfx_player.stream = _chime_wav
	_sfx_player.pitch_scale = pitch_mult * randf_range(0.985, 1.015)
	_sfx_player.volume_db = -1.0
	_sfx_player.play()

func play_coin() -> void:
	_sfx_player.stream = _coin_wav
	_sfx_player.pitch_scale = randf_range(0.95, 1.05)
	_sfx_player.volume_db = -0.5
	_sfx_player.play()

func play_stone_ignite() -> void:
	_sfx_player.stream = _ignite_wav
	_sfx_player.pitch_scale = randf_range(0.94, 1.06)
	_sfx_player.volume_db = -1.5
	_sfx_player.play()

func play_crossing_bell() -> void:
	_sfx_player.stream = _bell_wav
	_sfx_player.pitch_scale = randf_range(0.99, 1.01)
	_sfx_player.volume_db = -6.0
	_sfx_player.play()

func play_train_pass() -> void:
	_train_player.stream = _train_wav
	_train_player.pitch_scale = randf_range(0.97, 1.03)
	_train_player.volume_db = -2.0
	_train_player.play()

func play_alert_pulse() -> void:
	_sfx_player.stream = _alert_wav
	_sfx_player.pitch_scale = randf_range(0.92, 1.02)
	_sfx_player.volume_db = -3.0
	_sfx_player.play()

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

	var target_amb: AudioStreamWAV = _amb_streams.get(preset_id, _amb_streams.get("midday")) as AudioStreamWAV
	if target_amb and _amb_player.stream != target_amb:
		_amb_player.stream = target_amb
		_amb_player.volume_db = -10.5
		_amb_player.play()
	elif target_amb and not _amb_player.playing:
		_amb_player.stream = target_amb
		_amb_player.volume_db = -10.5
		_amb_player.play()

	var target_mus: AudioStreamWAV = _music_tension_wav if preset_id == "night" else _music_theme_wav
	if target_mus and _music_player.stream != target_mus:
		_music_player.stream = target_mus
		_music_player.volume_db = -12.0 if preset_id == "night" else -14.0
		_music_player.play()
	elif target_mus and not _music_player.playing:
		_music_player.stream = target_mus
		_music_player.volume_db = -12.0 if preset_id == "night" else -14.0
		_music_player.play()

func _on_step_taken(surface_type: StringName, intensity: float) -> void:
	var rand_stream: AudioStreamRandomizer = _step_randomizers.get(String(surface_type), _step_randomizers.get("asfalto")) as AudioStreamRandomizer
	if rand_stream == null:
		return
	_sfx_player.stream = rand_stream
	_sfx_player.pitch_scale = randf_range(1.0 - Tuning.sfx_pitch_jitter, 1.0 + Tuning.sfx_pitch_jitter)
	var vol_offset: float = linear_to_db(maxf(intensity, 0.15)) + randf_range(-Tuning.sfx_volume_jitter_db, Tuning.sfx_volume_jitter_db)
	_sfx_player.volume_db = clampf(vol_offset - 5.0, -24.0, 2.0)
	_sfx_player.play()

func _on_lantern_toggled(_is_on: bool) -> void:
	_sfx_player.stream = _lantern_wav
	_sfx_player.pitch_scale = randf_range(0.92, 1.08)
	_sfx_player.volume_db = -4.0
	_sfx_player.play()

func _on_diary_toggled(_is_open: bool) -> void:
	play_paper()

func _on_vo_requested(_speaker_key: String, _text_key: String, duration_sec: float) -> void:
	_duck_for(maxf(duration_sec, 1.8))

func _on_threat_alert_changed(alert_level: float, state_name: String) -> void:
	if state_name == "PURSUIT" and alert_level > 0.85:
		if not _sfx_player.playing:
			play_alert_pulse()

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

func _build_streams() -> void:
	# 3 distinct AudioStreamRandomizer variants per footstep surface (6 surfaces x 3 = 18 samples)
	var surf_defs: Dictionary = {
		"asfalto": [118.0, 0.34, 0.46, 0.08],
		"adoquin": [170.0, 0.48, 0.36, 0.075],
		"grava_via": [240.0, 0.14, 0.86, 0.115],
		"madera_hueca": [92.0, 0.74, 0.24, 0.105],
		"metal_estacion": [325.0, 0.68, 0.20, 0.115],
		"agua_somera": [490.0, 0.18, 0.92, 0.15],
	}
	for surf: String in surf_defs.keys():
		var cfg: Array = surf_defs[surf] as Array
		var rnd := AudioStreamRandomizer.new()
		rnd.random_pitch = 1.0 + Tuning.sfx_pitch_jitter
		rnd.random_volume_offset_db = Tuning.sfx_volume_jitter_db
		for v in 3:
			var hz: float = float(cfg[0]) * (0.94 + float(v) * 0.06)
			var w: AudioStreamWAV = _synth_thump(float(cfg[3]), hz, float(cfg[1]), float(cfg[2]), 100 + v * 73 + int(hz))
			rnd.add_stream(v, w, 1.0)
		_step_randomizers[surf] = rnd

	_ui_click_wav = _synth_tone(0.055, 580.0, 0.16, 1.0)
	_ui_hover_wav = _synth_tone(0.032, 820.0, 0.10, 1.0)
	_paper_wav = _synth_thump(0.14, 960.0, 0.06, 0.88, 991)
	_lantern_wav = _synth_thump(0.10, 260.0, 0.34, 0.54, 412)
	_ignite_wav = _synth_thump(0.32, 190.0, 0.28, 0.82, 523)
	_chime_wav = _synth_chime(1.35, 1318.5, 0.28)
	_coin_wav = _synth_chime(0.42, 1864.7, 0.24)
	_bell_wav = _synth_crossing_bell(1.4)
	_train_wav = _synth_train_pass(3.8)
	_alert_wav = _synth_tone(0.75, 65.4, 0.34, 1.5)

	_amb_streams["midday"] = _synth_coastal_ambience(4.0, true, 0.22)
	_amb_streams["dusk"] = _synth_coastal_ambience(4.0, false, 0.18)
	_amb_streams["night"] = _synth_night_ambience(4.0)
	_amb_streams["dawn"] = _synth_coastal_ambience(4.0, false, 0.25)

	_music_theme_wav = _synth_coastal_piano_loop(8.0)
	_music_tension_wav = _synth_tension_drone(6.0)

func _synth_thump(duration: float, base_hz: float, tone_mix: float, noise_mix: float, seed_val: int) -> AudioStreamWAV:
	var rate: int = 22050
	var count: int = int(duration * rate)
	var data := PackedByteArray()
	data.resize(count * 2)
	var rng := RandomNumberGenerator.new()
	rng.seed = seed_val
	for i in count:
		var t: float = float(i) / float(rate)
		var env: float = exp(-t * (3.2 / maxf(duration, 0.04))) * minf(float(i) / 36.0, 1.0)
		var s: float = (sin(TAU * base_hz * t) * tone_mix + rng.randf_range(-1.0, 1.0) * noise_mix) * env * 0.62
		_write_pcm16(data, i, s)
	return _make_wav(data, rate, false)

func _synth_tone(duration: float, freq_hz: float, amp: float, harmonic_mod: float) -> AudioStreamWAV:
	var rate: int = 22050
	var count: int = int(duration * rate)
	var data := PackedByteArray()
	data.resize(count * 2)
	for i in count:
		var t: float = float(i) / float(rate)
		var env: float = exp(-t * (4.5 / maxf(duration, 0.04))) * minf(float(i) / 48.0, 1.0)
		var s: float = (sin(TAU * freq_hz * t) + 0.30 * sin(TAU * freq_hz * 2.02 * harmonic_mod * t)) * env * amp
		_write_pcm16(data, i, s)
	return _make_wav(data, rate, false)

func _synth_chime(duration: float, freq_hz: float, amp: float) -> AudioStreamWAV:
	var rate: int = 22050
	var count: int = int(duration * rate)
	var data := PackedByteArray()
	data.resize(count * 2)
	for i in count:
		var t: float = float(i) / float(rate)
		var env: float = exp(-t * 2.8) * minf(float(i) / 40.0, 1.0)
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
		var clatter: float = 0.65 + 0.35 * sin(TAU * 4.8 * t) * sin(TAU * 2.4 * t)
		lp = lerpf(lp, rng.randf_range(-1.0, 1.0), 0.10)
		var rumble: float = sin(TAU * (58.0 - norm * 10.0) * t) * 0.28
		var s: float = (lp * 0.72 + rumble) * doppler_env * clatter * 0.58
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
		lp = lerpf(lp, rng.randf_range(-1.0, 1.0), 0.042)
		var s: float = lp * swell * surf_amp
		if with_cicadas:
			var buzz_env: float = 0.55 + 0.45 * sin(TAU * 0.75 * t)
			var cicada: float = sin(TAU * 4120.0 * t + sin(TAU * 22.0 * t) * 0.45) * 0.024 * buzz_env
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
		lp = lerpf(lp, rng.randf_range(-1.0, 1.0), 0.025)
		var chirp_gate: float = maxf(0.0, sin(TAU * 1.5 * t))
		var cricket: float = sin(TAU * 3650.0 * t) * chirp_gate * 0.014
		var wind: float = lp * (0.45 + 0.35 * sin(TAU * (t / duration))) * 0.16
		_write_pcm16(data, i, wind + cricket)
	return _make_wav(data, rate, true)

func _synth_coastal_piano_loop(duration: float) -> AudioStreamWAV:
	# Gentle nostalgic pentatonic coastal piano motif (Cmaj9 / Fmaj7 / Amin7 / Gsus4)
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
		# Smooth seam fade at loop boundaries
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
