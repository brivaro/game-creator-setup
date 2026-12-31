class_name CrossingSignal
extends Node3D
## Los dos mástiles comparten el pulso de la campana. Las lentes no giran con los brazos.

var _bars: Array[FlagMover] = []
var _lamps: Array[MeshInstance3D] = []
var _red := StandardMaterial3D.new()
var _glass := StandardMaterial3D.new()
var _bell := AudioStreamPlayer3D.new()
var _phase: int = -1
var _elapsed: float = 0.0

func setup(west: FlagMover, east: FlagMover) -> void:
	_bars = [west, east]
	# Al continuar ya no circula el tren de la aparición.
	for bar in _bars:
		bar.release_barrier(true)
	set_process(false)
	global_position = west.global_position.lerp(east.global_position, 0.5) + Vector3.UP * 1.13
	# La marca del túnel usa la misma grabación una sola vez.
	var source := AudioManager.stream("crossing_bell") as AudioStreamWAV
	if source:
		var bell := source.duplicate() as AudioStreamWAV
		bell.loop_mode = AudioStreamWAV.LOOP_FORWARD
		bell.loop_end = roundi(Tuning.CROSSING_BEATS * Tuning.CROSSING_BEAT_SEC * bell.mix_rate)
		_bell.stream = bell
	_bell.bus = &"SFX"
	_bell.unit_size = 13.2
	_bell.max_distance = 120.0
	add_child(_bell)
	_glass.albedo_color = Color(0.24, 0.025, 0.02)
	_glass.roughness = 0.26
	_red.albedo_color = Color.RED
	_red.emission_enabled = true
	_red.emission = Color(1.0, 0.008, 0.002)
	_red.emission_energy_multiplier = Tuning.CROSSING_EMISSION
	var lens := SphereMesh.new()
	lens.radial_segments = 24
	lens.rings = 12
	for bar: Node3D in [west, east]:
		var side := -1.0 if bar == west else 1.0
		for offset: float in [-0.32, 0.32]:
			var lamp := MeshInstance3D.new()
			lamp.name = "CrossingLens%d" % _lamps.size()
			lamp.mesh = lens
			lamp.scale = Vector3(0.05, 0.22, 0.22)
			lamp.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			lamp.material_override = _glass
			add_child(lamp)
			lamp.global_position = bar.global_position + Vector3(side * 0.15, 1.13, side * (offset - 0.28))
			_lamps.append(lamp)

func start() -> void:
	_elapsed = 0.0
	_bell.play()
	_light(0)
	set_process(true)

func stop() -> void:
	if _phase < 0:
		return
	set_process(false)
	_bell.stop()
	for bar in _bars:
		bar.release_barrier(false)
	_light(-1)

func _process(delta: float) -> void:
	_elapsed += delta
	var t := _bell.get_playback_position() if _bell.playing else _elapsed
	_light(int(t / Tuning.CROSSING_BEAT_SEC) % 2)

func _light(phase: int) -> void:
	if _phase == phase:
		return
	_phase = phase
	for i in _lamps.size():
		_lamps[i].material_override = _red if i % 2 == phase else _glass
