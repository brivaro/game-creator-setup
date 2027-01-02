shader_type spatial;

uniform sampler2D tex_albedo : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D tex_normal : hint_normal, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D tex_rough : filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D tex_noise : filter_linear_mipmap, repeat_enable;
uniform vec4 tint : source_color = vec4(1.0);
uniform float scale_m = 2.6;
uniform float rough = 0.95;
uniform float bump = 0.8;
uniform float wetness = 0.0;
varying vec2 world_xz;

void vertex() {
	world_xz = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xz;
}

void fragment() {
	// Dos orientaciones del mismo árido. La mezcla corta las grietas sin costuras entre tramos.
	vec3 noise = texture(tex_noise, world_xz * 0.019).rgb;
	float blend = smoothstep(0.39, 0.61, noise.r * 0.75 + noise.b * 0.25);
	vec2 a = UV / scale_m + (noise.gb - 0.5) * 0.12;
	vec2 b = vec2(-a.y, a.x) * 0.813 + vec2(0.41, 0.17);
	vec3 stone = mix(texture(tex_albedo, a).rgb, texture(tex_albedo, b).rgb, blend);
	vec2 na = texture(tex_normal, a).xy - 0.5;
	vec2 nb = texture(tex_normal, b).xy - 0.5;
	NORMAL_MAP = vec3(0.5 + mix(na, vec2(nb.y, -nb.x), blend), 1.0);
	NORMAL_MAP_DEPTH = bump;
	ROUGHNESS = mix(texture(tex_rough, a).r, texture(tex_rough, b).r, blend) * rough * (1.0 - 0.72 * wetness);
	ALBEDO = stone * tint.rgb * COLOR.rgb * (0.93 + 0.14 * noise.g) * pow(1.0 - 0.42 * wetness, 2.2);
}
