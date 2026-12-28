extends Control
## Main Menu with keyboard/gamepad focus, SaveSystem Continue detection, and cohesive coastal theme.

@onready var title_lbl: Label = %TitleLabel
@onready var subtitle_lbl: Label = %SubtitleLabel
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

	# Editorial OFL Display typography (Shippori Mincho)
	title_lbl.add_theme_font_override("font", UIThemeFactory.display_font())
	title_lbl.add_theme_font_size_override("font_size", 46)
	title_lbl.add_theme_color_override("font_color", Color(0.99, 0.96, 0.90, 1.0))
	subtitle_lbl.add_theme_font_override("font", UIThemeFactory.serif_body_font())
	subtitle_lbl.add_theme_font_size_override("font_size", 17)
	for btn: Button in [new_game_btn, continue_btn, settings_btn, quit_btn]:
		btn.mouse_entered.connect(AudioManager.play_ui_hover)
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
