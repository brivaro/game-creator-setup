shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;

// Billetes mojados: translúcidos, arrugados y con los bordes comidos por el agua.

uniform sampler2D tex_ticket : source_color, filter_linear_mipmap_anisotropic;
uniform sampler2D tex_noise : filter_linear_mipmap, repeat_enable;
uniform float dissolve = 0.0;

void fragment() {
	vec4 t = texture(tex_ticket, UV);
	vec4 n = texture(tex_noise, UV * vec2(3.1, 1.7));
	float h = n.g * 0.0016 + n.r * 0.0022 + t.g * 0.0004;
	vec3 dx = dFdx(VERTEX);
	vec3 dy = dFdy(VERTEX);
	vec3 a = cross(dy, NORMAL);
	vec3 b = cross(NORMAL, dx);
	float det = dot(dx, a);
	NORMAL = normalize(abs(det) * NORMAL - sign(det) * (dFdx(h) * a + dFdy(h) * b));
	ALBEDO = t.rgb * COLOR.rgb;
	ROUGHNESS = mix(0.30, 0.78, n.g);
	SPECULAR = 0.5;
	BACKLIGHT = t.rgb * 0.16;
	ALPHA = t.a;
	ALPHA_SCISSOR_THRESHOLD = dissolve > n.b * 0.96 + 0.02 ? 1.1 : 0.45;
}
