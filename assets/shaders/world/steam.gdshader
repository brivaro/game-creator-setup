shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, cull_disabled, shadows_disabled;

// Vapor: capas de ruido que suben despacio y se deshacen en los bordes. Un paño con UV.x de 2 a 3 es una bocanada:
// se redondea y se apaga de canto y de cerca.

uniform sampler2D tex_noise : filter_linear_mipmap, repeat_enable;
uniform vec3 steam_color : source_color = vec3(0.86, 0.88, 0.86);
uniform float density = 0.34;

varying vec3 v_world;

void vertex() {
	v_world = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	vec2 p = vec2(v_world.x + v_world.z * 0.7, v_world.y);
	float a = texture(tex_noise, p * 0.18 + vec2(0.010, -0.035) * TIME + v_world.z * 0.31).r;
	float b = texture(tex_noise, p * 0.42 + vec2(-0.014, -0.060) * TIME).r;
	float noise = smoothstep(0.30, 0.82, a * 0.6 + b * 0.4);
	float mask;
	if (UV.x > 1.5) {
		vec2 q = (UV - vec2(2.5, 0.5)) * 2.0;
		mask = 1.0 - smoothstep(0.15, 1.0, length(q) + (a - 0.5) * 0.7);
		mask *= smoothstep(0.08, 0.55, abs(dot(NORMAL, VIEW))) * smoothstep(0.25, 1.4, -VERTEX.z) * 0.75;
	} else {
		mask = smoothstep(0.0, 0.16, UV.x) * smoothstep(1.0, 0.84, UV.x) * smoothstep(0.0, 0.45, UV.y) * smoothstep(1.02, 0.80, UV.y);
	}
	ALBEDO = steam_color;
	ALPHA = clamp(noise * mask * density, 0.0, 1.0);
}
