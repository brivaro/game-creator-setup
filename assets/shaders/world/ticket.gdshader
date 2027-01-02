shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;

// Billetes colgados: se mecen desde la cuerda. COLOR.a = 1 sujeto, 0 suelto. Guardan un resto de claridad en lo oscuro.

uniform sampler2D tex_ticket : source_color, filter_linear_mipmap_anisotropic;

void vertex() {
	vec3 w = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	float loose = 1.0 - COLOR.a;
	float slow = sin(TIME * 1.1 + w.x * 0.6 + w.z * 0.8);
	float flick = sin(TIME * 2.9 + w.x * 3.7 + w.z * 4.1);
	VERTEX += vec3(0.055, 0.0, 0.04) * (slow * 0.7 + flick * 0.3) * loose;
}

void fragment() {
	vec4 t = texture(tex_ticket, UV);
	ALBEDO = t.rgb * COLOR.rgb;
	ROUGHNESS = 0.72;
	SPECULAR = 0.2;
	BACKLIGHT = t.rgb * COLOR.rgb * 0.22;
	EMISSION = t.rgb * COLOR.rgb * 0.035;
	ALPHA = t.a;
	ALPHA_SCISSOR_THRESHOLD = 0.45;
}
