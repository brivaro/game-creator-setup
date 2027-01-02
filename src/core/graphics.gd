class_name Graphics
extends RefCounted
## Calidad gráfica. Reparte un nivel de Tuning.QUALITY entre la vista, las sombras, el entorno y el detalle del mundo.
## «A medida» (custom) parte de un nivel y cambia grupos sueltos. Se aplica al arrancar y cada vez que cambian los ajustes.

const CUSTOM: String = "custom"
## Claves que cada grupo toma de un nivel.
const GROUPS: Dictionary = {
	"shadows": ["shadow_m", "splits", "shadow_px", "lamp_shadow_px", "soft", "blend"],
	"vegetation": ["density", "growth"],
	"distance": ["detail", "relief"],
}
## Opciones de cada ajuste: un nivel para los grupos y un índice para los demás.
const OPTIONS: Dictionary = {
	"shadows": ["low", "medium", "high", "ultra"],
	"vegetation": ["low", "medium", "high"],
	"distance": ["low", "medium", "high", "ultra"],
	"aa": [0, 1, 2, 3],
	"reflections": [0, 1, 2],
	"fog": [0, 1, 2],
}
## Suavizado: MSAA y SMAA de cada opción.
const AA: Array = [[0, false], [0, true], [1, true], [2, true]]
const WINDOW_MODES: Array[String] = ["windowed", "borderless", "exclusive"]

static func level() -> Dictionary:
	var id := str(GameState.graphics.get("quality", Tuning.QUALITY_DEFAULT))
	if id != CUSTOM:
		return Tuning.QUALITY.get(id, Tuning.QUALITY[Tuning.QUALITY_DEFAULT]) as Dictionary
	var base := str(GameState.graphics.get("base", Tuning.QUALITY_DEFAULT))
	var mixed: Dictionary = (Tuning.QUALITY.get(base, Tuning.QUALITY[Tuning.QUALITY_DEFAULT]) as Dictionary).duplicate()
	var custom := GameState.graphics.get("custom", {}) as Dictionary
	for group: String in GROUPS:
		var from := Tuning.QUALITY.get(str(custom.get(group, "")), {}) as Dictionary
		for key: String in GROUPS[group]:
			if from.has(key):
				mixed[key] = from[key]
	if custom.has("aa"):
		var pair := AA[clampi(int(custom["aa"]), 0, AA.size() - 1)] as Array
		mixed["msaa"] = pair[0]
		mixed["smaa"] = pair[1]
	for key: String in ["reflections", "fog"]:
		if custom.has(key):
			mixed[key] = clampi(int(custom[key]), 0, 2)
	return mixed

## Opción activa de un ajuste (índice en OPTIONS), venga del nivel o de lo cambiado a mano.
static func choice(group: String) -> int:
	var now := level()
	var options := OPTIONS[group] as Array
	if group == "reflections" or group == "fog":
		return int(now[group])
	if group == "aa":
		for i in AA.size():
			if int(AA[i][0]) == int(now["msaa"]) and bool(AA[i][1]) == bool(now["smaa"]):
				return i
		return 0
	for i in options.size():
		var preset := Tuning.QUALITY[options[i]] as Dictionary
		var same := true
		for key: String in GROUPS[group]:
			same = same and str(preset[key]) == str(now[key])
		if same:
			return i
	return options.size() - 1

static func set_quality(id: String) -> void:
	if id == CUSTOM:
		_make_custom()
		return
	GameState.graphics["quality"] = id
	GameState.graphics["base"] = id
	GameState.graphics["custom"] = {}
	GameState.graphics["scale"] = 0.0

static func set_choice(group: String, index: int) -> void:
	_make_custom()
	var options := OPTIONS[group] as Array
	(GameState.graphics["custom"] as Dictionary)[group] = options[clampi(index, 0, options.size() - 1)]

static func set_scale(scale: float) -> void:
	_make_custom()
	GameState.graphics["scale"] = scale

static func _make_custom() -> void:
	if str(GameState.graphics.get("quality")) == CUSTOM:
		return
	GameState.graphics["base"] = GameState.graphics.get("quality", Tuning.QUALITY_DEFAULT)
	GameState.graphics["custom"] = {}
	GameState.graphics["quality"] = CUSTOM

