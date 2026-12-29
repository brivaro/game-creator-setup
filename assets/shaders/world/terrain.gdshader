shader_type spatial;
render_mode diffuse_burley, specular_schlick_ggx;

// Terreno: mezcla por altura entre hierba, tierra, roca, arena y grava.
// COLOR = pesos (hierba, tierra, roca, arena). UV2.x = grava. UV2.y = oclusión cocida.

uniform sampler2D tex_grass : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D tex_soil : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D tex_rock : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D tex_sand : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D tex_gravel : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D nrm_grass : hint_normal, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D nrm_soil : hint_normal, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D nrm_rock : hint_normal, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D tex_noise : filter_linear_mipmap, repeat_enable;
uniform sampler2D tex_caustics : filter_linear_mipmap, repeat_enable;

uniform vec3 grass_low : source_color = vec3(0.30, 0.47, 0.15);
uniform vec3 grass_high : source_color = vec3(0.53, 0.70, 0.24);
uniform vec3 forest_far : source_color = vec3(0.20, 0.38, 0.16);
uniform vec3 rock_tint : source_color = vec3(0.66, 0.62, 0.55);
uniform vec3 sand_tint : source_color = vec3(1.0, 0.94, 0.80);
uniform float caustic_energy = 1.0;

varying vec3 v_world;
varying vec3 v_normal;

vec3 two_scales(sampler2D t, vec2 p, float far) {
	return mix(texture(t, p).rgb, texture(t, p * 0.17 + vec2(0.37, 0.11)).rgb, far);
}

void vertex() {
	v_world = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	v_normal = normalize((MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz);
}

void fragment() {
	vec2 p = v_world.xz;
	float dist = length(VERTEX);
	float far = 0.35 + 0.5 * smoothstep(8.0, 60.0, dist);
	vec4 macro = texture(tex_noise, p * 0.0065);
	vec4 mid = texture(tex_noise, p * 0.071);

	vec3 grass = two_scales(tex_grass, p * 0.42, far);
	vec3 soil = two_scales(tex_soil, p * 0.45, far);
	vec3 sand = two_scales(tex_sand, p * 0.40, far);
	vec3 gravel = two_scales(tex_gravel, p * 0.55, far * 0.7);
	vec3 side = abs(v_normal);
	side = pow(side, vec3(4.0));
	side /= side.x + side.y + side.z;
	vec3 rock = texture(tex_rock, v_world.zy * 0.19).rgb * side.x + texture(tex_rock, p * 0.19).rgb * side.y + texture(tex_rock, v_world.xy * 0.19).rgb * side.z;

	// Los pesos compiten con el relieve de cada capa: bordes rotos y naturales, sin fundido borroso.
	vec4 w = COLOR;
	float wg = UV2.x;
	float hg = dot(grass, vec3(0.6)) + 0.25 * mid.g;
	float hs = dot(soil, vec3(0.7)) + 0.15 * mid.r;
	float hr = dot(rock, vec3(0.7)) + 0.35 * mid.b;
	float hd = dot(sand, vec3(0.45)) + 0.1;
	float hv = dot(gravel, vec3(0.7)) + 0.2;
	vec4 k = vec4(w.r + hg * step(0.004, w.r), w.g + hs * step(0.004, w.g), w.b + hr * step(0.004, w.b), w.a + hd * step(0.004, w.a));
	float kv = wg + hv * step(0.004, wg);
	float top = max(max(max(k.x, k.y), max(k.z, k.w)), kv) - 0.22;
	k = max(k - top, vec4(0.0));
	kv = max(kv - top, 0.0);
	float sum = k.x + k.y + k.z + k.w + kv;
	k /= sum;
	kv /= sum;

	float gl = dot(grass, vec3(0.33));
	vec3 grass_col = mix(grass_low, grass_high, clamp(macro.r * 0.75 + mid.r * 0.45 - 0.1, 0.0, 1.0)) * (0.62 + gl * 1.15);
	// De lejos la ladera boscosa se lee como masa de copas, no como tierra desnuda.
	vec3 canopy = forest_far * (0.55 + 0.9 * texture(tex_noise, p * 0.028).b) * (0.8 + 0.5 * macro.g);
	canopy = mix(canopy, canopy * vec3(1.35, 1.25, 0.9), smoothstep(0.45, 0.7, mid.r));
	vec3 soil_col = mix(soil * vec3(0.80, 0.77, 0.66), canopy, smoothstep(45.0, 150.0, dist));
	vec3 rock_col = rock * rock_tint * (0.75 + 0.5 * mid.r);
	rock_col = mix(rock_col, grass_col, smoothstep(0.55, 0.75, macro.b + 0.3 * v_normal.y) * 0.45);
	vec3 sand_col = sand * sand_tint * mix(0.62, 1.0, smoothstep(0.05, 0.85, v_world.y + 0.15 * mid.r));
	grass_col = mix(grass_col, canopy * 1.25, smoothstep(140.0, 420.0, dist) * 0.55);
	vec3 col = grass_col * k.x + soil_col * k.y + rock_col * k.z + sand_col * k.w + gravel * vec3(0.90, 0.86, 0.80) * kv;

	float under = smoothstep(0.12, -0.35, v_world.y);
	if (under > 0.0) {
		vec2 q = p * 0.115;
		float a = texture(tex_caustics, q + vec2(TIME * 0.013, TIME * 0.009)).r;
		float b = texture(tex_caustics, q * 1.18 - vec2(TIME * 0.011, -TIME * 0.012) + 0.4).r;
		float reef = smoothstep(0.50, 0.68, texture(tex_noise, p * 0.017).r);
		col = mix(col, col * vec3(0.28, 0.40, 0.36), reef * 0.75 * smoothstep(-0.8, -2.0, v_world.y));
		col *= 1.0 + min(a, b) * 6.0 * under * caustic_energy * smoothstep(-9.0, -1.0, v_world.y) * (1.0 - smoothstep(30.0, 140.0, dist));
	}

	vec3 n1 = texture(nrm_grass, p * 0.42).xyz * 2.0 - 1.0;
	vec3 n2 = texture(nrm_soil, p * 0.45).xyz * 2.0 - 1.0;
	vec3 n3 = texture(nrm_rock, p * 0.19 + v_world.y * 0.13).xyz * 2.0 - 1.0;
	vec2 nn = (n1.xy * k.x * 0.7 + n2.xy * (k.y + kv) * 1.1 + n3.xy * k.z * 1.8 + n1.xy * k.w * 0.25) * (1.0 - 0.75 * smoothstep(15.0, 90.0, dist));
	vec3 wn = normalize(v_normal + vec3(nn.x, 0.0, -nn.y));

	ALBEDO = col * UV2.y;
	NORMAL = normalize((VIEW_MATRIX * vec4(wn, 0.0)).xyz);
	ROUGHNESS = mix(0.95, 0.55, k.w * smoothstep(0.55, 0.0, v_world.y));
	SPECULAR = 0.25;
	AO = UV2.y;
}
