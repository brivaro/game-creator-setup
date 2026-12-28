extends CanvasLayer
## Pause menu with Resume, Restart Checkpoint, Settings, and Main Menu.

@onready var root_control: Control = $Root
@onready var card: Control = $Root/Card
@onready var title_lbl: Label = $Root/Card/Panel/VBox/TitleLabel
@onready var resume_btn: Button = $Root/Card/Panel/VBox/ResumeBtn
@onready var restart_btn: Button = $Root/Card/Panel/VBox/RestartBtn
@onready var settings_btn: Button = $Root/Card/Panel/VBox/SettingsBtn
@onready var main_menu_btn: Button = $Root/Card/Panel/VBox/MainMenuBtn

var _settings_panel: SettingsPanel

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	root_control.theme = UIThemeFactory.create_theme()
	root_control.visible = false
	title_lbl.add_theme_font_override("font", UIThemeFactory.display_font())
	title_lbl.add_theme_font_size_override("font_size", 30)
	for btn: Button in [resume_btn, restart_btn, settings_btn, main_menu_btn]:
		btn.mouse_entered.connect(AudioManager.play_ui_hover)
		btn.focus_entered.connect(AudioManager.play_ui_hover)

	_settings_panel = SettingsPanel.new()
	_settings_panel.visible = false
	_settings_panel.closed.connect(func() -> void:
		_settings_panel.visible = false
		card.visible = true
		settings_btn.grab_focus()
	)
	root_control.add_child(_settings_panel)
	_settings_panel.set_anchors_and_offsets_preset(Control.PRESET_CENTER)

	resume_btn.pressed.connect(func() -> void:
		AudioManager.play_ui_click()
		if get_parent() and get_parent().has_method("_toggle_pause"):
			get_parent().call("_toggle_pause")
	)
	restart_btn.pressed.connect(func() -> void:
		AudioManager.play_ui_click()
		if get_parent() and get_parent().has_method("restart_checkpoint"):
			get_parent().call("restart_checkpoint")
	)
	settings_btn.pressed.connect(func() -> void:
		AudioManager.play_ui_click()
		card.visible = false
		_settings_panel.visible = true
		_settings_panel.focus_first()
	)
	main_menu_btn.pressed.connect(func() -> void:
		AudioManager.play_ui_click()
		SceneFlow.go_to_main_menu()
	)
	EventBus.settings_changed.connect(_refresh_labels)
	_refresh_labels()

func set_open(open: bool) -> void:
	root_control.visible = open
	card.visible = open
	if _settings_panel:
		_settings_panel.visible = false
	if open:
		_refresh_labels()
		resume_btn.grab_focus()

func _refresh_labels() -> void:
	title_lbl.text = Localization.tr_key("ui.pause.title")
	resume_btn.text = Localization.tr_key("ui.pause.resume")
	restart_btn.text = Localization.tr_key("ui.pause.restart_cp")
	settings_btn.text = Localization.tr_key("ui.pause.settings")
	main_menu_btn.text = Localization.tr_key("ui.pause.main_menu")
