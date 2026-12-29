shader_type canvas_item;

// Doble círculo de los prismáticos del mirador.

uniform float level = 0.0;

void fragment() {
	vec2 aspect = vec2(SCREEN_PIXEL_SIZE.y / SCREEN_PIXEL_SIZE.x, 1.0);
	vec2 p = (UV - 0.5) * aspect;
	float d = min(length(p - vec2(-0.21, 0.0)), length(p + vec2(-0.21, 0.0)));
	COLOR = vec4(0.0, 0.0, 0.0, smoothstep(0.405, 0.43, d) + 0.25 * smoothstep(0.24, 0.42, d));
}
