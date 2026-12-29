shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;

// Ropa de las personas: sarga fina con pelusa en el borde.
// UV y UV2.x guardan la posición en reposo; la trama se desvanece antes de parpadear.

uniform sampler2D tex_noise : filter_linear_mipmap, repeat_enable;
uniform vec3 base_color : source_color = vec3(1.0, 1.0, 1.0);
uniform float rough = 0.9;
uniform float thread = 420.0;
uniform float bump = 1.0;

void fragment() {
	vec3 r = vec3(UV, UV2.x);
	vec4 n = (texture(tex_noise, r.xy * 2.1) + texture(tex_noise, r.zy * 2.1)) * 0.5;
	vec4 f = (texture(tex_noise, r.xy * 17.0) + texture(tex_noise, r.zy * 17.0)) * 0.5;
	float s = (r.x + r.z + r.y * 0.8) * thread * 6.2832;
	float fade = 1.0 - smoothstep(0.4, 1.3, fwidth(s));
	float rib = sin(s) * fade;
	float h = (rib * 0.00005 + f.a * 0.0005 + n.g * 0.0016) * bump;
	vec3 dx = dFdx(VERTEX);
	vec3 dy = dFdy(VERTEX);
	vec3 a = cross(dy, NORMAL);
	vec3 b = cross(NORMAL, dx);
	float det = dot(dx, a);
	NORMAL = normalize(abs(det) * NORMAL - sign(det) * (dFdx(h) * a + dFdy(h) * b));
	float fuzz = pow(clamp(1.0 - abs(dot(NORMAL, VIEW)), 0.001, 1.0), 3.0);
	ALBEDO = base_color * COLOR.rgb * (0.80 + 0.22 * f.g + 0.18 * n.r + 0.04 * rib) * (1.0 + 0.9 * fuzz);
	ROUGHNESS = rough;
	SPECULAR = 0.18;
}
