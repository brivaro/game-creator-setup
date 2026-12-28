class_name LightingPreset
extends Resource
## Data-driven lighting, atmosphere, sky, and 60-30-10 color preset for a time of day.

@export var preset_id: String = "midday"
@export var sun_rotation_deg: Vector3 = Vector3(-52.0, -35.0, 0.0)
@export var sun_color: Color = Color(1.0, 0.96, 0.88, 1.0)
@export var sun_energy: float = 1.85

@export_group("Sky Dome")
@export var sky_top_color: Color = Color(0.11, 0.38, 0.78, 1.0)
@export var sky_horizon_color: Color = Color(0.62, 0.82, 0.96, 1.0)
@export var cloud_color: Color = Color(1.0, 0.99, 0.96, 1.0)
@export var cloud_coverage: float = 0.48
@export var star_intensity: float = 0.0

@export_group("Environment & Fog")
@export var ambient_color: Color = Color(0.42, 0.58, 0.78, 1.0)
@export var ambient_energy: float = 0.55
@export var fog_enabled: bool = true
@export var fog_color: Color = Color(0.66, 0.82, 0.94, 1.0)
@export var fog_density: float = 0.0045
@export var volumetric_fog_enabled: bool = false
@export var volumetric_fog_density: float = 0.006
@export var volumetric_fog_albedo: Color = Color(0.75, 0.84, 0.92, 1.0)
@export var glow_intensity: float = 0.35
@export var glow_bloom: float = 0.12
@export var glow_threshold: float = 1.15
@export var tonemap_exposure: float = 1.0
@export var ssao_intensity: float = 1.1
@export var practical_lights_scale: float = 0.0

@export_group("Water Palette")
@export var water_shallow_color: Color = Color(0.16, 0.72, 0.74, 1.0)
@export var water_deep_color: Color = Color(0.05, 0.24, 0.48, 1.0)
@export var water_caustics_strength: float = 0.65
