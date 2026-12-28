shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_back, specular_schlick_ggx;

// Stylized coastal water with dual scrolling procedural normals,
// depth absorption, animated caustics, shore intersection foam, and Fresnel reflection.
// Godot 4.8 compliant (uses hint_depth_texture / hint_screen_texture).

uniform sampler2D depth_tex : hint_depth_texture, filter_linear_mipmap;
uniform sampler2D screen_tex : hint_screen_texture, filter_linear_mipmap;

uniform vec4 shallow_color : source_color = vec4(0.14, 0.74, 0.76, 1.0);
uniform vec4 deep_color : source_color = vec4(0.04, 0.24, 0.52, 1.0);
uniform vec4 foam_color : source_color = vec4(0.95, 0.98, 1.0, 1.0);
uniform float absorption_depth : hint_range(0.5, 16.0) = 3.8;
uniform float foam_distance : hint_range(0.05, 2.5) = 0.72;
uniform float caustics_strength : hint_range(0.0, 1.5) = 0.78;
uniform float caustics_scale : hint_range(0.1, 4.0) = 0.75;
uniform float wave_speed : hint_range(0.05, 2.0) = 0.35;
uniform float wave_height : hint_range(0.0, 0.35) = 0.06;
uniform float refraction_strength : hint_range(0.0, 0.08) = 0.02;

varying vec3 v_world_pos;

float hash21(vec2 p) {
	vec3 p3 = fract(vec3(p.xyx) * 0.1031);
	p3 += dot(p3, p3.yzx + 33.33);
	return fract((p3.x + p3.y) * p3.z);
}

float value_noise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	vec2 u = f * f * (3.0 - 2.0 * f);
	float a = hash21(i);
	float b = hash21(i + vec2(1.0, 0.0));
	float c = hash21(i + vec2(0.0, 1.0));
	float d = hash21(i + vec2(1.0, 1.0));
	return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float caustic_pattern(vec2 p, float t) {
	mat2 rot = mat2(vec2(0.80, -0.60), vec2(0.60, 0.80));
	vec2 p1 = rot * (p * caustics_scale) + vec2(t * 0.28, t * 0.19);
	vec2 p2 = p * caustics_scale * 1.47 + vec2(-t * 0.22, t * 0.31);
	float n1 = abs(value_noise(p1) * 2.0 - 1.0);
	float n2 = abs(value_noise(p2) * 2.0 - 1.0);
	float ridge = clamp(1.0 - (n1 + n2), 0.0001, 1.0);
	return pow(ridge, 3.0);
}

float wave_height_field(vec2 wp, float t) {
	mat2 rot1 = mat2(vec2(0.84, -0.54), vec2(0.54, 0.84));
	mat2 rot2 = mat2(vec2(0.45, 0.89), vec2(-0.89, 0.45));
	vec2 a = rot1 * wp * 0.34 + vec2(t * 1.1, t * 0.55);
	vec2 b = rot2 * wp * 0.68 + vec2(-t * 0.85, t * 0.92);
	float swell = sin(a.x * 1.35 + sin(a.y * 0.9)) * 0.42 + cos(b.x * 1.15 - b.y * 0.7) * 0.28;
	float ripple = value_noise(rot1 * wp * 0.55 + vec2(t, t * 0.45)) * 0.30;
	return swell + ripple;
}

void vertex() {
	vec3 wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	float wave = sin(wp.x * 0.45 + TIME * wave_speed * 2.1) * cos(wp.z * 0.38 + TIME * wave_speed * 1.6);
	VERTEX.y += wave * wave_height;
	v_world_pos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	float t = TIME * wave_speed;
	vec2 wp = v_world_pos.xz;

	// Dual rotated wave field gradient -> smooth procedural normal (no blocky grid tiles)
	float e = 0.28;
	float h0 = wave_height_field(wp, t);
	float hx = wave_height_field(wp + vec2(e, 0.0), t);
	float hz = wave_height_field(wp + vec2(0.0, e), t);
	vec3 n_detail = normalize(vec3((h0 - hx) * 1.15, 1.0, (h0 - hz) * 1.15));
	NORMAL = normalize(mix(NORMAL, (VIEW_MATRIX * vec4(n_detail, 0.0)).xyz, 0.52));

	// Reconstruct linear scene depth under water
	float raw_depth = texture(depth_tex, SCREEN_UV).r;
	vec4 upos = INV_PROJECTION_MATRIX * vec4(SCREEN_UV * 2.0 - 1.0, raw_depth, 1.0);
	float scene_depth = -upos.z / max(abs(upos.w), 0.0001);
	float water_depth = max(scene_depth + VERTEX.z, 0.0);

	float depth_t = clamp(water_depth / max(absorption_depth, 0.1), 0.0001, 1.0);
	vec2 ref_uv = clamp(SCREEN_UV + n_detail.xz * refraction_strength * (1.0 - depth_t * 0.5), vec2(0.001), vec2(0.999));
	vec3 underwater = texture(screen_tex, ref_uv).rgb;

	vec3 water_tint = mix(shallow_color.rgb, deep_color.rgb, pow(depth_t, 0.78));
	float caust = caustic_pattern(wp, t) * (1.0 - depth_t * 0.85) * caustics_strength;
	vec3 base_col = mix(underwater * shallow_color.rgb * 1.12, water_tint, clamp(depth_t * 0.88 + 0.18, 0.0, 0.96));
	base_col += shallow_color.rgb * caust * 1.05;

	// Animated shoreline intersection foam
	float foam_noise = value_noise(wp * 1.8 + vec2(t * 0.8, -t * 0.4));
	float foam_band = 1.0 - smoothstep(0.0, foam_distance, water_depth - foam_noise * 0.35);
	float fresnel = pow(clamp(1.0 - max(dot(NORMAL, VIEW), 0.0), 0.0001, 1.0), 4.0);

	ALBEDO = mix(base_col, foam_color.rgb, clamp(foam_band * 0.78, 0.0, 1.0));
	ROUGHNESS = mix(0.08, 0.38, foam_band);
	METALLIC = 0.05;
	SPECULAR = 0.65;
	EMISSION = shallow_color.rgb * caust * 0.20 + vec3(fresnel * 0.05);
	ALPHA = clamp(mix(0.76, 0.98, depth_t) + foam_band * 0.3, 0.0, 1.0);
}
