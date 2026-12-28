class_name UIThemeFactory
extends RefCounted
## Programmatic cohesive coastal-dusk Theme (warm paper ivory, deep indigo slate, vermilion accent).
## Zero raw Godot default grey buttons; ready to swap OFL Display + Body fonts in Phase 5.

static func create_theme() -> Theme:
	var t := Theme.new()
	var bg_normal := _stylebox(Color(0.08, 0.11, 0.18, 0.84), Color(0.76, 0.72, 0.64, 0.35), 2, 6)
	var bg_hover := _stylebox(Color(0.14, 0.19, 0.29, 0.94), Color(0.95, 0.72, 0.38, 0.85), 2, 6)
	var bg_pressed := _stylebox(Color(0.68, 0.19, 0.14, 0.95), Color(0.98, 0.88, 0.72, 0.95), 2, 6)
	var bg_focus := _stylebox(Color(0.16, 0.22, 0.34, 0.94), Color(1.0, 0.78, 0.42, 1.0), 3, 6)
	var panel_sb := _stylebox(Color(0.06, 0.08, 0.14, 0.88), Color(0.84, 0.76, 0.62, 0.28), 2, 8)
	var diary_sb := _stylebox(Color(0.93, 0.89, 0.80, 0.97), Color(0.42, 0.32, 0.22, 0.65), 2, 6)

	t.set_stylebox("normal", "Button", bg_normal)
	t.set_stylebox("hover", "Button", bg_hover)
	t.set_stylebox("pressed", "Button", bg_pressed)
	t.set_stylebox("focus", "Button", bg_focus)
	t.set_color("font_color", "Button", Color(0.95, 0.92, 0.86, 1.0))
	t.set_color("font_hover_color", "Button", Color(1.0, 0.95, 0.82, 1.0))
	t.set_color("font_focus_color", "Button", Color(1.0, 0.90, 0.68, 1.0))
	t.set_font_size("font_size", "Button", 18)

	t.set_type_variation("DiaryPanel", "PanelContainer")
	t.set_stylebox("panel", "PanelContainer", panel_sb)
	t.set_stylebox("panel", "DiaryPanel", diary_sb)
	t.set_color("font_color", "Label", Color(0.95, 0.92, 0.86, 1.0))
	t.set_font_size("font_size", "Label", 16)
	return t

static func _stylebox(fill: Color, border: Color, border_w: int, radius: int) -> StyleBoxFlat:
	var sb := StyleBoxFlat.new()
	sb.bg_color = fill
	sb.border_color = border
	sb.border_width_left = border_w
	sb.border_width_right = border_w
	sb.border_width_top = border_w
	sb.border_width_bottom = border_w
	sb.corner_radius_top_left = radius
	sb.corner_radius_top_right = radius
	sb.corner_radius_bottom_left = radius
	sb.corner_radius_bottom_right = radius
	sb.content_margin_left = 18
	sb.content_margin_right = 18
	sb.content_margin_top = 10
	sb.content_margin_bottom = 10
	return sb
