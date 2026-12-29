shader_type spatial;
render_mode blend_add, unshaded, cull_disabled, depth_draw_never;

// Haz de sol dentro del vagón. COLOR.r = intensidad a lo largo del haz (1 en la ventana, 0 en el suelo).

uniform vec3 shaft_color : source_color = vec3(1.0, 0.90, 0.70);
uniform float strength = 0.42;
uniform sampler2D tex_noise : filter_linear_mipmap, repeat_enable;

varying vec3 v_local;

void vertex() {
	v_local = VERTEX;
}

void fragment() {
	float dust = texture(tex_noise, v_local.zy * 0.45 + vec2(TIME * 0.012, -TIME * 0.007)).r;
	float side = smoothstep(0.0, 0.16, UV.x) * smoothstep(1.0, 0.84, UV.x);
	float edge = pow(clamp(abs(dot(NORMAL, VIEW)), 0.0, 1.0), 1.4);
	ALBEDO = shaft_color;
	ALPHA = clamp(strength * COLOR.r * side * edge * (0.45 + 0.9 * dust), 0.0, 1.0);
}
