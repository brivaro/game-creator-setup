shader_type sky;

// Cielo de verano: degradado, cúmulos con luz en vivo, cirros, sol, luna y estrellas.
// cumulus.png: R = cobertura, GB = normal, A = oclusión.

uniform sampler2D tex_cumulus : filter_linear_mipmap, repeat_enable;
uniform sampler2D tex_noise : filter_linear_mipmap, repeat_enable;
uniform vec3 zenith : source_color = vec3(0.05, 0.27, 0.74);
uniform vec3 middle : source_color = vec3(0.20, 0.52, 0.90);
uniform vec3 horizon : source_color = vec3(0.66, 0.86, 0.96);
uniform vec3 ground : source_color = vec3(0.30, 0.45, 0.52);
uniform vec3 cloud_light : source_color = vec3(1.0, 0.99, 0.96);
uniform vec3 cloud_shade : source_color = vec3(0.56, 0.68, 0.86);
uniform vec3 sun_color : source_color = vec3(1.0, 0.95, 0.84);
uniform vec3 sun_dir = vec3(0.3, 0.8, 0.5);
uniform vec3 moon_dir = vec3(-0.4, 0.6, 0.3);
uniform vec3 moon_tint : source_color = vec3(0.95, 0.97, 1.0);
uniform float moon_size = 1.0;
uniform float sun_disc = 1.0;
uniform float stars = 0.0;
uniform float cloud_cover = 1.0;
uniform float cirrus = 0.35;
// Techo de nubes de lluvia, de 0 a 1.
uniform float overcast = 0.0;

float star_hash(vec3 p) {
	p = fract(p * 0.1031);
	p += dot(p, p.zyx + 31.32);
	return fract((p.x + p.y) * p.z);
}

void sky() {
	vec3 dir = normalize(EYEDIR);
	float up = max(dir.y, 0.0);
	vec3 col = mix(horizon, middle, smoothstep(0.0, 0.30, up));
	col = mix(col, zenith, smoothstep(0.18, 0.85, up));
	col = mix(col, ground, smoothstep(0.0, -0.12, dir.y));

	float sd = max(dot(dir, sun_dir), 0.0);
	col += sun_color * (0.22 * pow(sd, 6.0) + 0.55 * pow(sd, 90.0)) * sun_disc;
	col += sun_color * smoothstep(0.99945, 0.99975, sd) * 14.0 * sun_disc;

	if (stars > 0.01 && dir.y > 0.0) {
		vec3 q = dir * 170.0;
		vec3 c = floor(q);
		float h = star_hash(c);
		float s = step(0.9935, h) * (1.0 - smoothstep(0.05, 0.42, length(fract(q) - 0.5)));
		col += vec3(0.86, 0.92, 1.0) * s * stars * (0.5 + 0.9 * star_hash(c + 7.0)) * smoothstep(0.02, 0.25, dir.y);
		float md = max(dot(dir, moon_dir), 0.0);
		float k = moon_size * moon_size;
		float body = smoothstep(1.0 - 0.00032 * k, 1.0 - 0.00025 * k, md);
		// Una luna grande enseña sus mares; la pequeña es un disco liso.
		float seas = texture(tex_noise, dir.xy * 6.0 / moon_size + dir.z * 2.0).r;
		float face = mix(1.0, 0.62 + 0.55 * smoothstep(0.25, 0.75, seas), clamp(moon_size - 1.0, 0.0, 1.0));
		float seen = clamp(stars + moon_size - 1.0, 0.0, 1.0);
		col = mix(col, moon_tint * face * mix(2.6, 1.15, clamp(moon_size - 1.0, 0.0, 1.0)), body * seen);
		col += moon_tint * (0.10 * pow(md, 40.0) + 0.05 * pow(md, 6.0)) * seen * (1.0 + 0.5 * (moon_size - 1.0));
	}

	if (dir.y > 0.0) {
		vec2 cuv = dir.xz / (dir.y + 0.22);
		float ci = texture(tex_noise, cuv * vec2(0.055, 0.17) + vec2(TIME * 0.0004, 0.0)).r * texture(tex_noise, cuv * vec2(0.23, 0.42)).r;
		col = mix(col, mix(cloud_shade, cloud_light, 0.75), smoothstep(0.24, 0.62, ci) * cirrus * smoothstep(0.08, 0.35, dir.y));
	}

	float el = degrees(asin(clamp(dir.y, -1.0, 1.0)));
	if (el > -1.0 && el < 61.0) {
		float az = atan(dir.x, -dir.z);
		vec2 uv = vec2(az / TAU + TIME * 0.00006, 1.0 - el / 61.875);
		vec2 fray = textureLod(tex_noise, vec2(az * 1.9, el * 0.031), 0.0).rg - 0.5;
		vec4 c = textureLod(tex_cumulus, uv + fray * vec2(0.0014, 0.0075), 0.0);
		vec2 cn = c.gb * 2.0 - 1.0;
		vec3 right = vec3(cos(az), 0.0, sin(az));
		vec3 n = normalize(right * cn.x + vec3(0.0, cn.y, 0.0) - dir * sqrt(max(1.0 - dot(cn, cn), 0.02)));
		float lit = clamp(dot(n, sun_dir) * 0.62 + 0.46, 0.0, 1.0);
		lit = lit * mix(0.45, 1.0, c.a) + 0.16 * smoothstep(2.0, 24.0, el);
		vec3 cc = mix(cloud_shade, cloud_light, smoothstep(0.16, 0.86, lit));
		float edge = c.r * (1.0 - c.r) * 4.0;
		cc += sun_color * (pow(sd, 9.0) * (0.35 + 1.1 * edge)) * sun_disc;
		float cover = smoothstep(0.10, 0.80, c.r) * cloud_cover;
		cc = mix(cc, horizon, smoothstep(9.0, 0.5, el) * 0.62);
		col = mix(col, cc, cover);
	}
	if (overcast > 0.001 && dir.y > -0.02) {
		vec2 q = dir.xz / (max(dir.y, 0.0) + 0.24);
		float o = texture(tex_noise, q * 0.060 + vec2(TIME * 0.0011, 0.0)).r * 0.62 + texture(tex_noise, q * 0.19 - vec2(0.0, TIME * 0.0017)).r * 0.38;
		vec3 lid = mix(cloud_shade, cloud_light, smoothstep(0.30, 0.72, o));
		col = mix(col, mix(horizon, lid, smoothstep(0.0, 0.22, dir.y)), overcast);
	}
	COLOR = col;
}
