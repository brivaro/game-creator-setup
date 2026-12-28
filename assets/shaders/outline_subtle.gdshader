shader_type spatial;
render_mode unshaded;

// Subtle Fresnel rim highlight shader for interactables (paired with shape/icon for accessibility).
uniform vec4 rim_color : source_color = vec4(1.0, 0.86, 0.52, 1.0);
uniform float rim_power : hint_range(0.5, 6.0) = 2.6;
uniform float pulse_speed : hint_range(0.5, 6.0) = 2.8;

void fragment() {
	float f = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), rim_power);
	float pulse = 0.7 + 0.3 * sin(TIME * pulse_speed);
	ALBEDO = rim_color.rgb * f * pulse;
	ALPHA = clamp(f * pulse * 0.78, 0.0, 1.0);
}
