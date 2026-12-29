shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_back;

// Eerie shadowy silhouette shader for the nocturnal Anomaly (Chapters 4-5).
// Dark ink-slate core with subtle animated Fresnel cyan rim that intensifies with alert level.

uniform vec4 core_color : source_color = vec4(0.02, 0.03, 0.05, 1.0);
uniform vec4 rim_color : source_color = vec4(0.18, 0.88, 0.84, 1.0);
uniform float rim_power : hint_range(1.0, 6.0) = 3.2;
uniform float rim_intensity : hint_range(0.0, 2.5) = 0.65;
uniform float alert_level : hint_range(0.0, 1.0) = 0.0;

void fragment() {
	float ndv = clamp(1.0 - max(dot(NORMAL, VIEW), 0.0), 0.0, 1.0);
	float fresnel = pow(max(ndv, 0.0001), rim_power);
	float pulse = 0.82 + 0.18 * sin(TIME * (2.4 + alert_level * 6.5));
	float rim = fresnel * (rim_intensity + alert_level * 0.95) * pulse;
	ALBEDO = core_color.rgb;
	ROUGHNESS = 0.92;
	METALLIC = 0.05;
	EMISSION = rim_color.rgb * rim;
}
