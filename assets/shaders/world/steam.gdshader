shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, cull_disabled, shadows_disabled;

// Vapor del baño: capas de ruido que suben despacio y se deshacen en los bordes.

uniform sampler2D tex_noise : filter_linear_mipmap, repeat_enable;
uniform vec3 steam_color : source_color = vec3(0.86, 0.88, 0.86);
uniform float density = 0.34;

varying vec3 v_world;

void vertex() {
	v_world = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	vec2 p = vec2(v_world.x + v_world.z * 0.7, v_world.y);
	float a = texture(tex_noise, p * 0.16 + vec2(0.010, 0.035) * TIME + v_world.z * 0.31).r;
	float b = texture(tex_noise, p * 0.37 + vec2(-0.014, 0.060) * TIME).r;
	float edge = smoothstep(0.0, 0.16, UV.x) * smoothstep(1.0, 0.84, UV.x) * smoothstep(0.0, 0.45, UV.y) * smoothstep(1.02, 0.80, UV.y);
	ALBEDO = steam_color;
	ALPHA = smoothstep(0.38, 0.85, a * 0.65 + b * 0.45) * edge * density;
}
