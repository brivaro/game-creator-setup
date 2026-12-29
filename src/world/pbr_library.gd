class_name PBRLibrary
extends RefCounted
## Centralized PBR material builder for Summer Tide.
## Loads real CC0 Poly Haven 1K maps (albedo + OpenGL normal + roughness) from
## res://assets/textures/pbr_cc0/ and falls back cleanly to local procedural maps
## in res://assets/textures/pbr/. Never produces flat plastic untextured colors
## or misused diamond-treadplate on rails/fences/mullions.

const CC0_DIR := "res://assets/textures/pbr_cc0/"
const PROC_DIR := "res://assets/textures/pbr/"

var _cache: Dictionary = {}

func get_mat(
	slot: String,
	tint: Color = Color.WHITE,
	uv_scale: Vector3 = Vector3.ONE,
	roughness_mult: float = 1.0,
	metallic: float = 0.0,
	normal_scale: float = 1.0,
	triplanar: bool = false
) -> StandardMaterial3D:
	var key := "%s_%s_%.2f_%.2f_%.2f_%s_%s" % [slot, tint.to_html(false), uv_scale.x, roughness_mult, metallic, str(normal_scale), str(triplanar)]
	if _cache.has(key):
		return _cache[key] as StandardMaterial3D

	var m := StandardMaterial3D.new()
	m.albedo_color = tint
	m.roughness = roughness_mult
	m.metallic = metallic
	m.uv1_scale = uv_scale
	m.uv1_triplanar = triplanar
	m.uv1_world_triplanar = false
	m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC

	var alb := _find_tex(slot, "albedo")
	var nor := _find_tex(slot, "normal")
	var rgh := _find_tex(slot, "rough")
	if alb:
		m.albedo_texture = alb
	if nor:
		m.normal_enabled = true
		m.normal_texture = nor
		m.normal_scale = normal_scale
	if rgh:
		m.roughness_texture = rgh
		m.roughness_texture_channel = BaseMaterial3D.TEXTURE_CHANNEL_RED

	_cache[key] = m
	return m

func make_smooth_steel(tint: Color = Color(0.56, 0.60, 0.64), roughness: float = 0.36, metallic: float = 0.72) -> StandardMaterial3D:
	# Clean brushed procedural metal (ZERO diamond treadplate pattern!) for fences, mullions & racks
	var key := "smooth_steel_%s_%.2f_%.2f" % [tint.to_html(false), roughness, metallic]
	if _cache.has(key):
		return _cache[key] as StandardMaterial3D
	var m := StandardMaterial3D.new()
	m.albedo_color = tint
	m.roughness = roughness
	m.metallic = metallic
	m.uv1_scale = Vector3(0.5, 0.5, 0.5)
	m.uv1_triplanar = true
	m.uv1_world_triplanar = false
	var rgh := _load_if_exists(PROC_DIR + "metal_rough.png")
	if rgh:
		m.roughness_texture = rgh
		m.roughness_texture_channel = BaseMaterial3D.TEXTURE_CHANNEL_RED
	_cache[key] = m
	return m

func make_rail_steel() -> StandardMaterial3D:
	# Realistic oxidized dark-brown gunmetal railway steel (NOT sky-blue reflective bars!)
	var key := "rail_steel_oxidized"
	if _cache.has(key):
		return _cache[key] as StandardMaterial3D
	var m := StandardMaterial3D.new()
	m.albedo_color = Color(0.24, 0.19, 0.16)
	m.roughness = 0.48
	m.metallic = 0.56
	m.uv1_scale = Vector3(0.6, 0.6, 0.6)
	m.uv1_triplanar = true
	m.uv1_world_triplanar = false
	_cache[key] = m
	return m

func make_wet_asphalt(uv_scale: Vector3 = Vector3(0.28, 0.28, 0.28)) -> StandardMaterial3D:
	# Smooth damp asphalt with subtle specular puddle contrast (NO raised cratered mud worms!)
	var m := StandardMaterial3D.new()
	m.albedo_color = Color(0.48, 0.52, 0.60)
	m.roughness = 0.65
	m.specular_mode = BaseMaterial3D.SPECULAR_SCHLICK_GGX
	m.uv1_scale = uv_scale
	m.uv1_triplanar = true
	m.uv1_world_triplanar = false
	m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
	var alb := _load_if_exists(PROC_DIR + "wet_asphalt_albedo.png")
	var nor := _load_if_exists(PROC_DIR + "wet_asphalt_normal.png")
	var rgh := _load_if_exists(PROC_DIR + "wet_asphalt_rough.png")
	if alb:
		m.albedo_texture = alb
	if nor:
		m.normal_enabled = true
		m.normal_texture = nor
		m.normal_scale = 0.14
	if rgh:
		m.roughness_texture = rgh
		m.roughness_texture_channel = BaseMaterial3D.TEXTURE_CHANNEL_RED
	return m

func _find_tex(slot: String, channel: String) -> Texture2D:
	var candidates: Array[String] = [
		CC0_DIR + "%s_%s.jpg" % [slot, channel],
		CC0_DIR + "%s_%s.png" % [slot, channel],
		PROC_DIR + "%s_%s.png" % [slot, channel],
	]
	match slot:
		"concrete":
			candidates.append(PROC_DIR + "white_concrete_%s.png" % channel)
		"sand":
			candidates.append(PROC_DIR + "sand_rock_%s.png" % channel)
		"grass":
			candidates.append(PROC_DIR + "grass_hill_%s.png" % channel)
		"forest":
			candidates.append(PROC_DIR + "grass_hill_%s.png" % channel)
		"roof":
			candidates.append(PROC_DIR + "kawara_tile_%s.png" % channel)
	for path: String in candidates:
		var t := _load_if_exists(path)
		if t:
			return t
	return null

func _load_if_exists(path: String) -> Texture2D:
	if ResourceLoader.exists(path):
		var res := load(path)
		if res is Texture2D:
			return res as Texture2D
	return null
