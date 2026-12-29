class_name AmbientVFX
extends Node3D
## Chapter-appropriate atmospheric particles & practical fluorescent flicker:
## - Midday/Dusk (Ch.1-3): warm sunlit dust/pollen motes across the coastal route.
## - Night (Ch.4-5): drifting warm fireflies across the cedar sanctuary & shoreline.
## - Ch.5 platform fluorescent tube subtle electrical flicker.

var _day_motes: GPUParticles3D
var _night_fireflies: GPUParticles3D
var _fluorescent_light: OmniLight3D
var _flicker_t: float = 0.0
var _base_fluo_energy: float = 2.4

func _ready() -> void:
	_day_motes = _make_particles(
		"SunlitMotes",
		Vector3(0.0, 3.6, -24.0),
		Vector3(24.0, 4.5, 68.0),
		72,
		Color(1.0, 0.94, 0.74, 0.52),
		0.055,
		Vector3(0.24, -0.04, 0.10)
	)
	_night_fireflies = _make_particles(
		"NightFireflies",
		Vector3(0.0, 6.2, -138.0),
		Vector3(20.0, 3.2, 42.0),
		56,
		Color(0.95, 0.90, 0.44, 0.92),
		0.07,
		Vector3(0.0, 0.08, 0.0)
	)
	add_child(_day_motes)
	add_child(_night_fireflies)
	EventBus.time_of_day_requested.connect(_on_tod_changed)
	_on_tod_changed("midday", true)

func bind_fluorescent_light(light: OmniLight3D) -> void:
	_fluorescent_light = light
	if light:
		_base_fluo_energy = float(light.get_meta("base_energy", light.light_energy))

func _process(delta: float) -> void:
	if _fluorescent_light == null or not _fluorescent_light.visible:
		return
	_flicker_t += delta
	var wave: float = sin(_flicker_t * 31.0) * sin(_flicker_t * 7.3)
	var dip: float = 0.35 if wave > 0.86 else 1.0
	_fluorescent_light.light_energy = _base_fluo_energy * dip

func _on_tod_changed(preset_id: String, _instant: bool) -> void:
	var is_night: bool = preset_id == "night"
	if _day_motes:
		_day_motes.emitting = not is_night
	if _night_fireflies:
		_night_fireflies.emitting = is_night

func _make_particles(node_name: String, pos: Vector3, extents: Vector3, count: int, color: Color, radius: float, gravity_vec: Vector3) -> GPUParticles3D:
	var p := GPUParticles3D.new()
	p.name = node_name
	p.position = pos
	p.amount = count
	p.lifetime = 5.5
	p.preprocess = 2.0
	p.visibility_aabb = AABB(-extents, extents * 2.0)

	var pm := ParticleProcessMaterial.new()
	pm.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	pm.emission_box_extents = extents
	pm.direction = Vector3(0.0, 1.0, 0.0)
	pm.spread = 180.0
	pm.initial_velocity_min = 0.08
	pm.initial_velocity_max = 0.28
	pm.gravity = gravity_vec
	pm.color = color
	p.process_material = pm

	var sphere := SphereMesh.new()
	sphere.radius = radius
	sphere.height = radius * 2.0
	sphere.radial_segments = 6
	sphere.rings = 4
	var mat := StandardMaterial3D.new()
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.albedo_color = color
	mat.emission_enabled = true
	mat.emission = color
	mat.emission_energy_multiplier = 1.6
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	sphere.material = mat
	p.draw_pass_1 = sphere
	return p
