class_name TimeOfDayController
extends Node
## Drives dynamic AgX lighting, stylized sky dome, fog, water palette, and practical streetlamps
## across Midday (Ch.1-2), Dusk (Ch.3), Night (Ch.4-5), and Dawn (Ch.5 finale).

const PRESETS: Dictionary = {
	"midday": preload("res://config/lighting_presets/midday.tres"),
	"dusk": preload("res://config/lighting_presets/dusk.tres"),
	"night": preload("res://config/lighting_presets/night.tres"),
	"dawn": preload("res://config/lighting_presets/dawn.tres"),
}

@export var sun_light: DirectionalLight3D
@export var world_env: WorldEnvironment
@export var water_material: ShaderMaterial
@export var practical_lights_root: Node3D

var current_preset_id: String = "midday"
var _active_preset: LightingPreset
var _sky_mat: ShaderMaterial
var _tween: Tween

func _ready() -> void:
	if world_env and world_env.environment and world_env.environment.sky:
		_sky_mat = world_env.environment.sky.sky_material as ShaderMaterial
	EventBus.time_of_day_requested.connect(set_preset)
	set_preset("midday", true)

func set_preset(preset_id: String, instant: bool = false) -> void:
	if not PRESETS.has(preset_id):
		return
	var target: LightingPreset = PRESETS[preset_id] as LightingPreset
	current_preset_id = preset_id
	AudioManager.set_ambience_mood(preset_id)

	if _tween and _tween.is_valid():
		_tween.kill()

	if instant or _active_preset == null:
		_active_preset = target.duplicate() as LightingPreset
		_apply_state(_active_preset)
		return

	var start: LightingPreset = _active_preset.duplicate() as LightingPreset
	_tween = create_tween().set_ease(Tween.EASE_IN_OUT).set_trans(Tween.TRANS_SINE)
	_tween.tween_method(func(t: float) -> void:
		_blend_apply(start, target, t)
	, 0.0, 1.0, Tuning.tod_blend_duration_sec)

func _blend_apply(a: LightingPreset, b: LightingPreset, t: float) -> void:
	var blended := LightingPreset.new()
	blended.sun_rotation_deg = a.sun_rotation_deg.lerp(b.sun_rotation_deg, t)
	blended.sun_color = a.sun_color.lerp(b.sun_color, t)
	blended.sun_energy = lerpf(a.sun_energy, b.sun_energy, t)
	blended.sky_top_color = a.sky_top_color.lerp(b.sky_top_color, t)
	blended.sky_horizon_color = a.sky_horizon_color.lerp(b.sky_horizon_color, t)
	blended.cloud_color = a.cloud_color.lerp(b.cloud_color, t)
	blended.cloud_coverage = lerpf(a.cloud_coverage, b.cloud_coverage, t)
	blended.star_intensity = lerpf(a.star_intensity, b.star_intensity, t)
	blended.ambient_color = a.ambient_color.lerp(b.ambient_color, t)
	blended.ambient_energy = lerpf(a.ambient_energy, b.ambient_energy, t)
	blended.fog_color = a.fog_color.lerp(b.fog_color, t)
	blended.fog_density = lerpf(a.fog_density, b.fog_density, t)
	blended.volumetric_fog_enabled = b.volumetric_fog_enabled if t > 0.35 else a.volumetric_fog_enabled
	blended.volumetric_fog_density = lerpf(a.volumetric_fog_density, b.volumetric_fog_density, t)
	blended.volumetric_fog_albedo = a.volumetric_fog_albedo.lerp(b.volumetric_fog_albedo, t)
	blended.glow_intensity = lerpf(a.glow_intensity, b.glow_intensity, t)
	blended.glow_bloom = lerpf(a.glow_bloom, b.glow_bloom, t)
	blended.glow_threshold = lerpf(a.glow_threshold, b.glow_threshold, t)
	blended.tonemap_exposure = lerpf(a.tonemap_exposure, b.tonemap_exposure, t)
	blended.ssao_intensity = lerpf(a.ssao_intensity, b.ssao_intensity, t)
	blended.practical_lights_scale = lerpf(a.practical_lights_scale, b.practical_lights_scale, t)
	blended.water_shallow_color = a.water_shallow_color.lerp(b.water_shallow_color, t)
	blended.water_deep_color = a.water_deep_color.lerp(b.water_deep_color, t)
	blended.water_caustics_strength = lerpf(a.water_caustics_strength, b.water_caustics_strength, t)
	_active_preset = blended
	_apply_state(blended)

func _apply_state(p: LightingPreset) -> void:
	if sun_light:
		sun_light.rotation_degrees = p.sun_rotation_deg
		sun_light.light_color = p.sun_color
		sun_light.light_energy = p.sun_energy

	if world_env and world_env.environment:
		var env: Environment = world_env.environment
		if _sky_mat == null and env.sky:
			_sky_mat = env.sky.sky_material as ShaderMaterial
		env.tonemap_mode = Environment.TONE_MAPPER_AGX
		env.tonemap_exposure = p.tonemap_exposure
		env.ambient_light_color = p.ambient_color
		env.ambient_light_energy = p.ambient_energy
		env.fog_enabled = p.fog_enabled
		env.fog_light_color = p.fog_color
		env.fog_density = p.fog_density
		env.fog_sky_affect = 0.08
		env.volumetric_fog_enabled = p.volumetric_fog_enabled
		env.volumetric_fog_density = p.volumetric_fog_density
		env.volumetric_fog_albedo = p.volumetric_fog_albedo
		env.volumetric_fog_sky_affect = 0.12
		env.glow_enabled = true
		env.glow_intensity = p.glow_intensity
		env.glow_bloom = p.glow_bloom
		env.glow_hdr_threshold = p.glow_threshold
		env.ssao_enabled = true
		env.ssao_intensity = p.ssao_intensity

	if _sky_mat:
		_sky_mat.set_shader_parameter("top_color", p.sky_top_color)
		_sky_mat.set_shader_parameter("horizon_color", p.sky_horizon_color)
		_sky_mat.set_shader_parameter("cloud_color", p.cloud_color)
		_sky_mat.set_shader_parameter("cloud_coverage", p.cloud_coverage)
		_sky_mat.set_shader_parameter("star_intensity", p.star_intensity)

	if water_material:
		water_material.set_shader_parameter("shallow_color", p.water_shallow_color)
		water_material.set_shader_parameter("deep_color", p.water_deep_color)
		water_material.set_shader_parameter("caustics_strength", p.water_caustics_strength)

	if practical_lights_root:
		for node in practical_lights_root.find_children("*", "Light3D", true, false):
			var light := node as Light3D
			if not light.has_meta("base_energy"):
				light.set_meta("base_energy", light.light_energy)
			var base_e: float = float(light.get_meta("base_energy"))
			light.light_energy = base_e * p.practical_lights_scale
			light.visible = light.light_energy > 0.02
