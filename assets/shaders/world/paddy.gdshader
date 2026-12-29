shader_type spatial;
render_mode diffuse_burley, specular_schlick_ggx;

// Arrozal: de cerca, agua quieta entre las matas; de lejos, manto verde que releva a las briznas al desvanecerse.

uniform sampler2D tex_noise : filter_linear_mipmap, repeat_enable;
uniform sampler2D tex_normal : hint_normal, filter_linear_mipmap_anisotropic, repeat_enable;
uniform vec3 water_color : source_color = vec3(0.20, 0.30, 0.27);
uniform vec3 rice_low : source_color = vec3(0.27, 0.50, 0.11);
uniform vec3 rice_high : source_color = vec3(0.58, 0.79, 0.23);
uniform float blend_start = 34.0;
uniform float blend_end = 78.0;

varying vec3 v_world;

void vertex() {
	v_world = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	vec2 p = v_world.xz;
	float far = smoothstep(blend_start, blend_end, length(VERTEX));
	vec2 n = (texture(tex_normal, p * 0.21 + vec2(TIME * 0.006, TIME * 0.004)).xy * 2.0 - 1.0) * 0.16;
	float gust = texture(tex_noise, p * 0.013 - vec2(TIME * 0.016, TIME * 0.007)).r;
	float rows = 0.5 + 0.5 * sin(p.x * 10.13);
	vec3 rice = mix(rice_low, rice_high, clamp(gust * 1.2 - 0.15, 0.0, 1.0)) * mix(0.86, 1.0, rows);
	ALBEDO = mix(water_color * (0.7 + 0.5 * texture(tex_noise, p * 0.31).g), rice, far);
	NORMAL = normalize((VIEW_MATRIX * vec4(normalize(vec3(n.x * (1.0 - far), 1.0, n.y * (1.0 - far))), 0.0)).xyz);
	ROUGHNESS = mix(0.08, 0.9, far);
	SPECULAR = mix(0.5, 0.15, far);
}
