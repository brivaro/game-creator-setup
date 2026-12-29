shader_type canvas_item;

// La pantalla como si fuera un billete. mode 0: se rasga en tiras que caen. mode 1: la pican y por los agujeros se ve negro.

uniform sampler2D screen : hint_screen_texture, repeat_disable, filter_linear;
uniform float amount : hint_range(0.0, 1.0) = 0.0;
uniform int mode = 0;
uniform vec3 paper : source_color = vec3(0.90, 0.85, 0.72);

float rand(float n) {
	return fract(sin(n * 91.7) * 43758.5453);
}

void fragment() {
	vec2 uv = SCREEN_UV;
	vec3 col = vec3(0.0);
	if (mode == 0) {
		float strips = 11.0;
		float id = floor(uv.x * strips);
		float start = rand(id) * 0.35;
		float t = clamp((amount - start) / (1.0 - start), 0.0, 1.0);
		float fall = t * t * 1.5;
		float lean = (rand(id + 7.0) - 0.5) * 0.30 * t;
		vec2 p = vec2(uv.x + lean * (uv.y + fall), uv.y - fall);
		float edge = fract(p.x * strips);
		float jag = 0.035 * abs(fract(p.y * 46.0) - 0.5) * smoothstep(0.0, 0.05, t);
		float inside = step(jag, edge) * step(edge, 1.0 - jag) * step(0.0, p.y) * step(floor(p.x * strips), id) * step(id, floor(p.x * strips));
		col = texture(screen, clamp(p, vec2(0.0), vec2(1.0))).rgb;
		float rim = max(smoothstep(0.10, 0.0, edge - jag), smoothstep(0.10, 0.0, 1.0 - jag - edge)) * smoothstep(0.0, 0.06, t);
		col = mix(col, paper, rim * 0.85) * inside;
	} else {
		col = texture(screen, uv).rgb;
		float aspect = SCREEN_PIXEL_SIZE.y / SCREEN_PIXEL_SIZE.x;
		for (int i = 0; i < 6; i++) {
			float f = float(i);
			float on = step((f + 0.5) / 7.0, amount);
			vec2 c = vec2(0.5 + (rand(f + 2.0) - 0.5) * 0.62, 0.5 + (rand(f + 11.0) - 0.5) * 0.62);
			float r = 0.10 + 0.10 * rand(f + 5.0) + 0.35 * smoothstep(0.85, 1.0, amount) * (1.0 + f);
			float d = length((uv - c) * vec2(aspect, 1.0));
			col = mix(col, paper, on * smoothstep(r + 0.012, r + 0.004, d));
			col = mix(col, vec3(0.0), on * smoothstep(r + 0.002, r, d));
		}
	}
	COLOR = vec4(col, 1.0);
}
