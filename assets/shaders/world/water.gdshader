shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_back, diffuse_burley, specular_schlick_ggx;

// Agua clara. La profundidad viene cocida en UV2.x (metros): orilla estable, sin leer el búfer de profundidad.
// El fondo se ve de verdad a través de la transparencia; las cáusticas las dibuja el terreno sumergido.

uniform sampler2D tex_normal : hint_normal, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D tex_noise : filter_linear_mipmap, repeat_enable;
uniform vec3 shallow_color : source_color = vec3(0.36, 0.88, 0.82);
uniform vec3 mid_color : source_color = vec3(0.03, 0.62, 0.72);
uniform vec3 deep_color : source_color = vec3(0.02, 0.22, 0.52);
uniform vec3 foam_color : source_color = vec3(0.97, 0.99, 1.0);
uniform float clarity = 0.42;
uniform float foam_amount = 1.0;
uniform float still = 0.0;

varying vec3 v_world;

void vertex() {
	v_world = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	float swell = sin(v_world.x * 0.105 + TIME * 0.8) * 0.5 + sin(v_world.z * 0.083 - TIME * 0.62 + v_world.x * 0.04) * 0.5;
	VERTEX.y += swell * 0.07 * (1.0 - still) * smoothstep(0.4, 4.0, UV2.x);
}

void fragment() {
	vec2 p = v_world.xz;
	float dist = length(VERTEX);
	float depth = UV2.x;
	float t = TIME;
	// El detalle se retira con la distancia y pasa a rugosidad: brillo estable en el horizonte, sin centelleo.
	float near = 1.0 - smoothstep(12.0, 170.0, dist);
	vec2 n;
	if (still > 0.5) {
		// Ondas cortas que se cruzan en el recipiente sin desplazar su orilla.
		vec2 a = texture(tex_normal, p * 0.91 + vec2(0.048, 0.021) * t).xy * 2.0 - 1.0;
		vec2 b = texture(tex_normal, p * 1.37 - vec2(0.033, 0.056) * t).xy * 2.0 - 1.0;
		n = (a * 0.38 + b * 0.25) * near;
	} else {
		vec2 n1 = texture(tex_normal, p * 0.061 + vec2(t * 0.012, t * 0.008)).xy * 2.0 - 1.0;
		vec2 n2 = texture(tex_normal, p * 0.173 + vec2(-t * 0.021, t * 0.017)).xy * 2.0 - 1.0;
		vec2 n3 = texture(tex_normal, p * 0.0132 + vec2(t * 0.003, -t * 0.002)).xy * 2.0 - 1.0;
		n = (n1 * 0.55 + n2 * 0.40) * near + n3 * 0.40 * (1.0 - smoothstep(80.0, 900.0, dist));
	}
	vec3 wn = normalize(vec3(n.x * 0.55, 1.0, n.y * 0.55));
	NORMAL = normalize((VIEW_MATRIX * vec4(wn, 0.0)).xyz);

	float patches = texture(tex_noise, p * 0.0038).r;
	float d = depth * mix(0.75, 1.35, patches);
	vec3 col = mix(shallow_color, mid_color, smoothstep(0.2, 3.2, d));
	col = mix(col, deep_color, smoothstep(3.0, 13.0, d));
	float alpha = 1.0 - exp(-max(depth, 0.0) * clarity);
	alpha = mix(alpha, 1.0, smoothstep(5.0, 11.0, depth));

	float wash = 0.32 + 0.22 * sin(t * 0.55 + texture(tex_noise, p * 0.021).r * 9.0);
	float lace = texture(tex_noise, p * 0.23 + vec2(t * 0.02, -t * 0.015)).b;
	float foam = smoothstep(wash + 0.10, wash - 0.12, depth + lace * 0.34) * smoothstep(0.62, 0.20, lace) * foam_amount * (1.0 - still);

	ALBEDO = mix(col, foam_color, foam);
	ALPHA = clamp(max(alpha + 0.06, foam * 0.92) * smoothstep(-0.02, 0.05, depth), 0.0, 1.0);
	// Los recipientes sin profundidad horneada también devuelven un reflejo.
	ALPHA = mix(ALPHA, clamp(0.26 + 0.5 * alpha, 0.26, 0.64), still);
	ROUGHNESS = mix(mix(0.07, 0.30, smoothstep(10.0, 260.0, dist)), 0.85, foam);
	SPECULAR = 0.55;
	METALLIC = 0.0;
}
