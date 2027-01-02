// Onda de una gota al caer. Las que quedan por encima de los ojos (tejados, toldos) no se dibujan: desde dentro parecían ondas en el techo.
shader_type spatial;
render_mode unshaded, cull_disabled, shadows_disabled;

uniform vec4 tint : source_color = vec4(0.9, 0.95, 1.0, 0.35);

void vertex() {
	float above = (MODEL_MATRIX * vec4(0.0, 0.0, 0.0, 1.0)).y - CAMERA_POSITION_WORLD.y;
	VERTEX *= 1.0 - step(0.25, above);
}

void fragment() {
	ALBEDO = tint.rgb;
	ALPHA = tint.a;
}
