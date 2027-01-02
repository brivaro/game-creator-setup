shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx, alpha_to_coverage;

// Copas: tarjetas de hojas con normales de volumen (redondas), viento por capas y luz a través de la hoja.
// COLOR.rgb = tono y oclusión interior, COLOR.a = cuánto se mueve.

uniform sampler2D tex_leaves : filter_linear_mipmap_anisotropic, repeat_disable;
uniform vec3 leaf_color : source_color = vec3(0.30, 0.52, 0.16);
uniform vec3 leaf_light : source_color = vec3(0.62, 0.80, 0.25);
uniform float wind = 1.0;
uniform float cutoff = 0.42;
// Entre qué metros se ve este nivel de detalle. Fuera de ahí la copa ralea hasta desaparecer, y el otro nivel ocupa su sitio.
instance uniform vec2 lod = vec2(-100.0, 100000.0);

varying vec3 v_world;
varying float v_thin;

void vertex() {
	v_world = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	float away = distance((MODEL_MATRIX * vec4(0.0, 0.0, 0.0, 1.0)).xz, MAIN_CAM_INV_VIEW_MATRIX[3].xyz.xz);
	v_thin = max(1.0 - smoothstep(lod.x - 5.0, lod.x + 2.0, away), smoothstep(lod.y - 2.0, lod.y + 5.0, away));
	VERTEX *= 1.0 - step(0.995, v_thin);
	float g = sin(TIME * 0.9 + v_world.x * 0.09 + v_world.z * 0.07);
	float f = sin(TIME * 3.1 + v_world.x * 1.7 + v_world.y * 1.3 + v_world.z * 1.1);
	VERTEX += vec3(0.10 * g + 0.022 * f, 0.018 * f, 0.07 * g) * COLOR.a * wind;
}

void fragment() {
	vec4 leaf = texture(tex_leaves, UV);
	float big = 0.5 + 0.5 * sin(v_world.x * 0.21 + sin(v_world.z * 0.17) * 2.0);
	vec3 base = mix(leaf_color, leaf_light, clamp(leaf.r * 0.55 - 0.12 + 0.16 * big, 0.0, 1.0));
	ALBEDO = base * COLOR.rgb * (0.66 + 0.5 * leaf.r);
	ALPHA = leaf.a;
	ALPHA_SCISSOR_THRESHOLD = mix(cutoff, 1.01, v_thin);
	ALPHA_ANTIALIASING_EDGE = 0.3;
	ALPHA_TEXTURE_COORDINATE = UV * vec2(1024.0, 512.0);
	ROUGHNESS = 0.78;
	SPECULAR = 0.20;
	BACKLIGHT = leaf_light * 0.42 * COLOR.rgb;
	// Godot invierte la normal en la cara trasera; aquí interesa la del volumen de la copa.
	if (!FRONT_FACING) {
		NORMAL = -NORMAL;
	}
}
