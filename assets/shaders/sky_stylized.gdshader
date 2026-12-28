shader_type sky;

// Shinkai-inspired stylized coastal sky dome with cumulus cloud bands and night stars.
// Driven smoothly by TimeOfDayController across Midday -> Dusk -> Night -> Dawn.

uniform vec4 top_color : source_color = vec4(0.09, 0.36, 0.78, 1.0);
uniform vec4 horizon_color : source_color = vec4(0.62, 0.83, 0.96, 1.0);
uniform vec4 cloud_color : source_color = vec4(1.0, 0.99, 0.96, 1.0);
uniform float cloud_coverage : hint_range(0.0, 1.0) = 0.48;
uniform float star_intensity : hint_range(0.0, 1.5) = 0.0;
uniform float cloud_speed : hint_range(0.0, 0.05) = 0.008;

float hash21(vec2 p) {
	vec3 p3 = fract(vec3(p.xyx) * 0.1031);
	p3 += dot(p3, p3.yzx + 33.33);
	return fract((p3.x + p3.y) * p3.z);
}

float hash31(vec3 p) {
	p = fract(p * 0.1031);
	p += dot(p, p.zyx + 31.32);
	return fract((p.x + p.y) * p.z);
}

float noise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	vec2 u = f * f * (3.0 - 2.0 * f);
	return mix(
		mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
		mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
		u.y
	);
}

float fbm(vec2 p) {
	mat2 rot = mat2(vec2(0.80, -0.60), vec2(0.60, 0.80));
	float v = 0.0;
	float a = 0.5;
	for (int i = 0; i < 4; i++) {
		v += a * noise(p);
		p = rot * p * 2.04 + vec2(17.1, 31.7);
		a *= 0.5;
	}
	return v;
}

void sky() {
	vec3 dir = normalize(EYEDIR);
	float up = clamp(dir.y, 0.0001, 1.0);
	vec3 sky_col = mix(horizon_color.rgb, top_color.rgb, pow(up, 0.52));

	// Subtle ground bounce below horizon
	if (dir.y < 0.0) {
		sky_col = mix(horizon_color.rgb, top_color.rgb * 0.45, clamp(-dir.y * 2.5, 0.0, 1.0));
	}

	// Crisp stylized cumulus cloud bands above horizon
	if (dir.y > 0.02) {
		vec2 cloud_uv = dir.xz / (dir.y + 0.16) * 1.45 + vec2(TIME * cloud_speed, TIME * cloud_speed * 0.4);
		float n = fbm(cloud_uv);
		float mask = smoothstep(1.0 - cloud_coverage, 1.0 - cloud_coverage + 0.24, n);
		mask *= smoothstep(0.02, 0.18, dir.y);
		float shade = smoothstep(0.35, 0.85, n);
		vec3 lit_cloud = mix(horizon_color.rgb * 0.82, cloud_color.rgb, shade);
		sky_col = mix(sky_col, lit_cloud, mask * 0.88);
	}

	// Subtle spherical stars at dusk/night (no planar grid stretching)
	if (star_intensity > 0.01 && dir.y > 0.05) {
		vec3 s_cell = floor(dir * 190.0);
		vec3 s_frac = fract(dir * 190.0) - 0.5;
		float s_pick = step(0.992, hash31(s_cell));
		float s_dot = 1.0 - smoothstep(0.08, 0.34, length(s_frac));
		sky_col += vec3(0.85, 0.92, 1.0) * s_pick * s_dot * star_intensity * smoothstep(0.05, 0.35, dir.y);
	}

	// Soft sun disk glow
	if (LIGHT0_ENABLED) {
		float sun_dot = clamp(dot(dir, LIGHT0_DIRECTION), 0.0001, 1.0);
		sky_col += LIGHT0_COLOR * (pow(sun_dot, 160.0) * 1.4 + pow(sun_dot, 10.0) * 0.16);
	}

	COLOR = sky_col;
}