static func set_window_mode(id: String) -> void:
	if DisplayServer.get_name() == "headless":
		return
	var mode := DisplayServer.WINDOW_MODE_WINDOWED
	if id == "borderless":
		mode = DisplayServer.WINDOW_MODE_FULLSCREEN
	elif id == "exclusive":
		mode = DisplayServer.WINDOW_MODE_EXCLUSIVE_FULLSCREEN
	if DisplayServer.window_get_mode() != mode:
		DisplayServer.window_set_mode(mode)

static func apply(root: Viewport, sun: DirectionalLight3D, moon: DirectionalLight3D, env: Environment) -> void:
	var q := level()
	var scale := float(GameState.graphics.get("scale", 0.0))
	root.scaling_3d_scale = scale if scale > 0.0 else float(q["scale"])
	root.scaling_3d_mode = Viewport.SCALING_3D_MODE_FSR if root.scaling_3d_scale < 0.999 else Viewport.SCALING_3D_MODE_BILINEAR
	root.msaa_3d = int(q["msaa"]) as Viewport.MSAA
	root.screen_space_aa = Viewport.SCREEN_SPACE_AA_SMAA if bool(q["smaa"]) else Viewport.SCREEN_SPACE_AA_DISABLED
	root.use_occlusion_culling = bool(q["occlusion"])
	root.positional_shadow_atlas_size = int(q["lamp_shadow_px"])
	RenderingServer.directional_shadow_atlas_set_size(int(q["shadow_px"]), true)
	RenderingServer.directional_soft_shadow_filter_set_quality(int(q["soft"]) as RenderingServer.ShadowQuality)
	RenderingServer.positional_soft_shadow_filter_set_quality(int(q["soft"]) as RenderingServer.ShadowQuality)
	for light: DirectionalLight3D in [sun, moon]:
		light.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_4_SPLITS if int(q["splits"]) == 4 else DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
		light.directional_shadow_blend_splits = bool(q["blend"])
	sun.directional_shadow_max_distance = float(q["shadow_m"])
	moon.directional_shadow_max_distance = minf(float(q["shadow_m"]), 90.0)
	env.ssao_enabled = bool(q["ssao"])
	RenderingServer.environment_set_ssao_quality(int(q["ssao_quality"]) as RenderingServer.EnvironmentSSAOQuality, true, 0.5, 2, 40.0, 180.0)
	for id in Tuning.RELIEF_MATERIALS:
		(WorldMaterials.get_material(id) as StandardMaterial3D).heightmap_enabled = bool(q["relief"])
	env.glow_enabled = true
	env.ssr_enabled = int(q["reflections"]) >= 2
	var fog := int(q["fog"])
	env.fog_aerial_perspective = Tuning.FOG_AERIAL if fog >= 1 else 0.0
	env.fog_sun_scatter = Tuning.FOG_SUN_SCATTER if fog >= 1 else 0.0
	env.volumetric_fog_enabled = fog >= 2
	if fog >= 2:
		env.volumetric_fog_density = Tuning.VOLUMETRIC_DENSITY
		env.volumetric_fog_length = Tuning.VOLUMETRIC_LENGTH_M
		env.volumetric_fog_gi_inject = 0.0
		env.volumetric_fog_sky_affect = 0.0
	DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_ENABLED if bool(GameState.graphics.get("vsync", true)) else DisplayServer.VSYNC_DISABLED)
	Engine.max_fps = int(GameState.graphics.get("fps_cap", 0))

## Hasta dónde se dibujan las piezas pequeñas (el nombre de cada trozo de malla lleva su alcance, «geometry_s_3_m2_r48»)
## y el tamaño de los espejos.
static func apply_detail(world: Node) -> void:
	var detail := float(level()["detail"])
	for node in world.find_children("*_r*", "MeshInstance3D", true, false):
		var text := String(node.name)
		var metres := text.get_slice("_r", text.get_slice_count("_r") - 1)
		if not metres.is_valid_int():
			continue
		var item := node as MeshInstance3D
		item.visibility_range_end = float(metres.to_int()) * detail
		item.visibility_range_end_margin = 2.0
		# Lo que mide menos de un palmo no merece un pase de sombra.
		if text.begins_with("geometry_s_"):
			item.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var side := Tuning.MIRROR_PX[int(level()["reflections"])]
	for node in world.find_children("*", "SubViewport", true, false):
		if node.get_parent() is HauntedMirror:
			(node as SubViewport).size = Vector2i(side, side)
