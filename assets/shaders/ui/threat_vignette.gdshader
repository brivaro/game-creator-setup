shader_type canvas_item;

// El peligro se cierra desde los bordes, con un latido que acompaña al sonido.

uniform float level = 0.0;

void fragment() {
	vec2 p = UV * 2.0 - 1.0;
	float r = length(p * vec2(0.92, 1.0));
	float beat = 0.5 + 0.5 * sin(TIME * mix(4.0, 11.0, level));
	float ring = smoothstep(1.28 - 0.62 * level, 1.45, r + 0.05 * beat * level);
	COLOR = vec4(0.01, 0.05, 0.06, ring * clamp(level * 1.5, 0.0, 0.94));
}
