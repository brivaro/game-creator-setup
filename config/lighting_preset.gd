class_name LightingPreset
extends Resource
## Una hora del día. Los .tres los genera tools/world/tod.mjs: cambia allí los valores y regenera.

@export var preset_id: String = "noon"
@export var sun_azimuth_deg: float = 200.0
@export var sun_elevation_deg: float = 63.0
@export var sun_color: Color = Color.WHITE
@export var sun_energy: float = 1.7
@export var moon_energy: float = 0.0
@export var ambient_color: Color = Color.WHITE
@export var ambient_energy: float = 0.6
@export var fog_color: Color = Color.WHITE
@export var fog_density: float = 0.0005
@export var exposure: float = 1.4
@export var saturation: float = 1.1
@export var contrast: float = 1.05
@export var glow_intensity: float = 0.4
@export var sky_zenith: Color = Color.BLUE
@export var sky_middle: Color = Color.BLUE
@export var sky_horizon: Color = Color.WHITE
@export var sky_ground: Color = Color.GRAY
@export var cloud_light: Color = Color.WHITE
@export var cloud_shade: Color = Color.GRAY
@export var stars: float = 0.0
@export var sun_disc: float = 1.0
@export var cirrus: float = 0.3
@export var water_shallow: Color = Color.CYAN
@export var water_mid: Color = Color.CYAN
@export var water_deep: Color = Color.BLUE
@export var caustics: float = 1.0
@export var lamps: float = 0.0
## Luna de esta hora: dónde está, de qué color alumbra, cómo se ve en el cielo y su tamaño.
@export var moon_azimuth_deg: float = 128.0
@export var moon_elevation_deg: float = 40.0
@export var moon_color: Color = Color(0.62, 0.76, 1.0)
@export var moon_disc_color: Color = Color(0.95, 0.97, 1.0)
@export var moon_size: float = 1.0
## Niebla a ras de los arrozales (0..1).
@export var mist: float = 0.0

const FLOATS: Array[StringName] = [&"sun_elevation_deg", &"sun_energy", &"moon_energy", &"ambient_energy", &"fog_density", &"exposure", &"saturation", &"contrast", &"glow_intensity", &"stars", &"sun_disc", &"cirrus", &"caustics", &"lamps", &"moon_elevation_deg", &"moon_size", &"mist"]
const COLORS: Array[StringName] = [&"moon_color", &"moon_disc_color", &"sun_color", &"ambient_color", &"fog_color", &"sky_zenith", &"sky_middle", &"sky_horizon", &"sky_ground", &"cloud_light", &"cloud_shade", &"water_shallow", &"water_mid", &"water_deep"]

## Escribe en este recurso la mezcla de a y b.
func blend_from(a: LightingPreset, b: LightingPreset, t: float) -> void:
	for key in FLOATS:
		set(key, lerpf(float(a.get(key)), float(b.get(key)), t))
	for key in COLORS:
		var from: Color = a.get(key)
		set(key, from.lerp(b.get(key) as Color, t))
	sun_azimuth_deg = rad_to_deg(lerp_angle(deg_to_rad(a.sun_azimuth_deg), deg_to_rad(b.sun_azimuth_deg), t))
	moon_azimuth_deg = rad_to_deg(lerp_angle(deg_to_rad(a.moon_azimuth_deg), deg_to_rad(b.moon_azimuth_deg), t))

## Lluvia sobre la hora actual (r de 0 a 1). Misma cuenta que rainy() en tools/world/tod.mjs.
func apply_rain(r: float) -> void:
	if r < 0.001:
		return
	var far := sky_horizon
	sun_energy = lerpf(sun_energy, sun_energy * 0.10, r)
	moon_energy = lerpf(moon_energy, moon_energy * 0.45, r)
	ambient_color = ambient_color.lerp(Color(0.70, 0.76, 0.84), r)
	ambient_energy = lerpf(ambient_energy, ambient_energy * 1.25, r)
	fog_color = fog_color.lerp(_grey(fog_color, 0.80), r)
	fog_density += 0.0042 * r
	sky_zenith = sky_zenith.lerp(_grey(far, 0.62), r)
	sky_middle = sky_middle.lerp(_grey(far, 0.70), r)
	sky_horizon = far.lerp(_grey(far, 0.80), r)
	cloud_light = cloud_light.lerp(_grey(far, 0.86), r)
	cloud_shade = cloud_shade.lerp(_grey(far, 0.56), r)
	sun_disc *= 1.0 - r
	stars *= 1.0 - r
	cirrus *= 1.0 - r
	saturation = lerpf(saturation, saturation * 0.80, r)
	caustics *= 1.0 - 0.8 * r
	water_shallow = water_shallow.lerp(_grey(water_shallow, 0.8), 0.6 * r)
	water_mid = water_mid.lerp(_grey(water_mid, 0.9), 0.6 * r)

func _grey(c: Color, k: float) -> Color:
	var l := (0.30 * c.r + 0.59 * c.g + 0.11 * c.b) * k
	return Color(l * 0.96, l, l * 1.05)

static func direction(azimuth_deg: float, elevation_deg: float) -> Vector3:
	var az := deg_to_rad(azimuth_deg)
	var el := deg_to_rad(elevation_deg)
	return Vector3(sin(az) * cos(el), sin(el), -cos(az) * cos(el))
