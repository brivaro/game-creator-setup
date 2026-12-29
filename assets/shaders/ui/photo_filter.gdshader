shader_type canvas_item;

// Filtros del modo foto. 1 papel: menos colores y borde de acuarela. 2 sepia. 3 noche americana.

uniform sampler2D screen : hint_screen_texture, repeat_disable, filter_linear;
uniform int mode = 0;

float rand(vec2 p) {
	return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(mix(rand(i), rand(i + vec2(1.0, 0.0)), f.x), mix(rand(i + vec2(0.0, 1.0)), rand(i + vec2(1.0, 1.0)), f.x), f.y);
}

void fragment() {
	vec2 px = SCREEN_PIXEL_SIZE;
	vec3 col = texture(screen, SCREEN_UV).rgb;
	float lum = dot(col, vec3(0.30, 0.59, 0.11));
	if (mode == 1) {
		vec3 sum = vec3(0.0);
		for (int y = -2; y <= 2; y++) {
			for (int x = -2; x <= 2; x++) {
				sum += texture(screen, SCREEN_UV + vec2(float(x), float(y)) * px * 1.6).rgb;
			}
		}
		sum /= 25.0;
		float gx = dot(texture(screen, SCREEN_UV + vec2(px.x * 1.5, 0.0)).rgb - texture(screen, SCREEN_UV - vec2(px.x * 1.5, 0.0)).rgb, vec3(0.33));
		float gy = dot(texture(screen, SCREEN_UV + vec2(0.0, px.y * 1.5)).rgb - texture(screen, SCREEN_UV - vec2(0.0, px.y * 1.5)).rgb, vec3(0.33));
		float ink = smoothstep(0.05, 0.22, length(vec2(gx, gy)));
		vec2 cell = SCREEN_UV / px;
		vec3 paint = mix(sum, floor(sum * 7.0 + 0.5) / 7.0, 0.6) * (0.92 + 0.16 * noise(cell * 0.012));
		paint = mix(paint, vec3(0.20, 0.13, 0.10), ink * 0.55);
		vec2 d = min(SCREEN_UV, 1.0 - SCREEN_UV) / px;
		float edge = smoothstep(14.0, 52.0, min(d.x, d.y) + 34.0 * (noise(cell * 0.02) - 0.5));
		col = mix(vec3(0.965, 0.935, 0.865), paint, edge) * (0.97 + 0.05 * rand(cell));
	} else if (mode == 2) {
		col = mix(vec3(0.10, 0.06, 0.03), vec3(1.0, 0.92, 0.76), smoothstep(0.0, 1.0, lum));
		col *= 1.0 - 0.45 * smoothstep(0.35, 0.85, distance(SCREEN_UV, vec2(0.5)));
	} else if (mode == 3) {
		col = mix(vec3(lum), col, 0.35) * vec3(0.46, 0.62, 0.98);
		col *= 1.0 - 0.55 * smoothstep(0.30, 0.90, distance(SCREEN_UV, vec2(0.5)));
	}
	COLOR = vec4(col, 1.0);
}
