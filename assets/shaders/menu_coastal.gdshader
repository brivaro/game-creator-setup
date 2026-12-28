shader_type canvas_item;

// Shinkai-inspired animated midday coastal sky & turquoise sea backdrop for MainMenu.
// Uses C-infinity smooth layered trigonometric cumulus noise (zero grid/cell seams on D3D12).

uniform float drift_speed = 0.018;

float trig_fbm(vec2 p, float t) {
	float v = 0.0;
	v += sin(p.x * 1.10 + t * 0.60 + cos(p.y * 0.90 - t * 0.25)) * 0.34;
	v += cos(p.x * 2.05 - p.y * 1.45 + t * 0.85) * 0.24;
	v += sin(p.x * 3.40 + p.y * 2.65 - t * 0.55) * 0.16;
	v += cos(p.x * 5.80 - p.y * 4.20 + t * 1.10) * 0.10;
	return v * 0.5 + 0.5;
}

void fragment() {
	vec2 uv = UV;
	float horizon_y = 0.62;
	float t = TIME * drift_speed;
	vec3 col;

	if (uv.y < horizon_y) {
		float ty = clamp(uv.y / horizon_y, 0.0, 1.0);
		vec3 sky_top = vec3(0.06, 0.34, 0.78);
		vec3 sky_mid = vec3(0.28, 0.64, 0.94);
		vec3 sky_hor = vec3(0.76, 0.91, 0.99);
		col = mix(sky_top, sky_mid, smoothstep(0.0, 0.68, ty));
		col = mix(col, sky_hor, smoothstep(0.55, 1.0, ty));

		// Soft drifting summer cumulus clouds (zero grid artifacts)
		vec2 cuv = vec2(uv.x * 4.4 + t * 2.2, uv.y * 3.2);
		float n = trig_fbm(cuv, t * 4.0);
		float billow = trig_fbm(cuv * 1.65 + vec2(3.1, -1.7), t * 3.0);
		float cloud_density = n * 0.68 + billow * 0.32;
		float cloud_mask = smoothstep(0.52, 0.74, cloud_density) * smoothstep(0.06, 0.26, ty) * (1.0 - smoothstep(0.84, 1.0, ty));
		vec3 c_lit = vec3(1.0, 0.98, 0.94);
		vec3 c_shade = vec3(0.68, 0.83, 0.96);
		col = mix(col, mix(c_shade, c_lit, smoothstep(0.42, 0.82, cloud_density)), cloud_mask * 0.88);

		// Subtle warm summer sun bloom on right side
		float sun_d = length((uv - vec2(0.78, 0.44)) * vec2(1.78, 1.0));
		col += vec3(1.0, 0.92, 0.72) * (exp(-sun_d * 5.0) * 0.38 + exp(-sun_d * 18.0) * 0.55);

		// Distant white coastal bridge silhouette on horizon
		float bridge = step(horizon_y - 0.016, uv.y) * step(uv.y, horizon_y - 0.007) * step(0.44, uv.x);
		col = mix(col, vec3(0.95, 0.96, 0.97), bridge * 0.82);
	} else {
		float wt = clamp((uv.y - horizon_y) / (1.0 - horizon_y), 0.0, 1.0);
		vec3 sea_far = vec3(0.16, 0.62, 0.78);
		vec3 sea_near = vec3(0.04, 0.24, 0.48);
		col = mix(sea_far, sea_near, pow(max(wt, 0.0001), 0.75));

		// Smooth shimmering wave streaks and sun reflection path
		float rip = trig_fbm(vec2(uv.x * 16.0 + TIME * 0.16, uv.y * 55.0 - TIME * 0.10), TIME * 0.4);
		float sun_x = exp(-abs(uv.x - 0.78) * mix(16.0, 4.5, wt));
		col += vec3(0.96, 0.98, 1.0) * smoothstep(0.58, 0.86, rip) * (0.07 + sun_x * 0.48);
	}

	// Subtle bottom vignette for grounded UI readability
	col *= mix(1.0, 0.82, smoothstep(0.55, 1.0, uv.y));
	COLOR = vec4(col, 1.0);
}
