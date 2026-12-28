extends Node
## 5-bus audio manager with procedural placeholder synthesis (zero external WAV required in Graybox),
## ±5-12% pitch/volume randomization, and sidechain ducking on VO / key cues.
## In Phase 5, swap _synth_* streams with CC0 normalized .wav/.ogg + 3+ AudioStreamRandomizer variants.

var _sfx_player: AudioStreamPlayer
var _ui_player: AudioStreamPlayer
var _amb_player: AudioStreamPlayer
var _duck_tween: Tween
var _amb_base_db: float = -3.0
var _music_base_db: float = -4.0

var _step_samples: Dictionary = {}
var _ui_click_wav: AudioStreamWAV
var _paper_wav: AudioStreamWAV
var _lantern_wav: AudioStreamWAV
var _chime_wav: AudioStreamWAV
var _coin_wav: AudioStreamWAV
var _alert_wav: AudioStreamWAV
var _amb_cicada_wav: AudioStreamWAV

func _ready() -> void:
	_sfx_player = AudioStreamPlayer.new()
	_sfx_player.bus = &"SFX"
	_sfx_player.max_polyphony = 6
	add_child(_sfx_player)

	_ui_player = AudioStreamPlayer.new()
	_ui_player.bus = &"UI"
	_ui_player.max_polyphony = 4
	add_child(_ui_player)

	_amb_player = AudioStreamPlayer.new()
	_amb_player.bus = &"Ambience"
	_amb_player.max_polyphony = 1
	add_child(_amb_player)

	_build_placeholder_streams()
	apply_bus_volumes()

	EventBus.step_taken.connect(_on_step_taken)
	EventBus.lantern_toggled.connect(_on_lantern_toggled)
	EventBus.diary_toggled.connect(_on_diary_toggled)
	EventBus.vo_line_requested.connect(_on_vo_requested)
	EventBus.settings_changed.connect(apply_bus_volumes)
	EventBus.threat_alert_changed.connect(_on_threat_alert_changed)

func apply_bus_volumes() -> void:
	for bus_name in ["Master", "Music", "SFX", "Ambience", "UI"]:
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
	_ui_player.volume_db = randf_range(-1.2, 0.2)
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
	_sfx_player.pitch_scale = randf_range(0.96, 1.04)
	_sfx_player.volume_db = -0.5
	_sfx_player.play()

func play_alert_pulse() -> void:
	_sfx_player.stream = _alert_wav
	_sfx_player.pitch_scale = randf_range(0.9, 1.0)
	_sfx_player.volume_db = -3.0
	_sfx_player.play()

func start_ambience() -> void:
	if _amb_player.playing:
		return
	_amb_player.stream = _amb_cicada_wav
	_amb_player.volume_db = -18.0
	_amb_player.play()

func set_ambience_mood(preset_id: String) -> void:
	var bus_idx: int = AudioServer.get_bus_index(&"Ambience")
	if bus_idx == -1:
		return
	var lpf := AudioServer.get_bus_effect(bus_idx, 0) as AudioEffectLowPassFilter
	if lpf == null:
		return
	match preset_id:
		"midday":
			lpf.cutoff_hz = 16000.0
		"dusk":
			lpf.cutoff_hz = 6200.0
		"night":
			lpf.cutoff_hz = 1900.0
		"dawn":
			lpf.cutoff_hz = 9500.0

func _on_step_taken(surface_type: StringName, intensity: float) -> void:
	var wav: AudioStreamWAV = _step_samples.get(String(surface_type), _step_samples.get("asfalto")) as AudioStreamWAV
	if wav == null:
		return
	_sfx_player.stream = wav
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

