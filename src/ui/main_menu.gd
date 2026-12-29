extends Control
## Spectacular live-3D Turquoise Cove Main Menu inspired by coastal indie key art.
## Asymmetric framing: open luminous bay + Torii + white bridge + passing train on the right,
## bold Shippori Mincho title + clean borderless luminous brush-style buttons on the left.

@onready var title_lbl: Label = %TitleLabel
@onready var subtitle_lbl: Label = %SubtitleLabel
@onready var eyebrow_lbl: Label = %EyebrowLabel
@onready var new_game_btn: Button = %NewGameButton
@onready var continue_btn: Button = %ContinueButton
@onready var settings_btn: Button = %SettingsButton
@onready var quit_btn: Button = %QuitButton
@onready var menu_card: Control = %MenuCard

var _settings_panel: SettingsPanel

func _ready() -> void:
	theme = UIThemeFactory.create_theme()
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	GameState.player_in_gameplay = false

	# Editorial OFL Display typography (large crisp sunlit title with deep coastal shadow)
	title_lbl.add_theme_font_override("font", UIThemeFactory.display_font())
	title_lbl.add_theme_font_size_override("font_size", 74)
	title_lbl.add_theme_color_override("font_color", Color(1.0, 0.99, 0.95, 1.0))
	title_lbl.add_theme_color_override("font_shadow_color", Color(0.02, 0.16, 0.28, 0.72))
	title_lbl.add_theme_constant_override("shadow_offset_x", 0)
	title_lbl.add_theme_constant_override("shadow_offset_y", 5)

	subtitle_lbl.add_theme_font_override("font", UIThemeFactory.serif_body_font())
	subtitle_lbl.add_theme_font_size_override("font_size", 20)
	subtitle_lbl.add_theme_color_override("font_color", Color(0.95, 0.98, 1.0, 0.94))
	subtitle_lbl.add_theme_color_override("font_shadow_color", Color(0.02, 0.14, 0.24, 0.65))
	subtitle_lbl.add_theme_constant_override("shadow_offset_y", 2)

	eyebrow_lbl.add_theme_font_override("font", UIThemeFactory.body_font())
	eyebrow_lbl.add_theme_font_size_override("font_size", 13)

	_apply_menu_button_styles()

	for btn: Button in [new_game_btn, continue_btn, settings_btn, quit_btn]:
		btn.mouse_entered.connect(func() -> void:
			AudioManager.play_ui_hover()
			_pulse_button(btn, 1.03)
		)
		btn.mouse_exited.connect(func() -> void: _pulse_button(btn, 1.0))
		btn.focus_entered.connect(AudioManager.play_ui_hover)

	_settings_panel = SettingsPanel.new()
	_settings_panel.visible = false
	_settings_panel.closed.connect(_close_settings)
	add_child(_settings_panel)
	_settings_panel.set_anchors_and_offsets_preset(Control.PRESET_CENTER)

	new_game_btn.pressed.connect(func() -> void:
		AudioManager.play_ui_click()
		SceneFlow.go_to_new_game()
	)
	continue_btn.pressed.connect(func() -> void:
		AudioManager.play_ui_click()
		SceneFlow.go_to_continue()
	)
	settings_btn.pressed.connect(func() -> void:
		AudioManager.play_ui_click()
		menu_card.visible = false
		_settings_panel.visible = true
		_settings_panel.focus_first()
	)
	quit_btn.pressed.connect(func() -> void:
		AudioManager.play_ui_click()
		get_tree().quit()
	)

	EventBus.settings_changed.connect(_refresh_text)
	_refresh_text()

	continue_btn.visible = SaveSystem.has_save()
	if continue_btn.visible:
		continue_btn.grab_focus()
	else:
		new_game_btn.grab_focus()

func _apply_menu_button_styles() -> void:
	# Clean airy editorial buttons (no heavy dark box cards blocking the turquoise sea!)
	var sb_normal := StyleBoxFlat.new()
	sb_normal.bg_color = Color(0.03, 0.16, 0.26, 0.22)
	sb_normal.border_width_left = 3
	sb_normal.border_color = Color(1.0, 1.0, 1.0, 0.42)
	sb_normal.corner_radius_top_right = 6
	sb_normal.corner_radius_bottom_right = 6
	sb_normal.content_margin_left = 20
	sb_normal.content_margin_right = 24
	sb_normal.content_margin_top = 12
	sb_normal.content_margin_bottom = 12

	var sb_active := StyleBoxFlat.new()
	sb_active.bg_color = Color(1.0, 0.98, 0.92, 0.92)
	sb_active.border_width_left = 5
	sb_active.border_color = Color(0.92, 0.44, 0.18, 1.0)
	sb_active.corner_radius_top_right = 8
	sb_active.corner_radius_bottom_right = 8
	sb_active.content_margin_left = 24
	sb_active.content_margin_right = 28
	sb_active.content_margin_top = 12
	sb_active.content_margin_bottom = 12
	sb_active.shadow_color = Color(0.02, 0.18, 0.28, 0.36)
	sb_active.shadow_size = 12
	sb_active.shadow_offset = Vector2(0, 4)

	var sb_press := sb_active.duplicate() as StyleBoxFlat
	sb_press.bg_color = Color(0.96, 0.80, 0.44, 0.98)

	for btn: Button in [new_game_btn, continue_btn, settings_btn, quit_btn]:
		btn.add_theme_font_override("font", UIThemeFactory.body_font())
		btn.add_theme_font_size_override("font_size", 19)
		btn.add_theme_stylebox_override("normal", sb_normal)
		btn.add_theme_stylebox_override("hover", sb_active)
		btn.add_theme_stylebox_override("focus", sb_active)
		btn.add_theme_stylebox_override("pressed", sb_press)
		btn.add_theme_color_override("font_color", Color(0.98, 0.99, 1.0, 0.96))
		btn.add_theme_color_override("font_hover_color", Color(0.04, 0.18, 0.28, 1.0))
		btn.add_theme_color_override("font_focus_color", Color(0.04, 0.18, 0.28, 1.0))
		btn.add_theme_color_override("font_pressed_color", Color(0.08, 0.12, 0.18, 1.0))

func _pulse_button(btn: Button, target_scale: float) -> void:
	btn.pivot_offset = Vector2(0.0, btn.size.y * 0.5)
	var tw := create_tween()
	tw.set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_CUBIC)
	tw.tween_property(btn, "scale", Vector2(target_scale, target_scale), 0.14)

func _refresh_text() -> void:
	title_lbl.text = Localization.tr_key("ui.title")
	subtitle_lbl.text = Localization.tr_key("ui.subtitle")
	new_game_btn.text = Localization.tr_key("ui.menu.play")
	continue_btn.text = Localization.tr_key("ui.menu.continue")
	settings_btn.text = Localization.tr_key("ui.menu.settings")
	quit_btn.text = Localization.tr_key("ui.menu.quit")

func _close_settings() -> void:
	_settings_panel.visible = false
	menu_card.visible = true
	settings_btn.grab_focus()
