class_name UIThemeFactory
extends RefCounted
## Tema de la interfaz: Shippori Mincho para títulos y cuaderno, Noto Sans para lo demás (OFL 1.1).

const FONT_BODY: Font = preload("res://assets/fonts/NotoSans-Variable.ttf")
const FONT_DISPLAY_BOLD: Font = preload("res://assets/fonts/ShipporiMincho-Bold.ttf")
const FONT_DISPLAY_MED: Font = preload("res://assets/fonts/ShipporiMincho-Medium.ttf")

static var _font_locale: String = ""

static func display_font() -> Font:
	return FONT_DISPLAY_BOLD

static func serif_body_font() -> Font:
	return FONT_DISPLAY_MED

static func body_font() -> Font:
	return FONT_BODY

## Las letras del juego no traen todos los caracteres chinos y coreanos: se completan con las del sistema,
## elegidas por idioma para que cada signo tenga su forma local.
static func _apply_fallbacks() -> void:
	# Los menús comparten las mismas fuentes. No sustituirlas mientras se compone el texto.
	if _font_locale == Localization.current_locale:
		return
	_font_locale = Localization.current_locale
	var sans: Dictionary = {
		"zh_CN": ["Microsoft YaHei UI", "PingFang SC", "Noto Sans CJK SC"],
		"ko": ["Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans CJK KR"],
	}
	var fallback: Array[Font] = []
	if sans.has(Localization.current_locale):
		var system := SystemFont.new()
		system.font_names = PackedStringArray(sans[Localization.current_locale] as Array)
		fallback.append(system)
	for font: Font in [FONT_BODY, FONT_DISPLAY_BOLD, FONT_DISPLAY_MED]:
		font.fallbacks = fallback
	# Shippori incluye el japonés y no depende de la instalación de Windows.
	if Localization.current_locale == "ja":
		var japanese: Array[Font] = [FONT_DISPLAY_MED]
		var body := body_font()
		body.fallbacks = japanese

static func create_theme() -> Theme:
	_apply_fallbacks()
	if not EventBus.settings_changed.is_connected(_apply_fallbacks):
		EventBus.settings_changed.connect(_apply_fallbacks)
	var t := Theme.new()
	t.default_font = FONT_BODY
	t.default_font_size = 16

	var bg_normal := _stylebox(Color(0.07, 0.10, 0.17, 0.80), Color(0.84, 0.78, 0.66, 0.30), 1, 6, 22, 12)
	var bg_hover := _stylebox(Color(0.13, 0.18, 0.28, 0.94), Color(0.96, 0.74, 0.40, 0.88), 2, 6, 22, 12)
	var bg_pressed := _stylebox(Color(0.68, 0.20, 0.14, 0.96), Color(0.99, 0.90, 0.76, 0.96), 2, 6, 22, 12)
	var bg_focus := _stylebox(Color(0.15, 0.21, 0.33, 0.95), Color(1.0, 0.80, 0.44, 1.0), 2, 6, 22, 12)
	var bg_disabled := _stylebox(Color(0.08, 0.10, 0.15, 0.42), Color(0.60, 0.58, 0.54, 0.20), 1, 6, 22, 12)

	var panel_sb := _stylebox(Color(0.05, 0.08, 0.14, 0.82), Color(0.86, 0.78, 0.64, 0.28), 1, 10, 26, 22)
	var hud_sb := _stylebox(Color(0.05, 0.08, 0.15, 0.72), Color(0.84, 0.78, 0.66, 0.22), 1, 6, 16, 8)
	var diary_sb := _stylebox(Color(0.94, 0.90, 0.81, 0.98), Color(0.42, 0.31, 0.20, 0.68), 2, 6, 32, 26)
	var subtitle_sb := _stylebox(Color(0.04, 0.06, 0.12, 0.80), Color(0.88, 0.80, 0.64, 0.22), 1, 6, 22, 10)

	# Buttons
	t.set_font("font", "Button", FONT_BODY)
	t.set_font_size("font_size", "Button", 17)
	t.set_stylebox("normal", "Button", bg_normal)
	t.set_stylebox("hover", "Button", bg_hover)
	t.set_stylebox("pressed", "Button", bg_pressed)
	t.set_stylebox("focus", "Button", bg_focus)
	t.set_stylebox("disabled", "Button", bg_disabled)
	t.set_color("font_color", "Button", Color(0.96, 0.93, 0.88, 1.0))
	t.set_color("font_hover_color", "Button", Color(1.0, 0.96, 0.84, 1.0))
	t.set_color("font_focus_color", "Button", Color(1.0, 0.90, 0.68, 1.0))
	t.set_color("font_disabled_color", "Button", Color(0.84, 0.80, 0.74, 0.78))

	# Panels
	t.set_stylebox("panel", "PanelContainer", panel_sb)
	t.set_type_variation("HudPanel", "PanelContainer")
	t.set_stylebox("panel", "HudPanel", hud_sb)
	t.set_type_variation("SubtitlePanel", "PanelContainer")
	t.set_stylebox("panel", "SubtitlePanel", subtitle_sb)
	t.set_type_variation("DiaryPanel", "PanelContainer")
	t.set_stylebox("panel", "DiaryPanel", diary_sb)

	# Labels
	t.set_font("font", "Label", FONT_BODY)
	t.set_font_size("font_size", "Label", 16)
	t.set_color("font_color", "Label", Color(0.96, 0.93, 0.88, 1.0))
	t.set_color("font_shadow_color", "Label", Color(0.02, 0.03, 0.06, 0.55))
	t.set_constant("shadow_offset_x", "Label", 0)
	t.set_constant("shadow_offset_y", "Label", 1)

	# CheckButton & HSlider
	t.set_font("font", "CheckButton", FONT_BODY)
	t.set_font_size("font_size", "CheckButton", 15)
	t.set_color("font_color", "CheckButton", Color(0.94, 0.91, 0.85, 1.0))
	t.set_color("font_hover_color", "CheckButton", Color(1.0, 0.94, 0.80, 1.0))
	t.set_stylebox("focus", "CheckButton", _stylebox(Color.TRANSPARENT, Color(1.0, 0.80, 0.44, 1.0), 2, 6, 6, 4))
	return t

## Caja de los subtítulos: 0 sin fondo, 1 suave, 2 opaco.
static func subtitle_box(background: int) -> StyleBox:
	var box := _stylebox(Color(0.04, 0.06, 0.12, 0.80), Color(0.88, 0.80, 0.64, 0.22), 1, 6, 22, 10)
	if background == 0:
		box.bg_color = Color.TRANSPARENT
		box.set_border_width_all(0)
		box.shadow_size = 0
	elif background >= 2:
		box.bg_color = Color(0.015, 0.02, 0.045, 0.98)
	return box

static func _stylebox(fill: Color, border: Color, border_w: int, radius: int, pad_x: int, pad_y: int) -> StyleBoxFlat:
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
	sb.content_margin_left = pad_x
	sb.content_margin_right = pad_x
	sb.content_margin_top = pad_y
	sb.content_margin_bottom = pad_y
	sb.shadow_color = Color(0.01, 0.02, 0.05, 0.28)
	sb.shadow_size = 8
	sb.shadow_offset = Vector2(0, 3)
	return sb
