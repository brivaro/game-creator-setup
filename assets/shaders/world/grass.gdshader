shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;

// Matas de briznas reales (sin tarjetas). COLOR.r = altura 0..1, COLOR.g = tono de la mata, COLOR.b = pétalo.
// La mata encoge al alejarse en vez de desaparecer de golpe.

uniform vec3 base_color : source_color = vec3(0.17, 0.33, 0.09);
uniform vec3 tip_color : source_color = vec3(0.55, 0.74, 0.24);
uniform vec3 petal_color : source_color = vec3(0.86, 0.10, 0.09);
uniform float fade_start = 26.0;
uniform float fade_end = 46.0;
// La mata lejana crece mientras la cercana encoge.
uniform float appear_start = -2.0;
uniform float appear_end = -1.0;
uniform float wind = 1.0;

varying float v_h;
varying float v_tone;

void vertex() {
	vec3 origin = (MODEL_MATRIX * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
	float d = distance(origin.xz, CAMERA_POSITION_WORLD.xz);
	float keep = (1.0 - smoothstep(fade_start, fade_end, d)) * smoothstep(appear_start, appear_end, d);
	v_h = COLOR.r;
	v_tone = fract(sin(dot(floor(origin.xz * 0.45), vec2(12.98, 78.23))) * 43758.5);
	float gust = sin(origin.x * 0.16 + origin.z * 0.11 - TIME * 1.35) * 0.6 + 0.4 * sin(origin.x * 0.05 - origin.z * 0.07 - TIME * 0.6);
	float flut = sin(TIME * 4.2 + origin.x * 3.1 + origin.z * 2.3) * 0.25;
	float bend = v_h * v_h * (0.16 + 0.15 * (gust + flut)) * wind;
	VERTEX *= keep;
	VERTEX.x += bend * keep;
	VERTEX.z += bend * 0.45 * keep;
	VERTEX.y -= bend * 0.22 * keep;
	NORMAL = normalize(mix(NORMAL, vec3(0.0, 1.0, 0.0), 0.72));
}

void fragment() {
	vec3 blade = mix(base_color, tip_color, pow(clamp(v_h, 0.001, 1.0), 0.8)) * mix(0.84, 1.16, v_tone);
	ALBEDO = mix(blade, petal_color * (0.7 + 0.45 * v_h), COLOR.b);
	ROUGHNESS = 0.82;
	SPECULAR = 0.15;
	BACKLIGHT = ALBEDO * 0.55 * v_h;
	if (!FRONT_FACING) {
		NORMAL = -NORMAL;
	}
}
