shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;

// Lana del uniforme: casi negra, empapada por abajo, con un filo frío que solo despierta cuando sospecha.
// UV y UV2.x guardan la posición en reposo, así la trama no resbala cuando se mueve.

uniform sampler2D tex_noise : filter_linear_mipmap, repeat_enable;
uniform vec3 cloth_color : source_color = vec3(0.105, 0.120, 0.155);
uniform vec3 rim_color : source_color = vec3(0.22, 0.80, 0.78);
uniform float rim_power = 5.0;
uniform float alert_level = 0.0;
uniform float dissolve = 0.0;

void fragment() {
	vec3 r = vec3(UV, UV2.x);
	vec4 n = (texture(tex_noise, r.xy * 2.3) + texture(tex_noise, r.zy * 2.3)) * 0.5;
	vec4 w = (texture(tex_noise, r.xy * 21.0) + texture(tex_noise, r.zy * 21.0)) * 0.5;
	float wet = clamp(smoothstep(1.35, 0.35, r.y) * 0.75 + smoothstep(0.55, 0.75, n.r) * 0.55, 0.0, 1.0);
	float h = w.a * 0.0010 + w.g * 0.0008 + n.g * 0.0030;
	vec3 dx = dFdx(VERTEX);
	vec3 dy = dFdy(VERTEX);
	vec3 a = cross(dy, NORMAL);
	vec3 b = cross(NORMAL, dx);
	float det = dot(dx, a);
	NORMAL = normalize(abs(det) * NORMAL - sign(det) * (dFdx(h) * a + dFdy(h) * b));
	float rim = pow(clamp(1.0 - abs(dot(NORMAL, VIEW)), 0.001, 1.0), rim_power);
	ALBEDO = cloth_color * COLOR.rgb * (0.62 + 0.55 * w.g + 0.25 * n.r) * mix(1.0, 0.60, wet);
	ROUGHNESS = mix(0.96, 0.40, wet * (0.55 + 0.45 * w.a));
	SPECULAR = mix(0.22, 0.5, wet);
	EMISSION = rim_color * rim * alert_level * 0.10;
	ALPHA = 1.0;
	ALPHA_SCISSOR_THRESHOLD = dissolve > n.b * 0.96 + 0.02 ? 1.1 : 0.0;
}
