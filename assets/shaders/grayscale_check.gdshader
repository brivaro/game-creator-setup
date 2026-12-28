shader_type canvas_item;

// Mandatory grayscale value check overlay (toggleable inside F3 Debug Overlay)
// to verify doorway, puzzle, and stealth threat silhouette legibility.

uniform sampler2D screen_tex : hint_screen_texture, filter_linear_mipmap;
uniform float strength : hint_range(0.0, 1.0) = 1.0;

void fragment() {
	vec3 col = texture(screen_tex, SCREEN_UV).rgb;
	float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
	COLOR = vec4(mix(col, vec3(luma), strength), 1.0);
}
