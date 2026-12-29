shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;

// Telas y papeles colgados: cortinas, coladas, tiras de fiesta y billetes. COLOR.a = 1 sujeto, 0 suelto.
// La ráfaga es la misma que mueve las copas de los árboles.

uniform sampler2D tex_weave : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform vec3 cloth_color : source_color = vec3(0.8, 0.8, 0.8);
uniform float weave_scale = 1.4;

void vertex() {
	vec3 w = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	float loose = 1.0 - COLOR.a;
	loose *= loose * (3.0 - 2.0 * loose);
	float g = 0.55 + 0.45 * sin(TIME * 0.9 + w.x * 0.09 + w.z * 0.07);
	float f = sin(TIME * 3.7 + w.x * 1.9 + w.z * 2.3 + w.y * 2.6);
	VERTEX += (vec3(0.30, 0.07, 0.20) * g + vec3(0.05, 0.01, 0.06) * f) * loose;
}

void fragment() {
	ALBEDO = cloth_color * COLOR.rgb * texture(tex_weave, UV * weave_scale).rgb;
	ROUGHNESS = 0.95;
	SPECULAR = 0.15;
	BACKLIGHT = cloth_color * COLOR.rgb * 0.30;
}
