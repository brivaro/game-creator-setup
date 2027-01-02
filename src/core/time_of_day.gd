class_name TimeOfDay
extends Node
## La hora avanza con los metros andados: nunca hay un salto de luz entre capítulos.
## Al quedarse quieto la luz se detiene, así las sombras no tiemblan.

const PRESET_DIR: String = "res://config/lighting_presets/%s.tres"
const MATERIAL_DIR: String = "res://assets/materials/%s.tres"
const NIGHT_MATERIALS: Array[String] = ["shoji", "shoji_dim"]

@export var sun: DirectionalLight3D
@export var moon: DirectionalLight3D
@export var world_env: WorldEnvironment

var lamps: float = 0.0
## Lluvia de este punto (0..1). La fija Weather antes de cada cálculo.
var rain: float = 0.0

var _keys: Array[Dictionary] = []
var _presets: Dictionary = {}
var _now := LightingPreset.new()
var _sky: ShaderMaterial
var _water: Array[ShaderMaterial] = []
var _terrain: ShaderMaterial
var _mist: ShaderMaterial
var _night_mats: Array[StandardMaterial3D] = []
var _metres: float = 0.0
var _lamp_nodes: Array[Light3D] = []
var _override := false
var _tween: Tween

func setup(data: WorldData) -> void:
	for key in data.tod_keys:
		_keys.append({"s": float(key["s"]), "preset": _preset(str(key["preset"]))})
	_sky = world_env.environment.sky.sky_material as ShaderMaterial
	for mat_name: String in ["water", "water_still"]:
		_water.append(load(MATERIAL_DIR % mat_name) as ShaderMaterial)
	_terrain = load(MATERIAL_DIR % "terrain") as ShaderMaterial
	_mist = load(MATERIAL_DIR % "mist") as ShaderMaterial
	for mat_name in NIGHT_MATERIALS:
		_night_mats.append(load(MATERIAL_DIR % mat_name) as StandardMaterial3D)
	for node in get_tree().get_nodes_in_group("practical_lights"):
		var light := node as Light3D
		light.set_meta("base_energy", light.light_energy)
		_lamp_nodes.append(light)
	EventBus.settings_changed.connect(_apply)
	EventBus.debug_time_requested.connect(func(id: String) -> void: blend_to(id, 0.6))

func set_progress(metres: float) -> void:
	_metres = metres
	if _override or _keys.is_empty():
		return
	var a: Dictionary = _keys[0]
	var b: Dictionary = _keys[0]
	for key in _keys:
		b = key
		if float(key["s"]) >= metres:
			break
		a = key
	var span: float = float(b["s"]) - float(a["s"])
	var t: float = clampf((metres - float(a["s"])) / span, 0.0, 1.0) if span > 0.01 else 1.0
	_now.blend_from(a["preset"] as LightingPreset, b["preset"] as LightingPreset, smoothstep(0.0, 1.0, t))
	_now.apply_rain(rain)
	_apply()

## Transición por tiempo (amanecer del final, depuración). Suspende el avance por metros.
func blend_to(preset_id: String, seconds: float) -> void:
	_override = true
	if _tween and _tween.is_valid():
		_tween.kill()
	var from := _now.duplicate() as LightingPreset
	var target := _preset(preset_id)
	_tween = create_tween()
	_tween.tween_method(func(t: float) -> void:
		_now.blend_from(from, target, t)
		_apply()
	, 0.0, 1.0, maxf(seconds, 0.05)).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)

## Suelta la hora fijada con blend_to: la luz vuelve a seguir los metros andados.
func release() -> void:
	if _tween and _tween.is_valid():
		_tween.kill()
	_override = false
	set_progress(_metres)

func _preset(id: String) -> LightingPreset:
	if not _presets.has(id):
		_presets[id] = load(PRESET_DIR % id)
	return _presets[id] as LightingPreset

func _apply() -> void:
	var sun_dir := LightingPreset.direction(_now.sun_azimuth_deg, _now.sun_elevation_deg)
	# Bajo el horizonte el sol ya no alumbra; por encima se mantiene un mínimo de 2 grados para no estirar las sombras.
	var light_dir := LightingPreset.direction(_now.sun_azimuth_deg, maxf(_now.sun_elevation_deg, 2.0))
	sun.look_at_from_position(light_dir * 100.0, Vector3.ZERO, Vector3.UP)
	sun.light_color = _now.sun_color
	sun.light_energy = _now.sun_energy
	sun.visible = _now.sun_energy > 0.01
	var moon_dir := LightingPreset.direction(_now.moon_azimuth_deg, _now.moon_elevation_deg)
	moon.look_at_from_position(moon_dir * 100.0, Vector3.ZERO, Vector3.UP)
	moon.light_color = _now.moon_color
	moon.light_energy = _now.moon_energy
	moon.visible = _now.moon_energy > 0.01
	# Solo una luz direccional proyecta sombra a la vez.
	sun.shadow_enabled = _now.sun_energy >= _now.moon_energy
	moon.shadow_enabled = not sun.shadow_enabled

	var env := world_env.environment
	env.ambient_light_color = _now.ambient_color
	env.ambient_light_energy = _now.ambient_energy
	env.fog_light_color = _now.fog_color
	env.fog_density = _now.fog_density
	env.tonemap_exposure = _now.exposure * GameState.brightness
	env.adjustment_saturation = _now.saturation
	env.adjustment_contrast = _now.contrast
	env.glow_intensity = _now.glow_intensity

	_sky.set_shader_parameter("zenith", _now.sky_zenith)
	_sky.set_shader_parameter("middle", _now.sky_middle)
	_sky.set_shader_parameter("horizon", _now.sky_horizon)
	_sky.set_shader_parameter("ground", _now.sky_ground)
	_sky.set_shader_parameter("cloud_light", _now.cloud_light)
	_sky.set_shader_parameter("cloud_shade", _now.cloud_shade)
	_sky.set_shader_parameter("sun_color", _now.sun_color)
	_sky.set_shader_parameter("sun_dir", sun_dir)
	_sky.set_shader_parameter("moon_dir", moon_dir)
	_sky.set_shader_parameter("moon_tint", _now.moon_disc_color)
	_sky.set_shader_parameter("moon_size", _now.moon_size)
	_mist.set_shader_parameter("amount", _now.mist)
	_sky.set_shader_parameter("sun_disc", _now.sun_disc)
	_sky.set_shader_parameter("stars", _now.stars)
	_sky.set_shader_parameter("cirrus", _now.cirrus)
	_sky.set_shader_parameter("overcast", 0.0 if _override else rain)
	for mat in _water:
		mat.set_shader_parameter("shallow_color", _now.water_shallow)
		mat.set_shader_parameter("mid_color", _now.water_mid)
		mat.set_shader_parameter("deep_color", _now.water_deep)
	_terrain.set_shader_parameter("caustic_energy", _now.caustics)

	if not is_equal_approx(lamps, _now.lamps):
		lamps = _now.lamps
		for mat in _night_mats:
			mat.emission_energy_multiplier = float(mat.get_meta("night_energy", 1.0)) * lamps
		for light in _lamp_nodes:
			light.light_energy = float(light.get_meta("base_energy")) * lamps
			light.visible = lamps > 0.02
