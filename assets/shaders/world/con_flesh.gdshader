shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;

// Todo lo mojado del Revisor: piel, ojos, pelo, algas, cuero y botones.
// UV y UV2.x guardan la posición en reposo, así el poro no resbala cuando se mueve.

uniform sampler2D tex_noise : filter_linear_mipmap, repeat_enable;
uniform vec3 base_color : source_color = vec3(1.0, 1.0, 1.0);
uniform float rough = 0.4;
uniform float metal = 0.0;
uniform float bump = 1.0;
uniform float dissolve = 0.0;

void fragment() {
	vec3 r = vec3(UV, UV2.x) * 5.0;
	vec4 n = (texture(tex_noise, r.xy) + texture(tex_noise, r.zy) + texture(tex_noise, r.xz)) / 3.0;
	vec4 f = (texture(tex_noise, r.xy * 3.7) + texture(tex_noise, r.zy * 3.7)) * 0.5;
	float h = (f.g * 0.0011 + f.a * 0.0006 + n.b * 0.0008) * bump;
	vec3 dx = dFdx(VERTEX);
	vec3 dy = dFdy(VERTEX);
	vec3 a = cross(dy, NORMAL);
	vec3 b = cross(NORMAL, dx);
	float det = dot(dx, a);
	NORMAL = normalize(abs(det) * NORMAL - sign(det) * (dFdx(h) * a + dFdy(h) * b));
	ALBEDO = base_color * COLOR.rgb * (0.74 + 0.52 * n.r);
	ROUGHNESS = clamp(rough * (0.55 + 0.9 * f.g), 0.04, 1.0);
	METALLIC = metal;
	SPECULAR = 0.5;
	ALPHA = 1.0;
	ALPHA_SCISSOR_THRESHOLD = dissolve > n.b * 0.96 + 0.02 ? 1.1 : 0.0;
}
