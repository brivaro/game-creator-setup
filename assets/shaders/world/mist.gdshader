shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, cull_disabled, shadows_disabled;

// Niebla a ras del arrozal: láminas horizontales de ruido que se desplazan despacio. La hora fija cuánta hay.

uniform sampler2D tex_noise : filter_linear_mipmap, repeat_enable;
uniform vec3 mist_color : source_color = vec3(0.50, 0.43, 0.33);
uniform float amount = 0.0;

varying vec3 v_world;

void vertex() {
	v_world = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	float a = texture(tex_noise, v_world.xz * 0.043 + vec2(0.0060, 0.0021) * TIME).r;
	float b = texture(tex_noise, v_world.xz * 0.127 + vec2(-0.0075, 0.0094) * TIME).r;
	float edge = smoothstep(0.0, 0.28, UV.x) * smoothstep(1.0, 0.72, UV.x) * smoothstep(0.0, 0.28, UV.y) * smoothstep(1.0, 0.72, UV.y);
	ALBEDO = mist_color;
	ALPHA = smoothstep(0.30, 0.82, a * 0.62 + b * 0.48) * edge * amount;
}
