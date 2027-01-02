shader_type canvas_item;

// Párpados: dos arcos que se juntan. open va de 0 (cerrados) a 1 (fuera de la vista).

uniform float open : hint_range(0.0, 1.0) = 1.0;

void fragment() {
	vec2 p = UV * 2.0 - 1.0;
	float lid = open * (1.75 - 0.62 * p.x * p.x);
	float shade = smoothstep(lid - 0.22, lid + 0.02, abs(p.y));
	COLOR = vec4(0.012, 0.007, 0.009, shade);
}
