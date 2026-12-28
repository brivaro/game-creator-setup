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
uniform float absorption_depth : hint_range(0.5, 16.0) = 5.2;
uniform float foam_distance : hint_range(0.05, 2.5) = 0.72;
uniform float caustics_strength : hint_range(0.0, 1.5) = 0.72;
uniform float caustics_scale : hint_range(0.1, 4.0) = 0.85;
uniform float wave_speed : hint_range(0.05, 2.0) = 0.35;
uniform float wave_height : hint_range(0.0, 0.35) = 0.06;
uniform float refraction_strength : hint_range(0.0, 0.08) = 0.02;

varying vec3 v_world_pos;

float hash21(vec2 p) {
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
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
	vec2 p1 = p * caustics_scale + vec2(t * 0.28, t * 0.19);
	vec2 p2 = p * caustics_scale * 1.47 + vec2(-t * 0.22, t * 0.31);
	float n1 = abs(value_noise(p1) * 2.0 - 1.0);
	float n2 = abs(value_noise(p2) * 2.0 - 1.0);
	float ridge = 1.0 - clamp(n1 + n2, 0.0, 1.0);
	return pow(ridge, 3.0);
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

	// Dual scrolling wave height gradient -> fake procedural normal (zero texture fetch needed)
	float e = 0.25;
	float h0 = value_noise(wp * 0.42 + vec2(t, t * 0.6)) * 0.6 + value_noise(wp * 0.95 + vec2(-t * 0.7, t * 0.9)) * 0.4;
	float hx = value_noise((wp + vec2(e, 0.0)) * 0.42 + vec2(t, t * 0.6)) * 0.6 + value_noise((wp + vec2(e, 0.0)) * 0.95 + vec2(-t * 0.7, t * 0.9)) * 0.4;
	float hz = value_noise((wp + vec2(0.0, e)) * 0.42 + vec2(t, t * 0.6)) * 0.6 + value_noise((wp + vec2(0.0, e)) * 0.95 + vec2(-t * 0.7, t * 0.9)) * 0.4;
	vec3 n_detail = normalize(vec3((h0 - hx) * 1.8, 1.0, (h0 - hz) * 1.8));
	NORMAL = normalize(mix(NORMAL, (VIEW_MATRIX * vec4(n_detail, 0.0)).xyz, 0.55));

	// Reconstruct linear scene depth under water
	float raw_depth = texture(depth_tex, SCREEN_UV).r;
	vec4 upos = INV_PROJECTION_MATRIX * vec4(SCREEN_UV * 2.0 - 1.0, raw_depth, 1.0);
	float scene_depth = -upos.z / max(upos.w, 0.0001);
	float water_depth = max(scene_depth + VERTEX.z, 0.0);

	float depth_t = clamp(water_depth / absorption_depth, 0.0, 1.0);
	vec2 ref_uv = clamp(SCREEN_UV + n_detail.xz * refraction_strength * (1.0 - depth_t * 0.5), vec2(0.001), vec2(0.999));
	vec3 underwater = texture(screen_tex, ref_uv).rgb;

	vec3 water_tint = mix(shallow_color.rgb, deep_color.rgb, pow(depth_t, 0.78));
	float caust = caustic_pattern(wp, t) * (1.0 - depth_t) * caustics_strength;
	vec3 base_col = mix(underwater * shallow_color.rgb * 1.15, water_tint, clamp(depth_t * 0.92 + 0.16, 0.0, 0.96));
	base_col += shallow_color.rgb * caust * 1.15;

	// Animated shoreline intersection foam
	float foam_noise = value_noise(wp * 2.1 + vec2(t * 0.8, -t * 0.4));
	float foam_band = 1.0 - smoothstep(0.0, foam_distance, water_depth - foam_noise * 0.35);
	float fresnel = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 4.0);

	ALBEDO = mix(base_col, foam_color.rgb, clamp(foam_band * 0.82, 0.0, 1.0));
	ROUGHNESS = mix(0.08, 0.38, foam_band);
	METALLIC = 0.05;
	SPECULAR = 0.65;
	EMISSION = shallow_color.rgb * caust * 0.25 + vec3(fresnel * 0.06);
	ALPHA = clamp(mix(0.76, 0.98, depth_t) + foam_band * 0.3, 0.0, 1.0);
}
