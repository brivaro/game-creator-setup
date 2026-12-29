shader_type spatial;
render_mode blend_mix, depth_draw_never, cull_back, specular_schlick_ggx;

// Organic soft-edged rain puddle shader for dusk cobblestone alleys.
// Replaces hard-edged black rectangular slabs with feathered reflective water.

uniform vec4 puddle_tint : source_color = vec4(0.08, 0.10, 0.15, 0.55);

float hash21(vec2 p) {
	return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	vec2 u = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
	           mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x), u.y);
}

void fragment() {
	vec2 p = UV * 2.0 - 1.0;
	float wob = (noise(UV * 6.5) - 0.5) * 0.38;
	float dist = length(p * vec2(1.0, 0.92)) + wob;
	float mask = 1.0 - smoothstep(0.42, 0.88, dist);
	ALBEDO = puddle_tint.rgb;
	ROUGHNESS = 0.06;
	METALLIC = 0.32;
	SPECULAR = 0.85;
	ALPHA = mask * puddle_tint.a;
}
