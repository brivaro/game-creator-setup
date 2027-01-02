shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, cull_disabled, shadows_disabled;

// Reflejo de una luz en el agua: trazos horizontales que tiemblan. UV.x a lo ancho, UV.y a lo largo; COLOR.a la fuerza.

uniform sampler2D tex_noise : filter_linear_mipmap, repeat_enable;
uniform vec4 glint_color : source_color = vec4(1.0, 0.66, 0.32, 0.9);

varying vec3 v_world;

void vertex() {
	v_world = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	float n = texture(tex_noise, vec2(UV.x * 0.23 + v_world.x * 0.021, UV.y * 0.93 + TIME * 0.045)).r;
	float m = texture(tex_noise, vec2(UV.x * 0.61 - TIME * 0.031, UV.y * 2.1 + v_world.z * 0.017)).r;
	float wave = n * 0.6 + m * 0.4;
	float side = abs(UV.x - 0.5 + (m - 0.5) * 0.5) * 2.0;
	float edge = smoothstep(1.0, 0.25, side);
	float dash = smoothstep(0.42, 0.60, wave);
	ALBEDO = glint_color.rgb * COLOR.rgb;
	ALPHA = edge * (dash * 0.85 + 0.15) * COLOR.a * glint_color.a;
}
