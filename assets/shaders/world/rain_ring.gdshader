// Onda de una gota al caer. Las que quedan por encima de los ojos (tejados, toldos) no se dibujan: desde dentro parecían ondas en el techo.
shader_type spatial;
render_mode unshaded, cull_disabled, shadows_disabled;

uniform vec4 tint : source_color = vec4(0.9, 0.95, 1.0, 0.35);
varying float strength;

void vertex() {
	vec3 impact = MODEL_MATRIX[3].xyz;
	float t = clamp(INSTANCE_CUSTOM.y, 0.0, 1.0);
	float drop = round(VERTEX.x);
	if (drop > 0.5) {
		VERTEX.x -= drop;
		float angle = dot(impact.xz, vec2(3.1, 5.7)) + drop * 2.0944;
		float age = min(1.0, t * (1.1 + drop * 0.18));
		VERTEX.xz += vec2(cos(angle), sin(angle)) * (0.008 + age * 0.046);
		VERTEX.y += (0.13 + drop * 0.025) * age * (1.0 - age);
		strength = 1.0 - smoothstep(0.5, 1.0, age);
	} else {
		float radius = mix(0.008, 0.078, t * (2.0 - t));
		VERTEX.xz = normalize(VERTEX.xz) * (radius + length(VERTEX.xz) - 0.026);
		VERTEX.y = 0.002 + VERTEX.y * 0.45;
		strength = 1.0 - smoothstep(0.1, 1.0, t);
	}
	strength *= 1.0 - step(0.25, impact.y - CAMERA_POSITION_WORLD.y);
}

void fragment() {
	ALBEDO = tint.rgb;
	ALPHA = tint.a * strength;
}
