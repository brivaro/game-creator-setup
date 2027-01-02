extends CanvasLayer
## Pausa: reanudar, volver al punto guardado, ajustes y menú principal.

@onready var root_control: Control = $Root
@onready var card: Control = $Root/Card
@onready var title_lbl: Label = $Root/Card/Panel/VBox/TitleLabel
@onready var resume_btn: Button = $Root/Card/Panel/VBox/ResumeBtn
@onready var restart_btn: Button = $Root/Card/Panel/VBox/RestartBtn
@onready var settings_btn: Button = $Root/Card/Panel/VBox/SettingsBtn
@onready var main_menu_btn: Button = $Root/Card/Panel/VBox/MainMenuBtn

var _settings_panel: SettingsPanel
var _photo_btn: Button
var _photo: PhotoMode

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	root_control.theme = UIThemeFactory.create_theme()
	root_control.visible = false
	title_lbl.add_theme_font_override("font", UIThemeFactory.display_font())
	title_lbl.add_theme_font_size_override("font_size", 30)
	_photo_btn = Button.new()
	settings_btn.add_sibling(_photo_btn)
	_photo = PhotoMode.new()
	add_child(_photo)
	for btn: Button in [resume_btn, restart_btn, settings_btn, _photo_btn, main_menu_btn]:
		btn.mouse_entered.connect(func() -> void: AudioManager.play_ui("hover"))
		btn.focus_entered.connect(func() -> void: AudioManager.play_ui("hover"))

	resume_btn.pressed.connect(func() -> void:
		AudioManager.play_ui("click")
		get_parent().call("toggle_pause")
	)
	restart_btn.pressed.connect(func() -> void:
		AudioManager.play_ui("click")
		get_parent().call("restart_checkpoint")
	)
	settings_btn.pressed.connect(func() -> void:
		AudioManager.play_ui("click")
		if _settings_panel == null:
			_create_settings()
		card.visible = false
		_settings_panel.visible = true
		_settings_panel.focus_first()
	)
	_photo_btn.pressed.connect(func() -> void:
		AudioManager.play_ui("click")
		root_control.visible = false
		EventBus.photo_mode_changed.emit(true)
		_photo.open()
	)
	_photo.closed.connect(func() -> void:
		EventBus.photo_mode_changed.emit(false)
		Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
		set_open(true)
	)
	main_menu_btn.pressed.connect(func() -> void:
		AudioManager.play_ui("click")
		SceneFlow.reload_world("menu")
	)
	EventBus.settings_changed.connect(_refresh_labels)
	_refresh_labels()

# Se construye al abrirlo para recoger también los cambios hechos antes de jugar.
func _create_settings() -> void:
	_settings_panel = SettingsPanel.new()
	_settings_panel.visible = false
	_settings_panel.closed.connect(func() -> void:
		_settings_panel.visible = false
		card.visible = true
		settings_btn.grab_focus()
	)
	root_control.add_child(_settings_panel)
	_settings_panel.set_anchors_and_offsets_preset(Control.PRESET_CENTER)

## Con la pausa en pantalla, la misma tecla (o «B») devuelve al juego.
func _unhandled_input(event: InputEvent) -> void:
	if not root_control.visible or not card.visible:
		return
	var pad := event as InputEventJoypadButton
	if event.is_action_pressed("pause") or event.is_action_pressed("ui_cancel") or (pad != null and pad.pressed and pad.button_index == JOY_BUTTON_B):
		get_viewport().set_input_as_handled()
		get_parent().call("toggle_pause")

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
	_photo_btn.text = Localization.tr_key("ui.pause.photo")
	main_menu_btn.text = Localization.tr_key("ui.pause.main_menu")
