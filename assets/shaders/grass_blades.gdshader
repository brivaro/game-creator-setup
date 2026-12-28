shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;

// Stylized instanced curved grass/rice blades with Voronoi-like clumping tint,
// scrolling 2D wind wave sway, and backlit subsurface translucency.

uniform vec4 base_color : source_color = vec4(0.16, 0.38, 0.12, 1.0);
uniform vec4 tip_color : source_color = vec4(0.48, 0.72, 0.24, 1.0);
uniform vec4 backlight_color : source_color = vec4(0.68, 0.85, 0.28, 1.0);
uniform float wind_speed : hint_range(0.1, 4.0) = 1.15;
uniform float wind_strength : hint_range(0.0, 0.8) = 0.28;
uniform float wind_scale : hint_range(0.05, 1.0) = 0.18;

varying float v_height;
varying float v_clump;

float hash21(vec2 p) {
	p = fract(p * vec2(234.34, 435.345));
	p += dot(p, p + 34.23);
	return fract(p.x * p.y);
}

void vertex() {
	v_height = clamp(VERTEX.y, 0.0, 1.0);
	vec3 origin = (MODEL_MATRIX * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
	v_clump = INSTANCE_CUSTOM.r;
	float phase = INSTANCE_CUSTOM.g * 6.283185;
	float gust = sin(origin.x * wind_scale + TIME * wind_speed + phase) * 0.65
		+ cos(origin.z * wind_scale * 1.3 + TIME * wind_speed * 0.8) * 0.35;
	float bend = v_height * v_height;
	VERTEX.x += gust * wind_strength * bend;
	VERTEX.z += gust * wind_strength * 0.45 * bend;
	VERTEX.y -= abs(gust) * wind_strength * 0.18 * bend;
}

void fragment() {
	float h_safe = clamp(v_height, 0.001, 1.0);
	vec3 col = mix(base_color.rgb, tip_color.rgb, pow(h_safe, 0.85));
	col *= mix(0.84, 1.12, clamp(v_clump, 0.0, 1.0));
	ALBEDO = col;
	ROUGHNESS = mix(0.75, 0.50, h_safe);
	SPECULAR = 0.2;
	BACKLIGHT = backlight_color.rgb * (0.18 + 0.34 * h_safe);
}
