shader_type spatial;
render_mode unshaded, cull_back;

// Cara del espejo convexo: imagen invertida, abombada y con el borde oscurecido.

uniform sampler2D view_tex : source_color, filter_linear;

void fragment() {
	vec2 p = UV * 2.0 - 1.0;
	float r = length(p);
	vec2 q = p * (0.62 + 0.38 * r * r);
	vec3 col = texture(view_tex, vec2(0.5 - q.x * 0.5, 0.5 + q.y * 0.5)).rgb;
	ALBEDO = col * mix(1.0, 0.45, smoothstep(0.62, 1.0, r)) * vec3(0.94, 0.98, 1.0);
	ALPHA = 1.0;
	ALPHA_SCISSOR_THRESHOLD = r > 0.985 ? 1.1 : 0.0;
}
