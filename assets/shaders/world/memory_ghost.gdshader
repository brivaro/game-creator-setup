shader_type spatial;
render_mode blend_mix, cull_back, unshaded, depth_draw_opaque;

// Objeto recordado: aparece como acuarela que se empapa de abajo arriba.

uniform float presence = 0.0;
uniform vec3 ink : source_color = vec3(0.86, 0.30, 0.22);
uniform vec3 paper : source_color = vec3(1.0, 0.95, 0.84);

varying vec3 v_world;

void vertex() {
	v_world = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	float edge = pow(1.0 - clamp(abs(dot(NORMAL, VIEW)), 0.0, 1.0), 1.6);
	float wash = 0.5 + 0.5 * sin(v_world.x * 9.0 + sin(v_world.y * 7.0 + TIME) * 1.7 + v_world.z * 8.0);
	ALBEDO = mix(paper, ink, clamp(edge * 0.9 + wash * 0.25, 0.0, 1.0));
	ALPHA = clamp(presence * (0.30 + 0.62 * edge + 0.12 * wash), 0.0, 0.92);
}