func _build_placeholder_streams() -> void:
	_step_samples["asfalto"] = _synth_thump(0.08, 120.0, 0.35, 0.45)
	_step_samples["adoquin"] = _synth_thump(0.075, 165.0, 0.45, 0.38)
	_step_samples["grava_via"] = _synth_thump(0.11, 220.0, 0.15, 0.85)
	_step_samples["madera_hueca"] = _synth_thump(0.10, 95.0, 0.72, 0.25)
	_step_samples["metal_estacion"] = _synth_thump(0.11, 310.0, 0.65, 0.22)
	_step_samples["agua_somera"] = _synth_thump(0.14, 480.0, 0.18, 0.90)
	_ui_click_wav = _synth_tone(0.045, 520.0, 0.18)
	_paper_wav = _synth_thump(0.14, 900.0, 0.08, 0.85)
	_lantern_wav = _synth_thump(0.09, 260.0, 0.35, 0.55)
	_chime_wav = _synth_tone(0.95, 1320.0, 0.30)
	_coin_wav = _synth_tone(0.28, 1760.0, 0.26)
	_alert_wav = _synth_tone(0.65, 68.0, 0.32)
	_amb_cicada_wav = _synth_sea_loop(2.0)

func _synth_thump(duration: float, base_hz: float, tone_mix: float, noise_mix: float) -> AudioStreamWAV:
	var rate: int = 22050
	var count: int = int(duration * rate)
	var data := PackedByteArray()
	data.resize(count * 2)
	var rng := RandomNumberGenerator.new()
	rng.seed = int(base_hz * 10.0)
	for i in count:
		var t: float = float(i) / float(rate)
		var env: float = exp(-t * 28.0) * minf(float(i) / 48.0, 1.0)
		var s: float = (sin(TAU * base_hz * t) * tone_mix + rng.randf_range(-1.0, 1.0) * noise_mix) * env * 0.6
		var pcm: int = clampi(int(s * 32767.0), -32767, 32767)
		data[i * 2] = pcm & 0xFF
		data[i * 2 + 1] = (pcm >> 8) & 0xFF
	var wav := AudioStreamWAV.new()
	wav.format = AudioStreamWAV.FORMAT_16_BITS
	wav.mix_rate = rate
	wav.data = data
	return wav

func _synth_tone(duration: float, freq_hz: float, amp: float) -> AudioStreamWAV:
	var rate: int = 22050
	var count: int = int(duration * rate)
	var data := PackedByteArray()
	data.resize(count * 2)
	for i in count:
		var t: float = float(i) / float(rate)
		var env: float = exp(-t * (4.5 / maxf(duration, 0.05))) * minf(float(i) / 64.0, 1.0)
		var s: float = (sin(TAU * freq_hz * t) + 0.35 * sin(TAU * freq_hz * 2.02 * t)) * env * amp
		var pcm: int = clampi(int(s * 32767.0), -32767, 32767)
		data[i * 2] = pcm & 0xFF
		data[i * 2 + 1] = (pcm >> 8) & 0xFF
	var wav := AudioStreamWAV.new()
	wav.format = AudioStreamWAV.FORMAT_16_BITS
	wav.mix_rate = rate
	wav.data = data
	return wav

func _synth_sea_loop(duration: float) -> AudioStreamWAV:
	var rate: int = 16000
	var count: int = int(duration * rate)
	var data := PackedByteArray()
	data.resize(count * 2)
	var rng := RandomNumberGenerator.new()
	rng.seed = 2026
	var lp: float = 0.0
	for i in count:
		var t: float = float(i) / float(rate)
		var swell: float = 0.55 + 0.45 * sin(TAU * (t / duration))
		lp = lerpf(lp, rng.randf_range(-1.0, 1.0), 0.04)
		var s: float = lp * swell * 0.22
		var pcm: int = clampi(int(s * 32767.0), -32767, 32767)
		data[i * 2] = pcm & 0xFF
		data[i * 2 + 1] = (pcm >> 8) & 0xFF
	var wav := AudioStreamWAV.new()
	wav.format = AudioStreamWAV.FORMAT_16_BITS
	wav.mix_rate = rate
	wav.loop_mode = AudioStreamWAV.LOOP_FORWARD
	wav.loop_end = count
	wav.data = data
	return wav
