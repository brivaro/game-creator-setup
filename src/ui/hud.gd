extends CanvasLayer
## Diegetic Two-Page Illustrated Field Diary UI (Tab / Y).
## Features unique vector watercolor/ink coastal sketches per page (DiarySketch),
## clickable chapter tabs (1-5), smooth animated page flips with Foley paper SFX,
## and keyboard/gamepad navigation (Q/E, Left/Right, buttons).

@onready var root_control: Control = $Root
@onready var reticle: Label = $Root/Reticle
@onready var prompt_label: Label = $Root/PromptLabel
@onready var status_label: Label = $Root/StatusPanel/StatusLabel
@onready var chapter_label: Label = $Root/ChapterLabel
@onready var subtitle_panel: PanelContainer = $Root/SubtitlePanel
@onready var subtitle_label: Label = $Root/SubtitlePanel/SubtitleLabel
@onready var clue_label: Label = $Root/ClueToast
@onready var stealth_vignette: ColorRect = $Root/StealthVignette
@onready var diary_panel: PanelContainer = $Root/DiaryPanel
@onready var spread: HBoxContainer = $Root/DiaryPanel/BookOuter/Spread
@onready var diary_title: Label = $Root/DiaryPanel/BookOuter/Spread/LeftPage/LeftCol/DiaryTitle
@onready var sketch_canvas: DiarySketch = $Root/DiaryPanel/BookOuter/Spread/LeftPage/LeftCol/SketchCanvas
@onready var left_caption: Label = $Root/DiaryPanel/BookOuter/Spread/LeftPage/LeftCol/LeftCaption
@onready var page_stamp: Label = $Root/DiaryPanel/BookOuter/Spread/RightPage/RightCol/PageStamp
@onready var diary_body: Label = $Root/DiaryPanel/BookOuter/Spread/RightPage/RightCol/DiaryBody
@onready var tabs_row: HBoxContainer = $Root/DiaryPanel/BookOuter/Spread/RightPage/RightCol/TabsRow
@onready var diary_counter: Label = $Root/DiaryPanel/BookOuter/NavRow/PageCounter
@onready var diary_prev_btn: Button = $Root/DiaryPanel/BookOuter/NavRow/PrevBtn
@onready var diary_next_btn: Button = $Root/DiaryPanel/BookOuter/NavRow/NextBtn
@onready var diary_close_btn: Button = $Root/DiaryPanel/BookOuter/NavRow/CloseBtn
@onready var finale_panel: PanelContainer = $Root/FinalePanel
@onready var finale_title: Label = $Root/FinalePanel/VBox/FinaleTitle
@onready var finale_body: Label = $Root/FinalePanel/VBox/FinaleBody
@onready var finale_replay_btn: Button = $Root/FinalePanel/VBox/ReplayBtn

const PAGE_STAMPS: Array[String] = [
	"CH.01  ·  SHIOKAZE",
	"CH.02  ·  UMISHIMA",
	"CH.03  ·  FURIN ALLEY",
	"CH.04  ·  CEDAR SHRINE",
	"CH.05  ·  SHIMONADA",
]

var _diary_page: int = 0
var _sub_timer: float = 0.0
var _clue_timer: float = 0.0
var _current_prompt_key: String = ""
var _current_action_key: String = ""
var _current_chapter_title: String = "chapter.1.title"
var _last_alert: float = 0.0
var _flip_tween: Tween
var _tab_buttons: Array[Button] = []

func _ready() -> void:
	root_control.theme = UIThemeFactory.create_theme()
	diary_panel.visible = false
	finale_panel.visible = false
	subtitle_panel.visible = false
	clue_label.visible = false
	prompt_label.visible = false

	subtitle_panel.theme_type_variation = &"SubtitlePanel"
	$Root/StatusPanel.theme_type_variation = &"HudPanel"
	chapter_label.add_theme_font_override("font", UIThemeFactory.display_font())
	chapter_label.add_theme_font_size_override("font_size", 20)
	diary_title.add_theme_font_override("font", UIThemeFactory.display_font())
	diary_title.add_theme_font_size_override("font_size", 25)
	diary_body.add_theme_font_override("font", UIThemeFactory.serif_body_font())
	diary_body.add_theme_font_size_override("font_size", 18)
	left_caption.add_theme_font_override("font", UIThemeFactory.serif_body_font())
	finale_title.add_theme_font_override("font", UIThemeFactory.display_font())
	finale_title.add_theme_font_size_override("font_size", 34)
	finale_body.add_theme_font_override("font", UIThemeFactory.serif_body_font())
	finale_body.add_theme_font_size_override("font_size", 18)
	for btn: Button in [diary_prev_btn, diary_next_btn, diary_close_btn, finale_replay_btn]:
		btn.mouse_entered.connect(AudioManager.play_ui_hover)

	_build_page_tabs()

	diary_prev_btn.pressed.connect(func() -> void: _go_to_page(_diary_page - 1))
	diary_next_btn.pressed.connect(func() -> void: _go_to_page(_diary_page + 1))
	diary_close_btn.pressed.connect(_close_diary)
	finale_replay_btn.pressed.connect(func() -> void:
		AudioManager.play_ui_click()
		SceneFlow.go_to_new_game()
	)

	EventBus.interact_prompt_changed.connect(_on_prompt_changed)
	EventBus.vo_line_requested.connect(_on_vo_requested)
	EventBus.clue_discovered.connect(_on_clue_discovered)
	EventBus.chapter_changed.connect(_on_chapter_changed)
	EventBus.diary_toggled.connect(_on_diary_toggled)
	EventBus.lantern_toggled.connect(func(_on: bool) -> void: _update_status())
	EventBus.crouch_changed.connect(func(_c: bool) -> void: _update_status())
	EventBus.hide_state_changed.connect(func(_h: bool) -> void: _update_status())
	EventBus.threat_alert_changed.connect(_on_alert_changed)
	EventBus.game_completed.connect(_on_game_completed)
	EventBus.settings_changed.connect(_refresh_all)

	_update_status()
	_refresh_diary()

func _build_page_tabs() -> void:
	for i in 5:
		var tb := Button.new()
		tb.text = str(i + 1)
		tb.custom_minimum_size = Vector2(36, 32)
		var idx: int = i
		tb.pressed.connect(func() -> void: _go_to_page(idx))
		tb.mouse_entered.connect(AudioManager.play_ui_hover)
		tabs_row.add_child(tb)
		_tab_buttons.append(tb)

func _process(delta: float) -> void:
	if _sub_timer > 0.0:
		_sub_timer -= delta
		if _sub_timer <= 0.0:
			subtitle_panel.visible = false
	if _clue_timer > 0.0:
		_clue_timer -= delta
		if _clue_timer <= 0.0:
			clue_label.visible = false

func _unhandled_input(event: InputEvent) -> void:
	if not GameState.diary_open:
		return
	if event.is_action_pressed("diary_prev") or event.is_action_pressed("lean_left"):
		_go_to_page(_diary_page - 1)
	elif event.is_action_pressed("diary_next") or event.is_action_pressed("lean_right"):
		_go_to_page(_diary_page + 1)

func _on_prompt_changed(prompt_key: String, action_key: String) -> void:
	_current_prompt_key = prompt_key
	_current_action_key = action_key
	if prompt_key.is_empty():
		prompt_label.visible = false
		reticle.modulate = Color(1.0, 1.0, 1.0, 0.55)
	else:
		var action_text: String = Localization.tr_key(action_key)
		prompt_label.text = Localization.tr_key(prompt_key, {"action": action_text})
		prompt_label.visible = true
		reticle.modulate = Color(1.0, 0.84, 0.42, 1.0) if not GameState.high_contrast_hints else Color(1.0, 1.0, 0.2, 1.0)

func _on_vo_requested(speaker_key: String, text_key: String, duration_sec: float) -> void:
	if not GameState.subtitles_enabled:
		return
	subtitle_label.text = "[%s] %s" % [Localization.tr_key(speaker_key), Localization.tr_key(text_key)]
	subtitle_panel.visible = true
	_sub_timer = maxf(duration_sec, 2.0)

func _on_clue_discovered(_clue_id: String, text_key: String) -> void:
	var cur: int = GameState.sanctuary_lanterns_lit if text_key == "clue.sanctuary_lantern" else GameState.furin_step
	clue_label.text = Localization.tr_key(text_key, {"cur": cur})
	clue_label.visible = true
	_clue_timer = 3.8

func _on_chapter_changed(chapter_index: int, title_key: String) -> void:
	_current_chapter_title = title_key
	chapter_label.text = "%s — %s" % [Localization.tr_key("ui.hud.chapter_prefix", {"n": chapter_index}), Localization.tr_key(title_key)]
	_refresh_diary()

func _on_diary_toggled(is_open: bool) -> void:
	diary_panel.visible = is_open
	if is_open:
		_diary_page = clampi(_diary_page, 0, maxi(0, GameState.unlocked_diary_pages - 1))
		_refresh_diary()
		diary_panel.modulate.a = 0.0
		diary_panel.scale = Vector2(0.96, 0.96)
		diary_panel.pivot_offset = diary_panel.size * 0.5
		var tw := create_tween()
		tw.set_parallel(true).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_CUBIC)
		tw.tween_property(diary_panel, "modulate:a", 1.0, 0.18)
		tw.tween_property(diary_panel, "scale", Vector2.ONE, 0.18)
		diary_close_btn.grab_focus()

func _go_to_page(target_idx: int) -> void:
	var total: int = maxi(1, GameState.unlocked_diary_pages)
	var target: int = clampi(target_idx, 0, total - 1)
	if target == _diary_page:
		return
	var dir_x: float = 20.0 if target > _diary_page else -20.0
	_diary_page = target
	AudioManager.play_paper()
	if _flip_tween and _flip_tween.is_valid():
		_flip_tween.kill()
	_flip_tween = create_tween()
	_flip_tween.set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_CUBIC)
	spread.modulate.a = 0.30
	spread.position.x = dir_x
	_refresh_diary()
	_flip_tween.set_parallel(true)
	_flip_tween.tween_property(spread, "modulate:a", 1.0, 0.18)
	_flip_tween.tween_property(spread, "position:x", 0.0, 0.22)

func _close_diary() -> void:
	GameState.diary_open = false
	Engine.time_scale = 1.0
	EventBus.diary_toggled.emit(false)
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED

func _refresh_diary() -> void:
	var total: int = maxi(1, GameState.unlocked_diary_pages)
	var page_num: int = _diary_page + 1
	diary_title.text = Localization.tr_key("journal.p%d.title" % page_num)
	diary_body.text = Localization.tr_key("journal.p%d.body" % page_num)
	diary_counter.text = Localization.tr_key("ui.diary.page_counter", {"cur": page_num, "total": total})
	diary_prev_btn.text = Localization.tr_key("ui.diary.prev")
	diary_next_btn.text = Localization.tr_key("ui.diary.next")
	diary_close_btn.text = Localization.tr_key("ui.diary.close")
	diary_prev_btn.disabled = _diary_page <= 0
	diary_next_btn.disabled = _diary_page >= total - 1
	if sketch_canvas:
		sketch_canvas.page_index = _diary_page
	page_stamp.text = PAGE_STAMPS[clampi(_diary_page, 0, PAGE_STAMPS.size() - 1)]
	left_caption.text = "%s  ·  %d / %d" % [Localization.tr_key("ui.diary.title"), page_num, total]
	for i in _tab_buttons.size():
		var tb := _tab_buttons[i]
		tb.disabled = (i >= total)
		tb.modulate = Color(1.0, 0.85, 0.55, 1.0) if i == _diary_page else Color(1.0, 1.0, 1.0, 0.82 if i < total else 0.35)

func _update_status() -> void:
	var parts: PackedStringArray = PackedStringArray()
	parts.append(Localization.tr_key("ui.hud.lantern_on" if GameState.lantern_on else "ui.hud.lantern_off"))
	if GameState.is_hidden:
		parts.append(Localization.tr_key("ui.hud.hidden"))
	parts.append(Localization.tr_key("ui.hud.diary_hint"))
	if _last_alert >= Tuning.anomaly_suspect_threshold:
		parts.append(Localization.tr_key("ui.hud.stealth_alert"))
	status_label.text = "  |  ".join(parts)

func _on_alert_changed(alert_level: float, _state_name: String) -> void:
	_last_alert = alert_level
	stealth_vignette.color = Color(0.06, 0.32, 0.34, clampf(alert_level * 0.42, 0.0, 0.42))
	_update_status()

func _on_game_completed() -> void:
	GameState.player_in_gameplay = false
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	finale_title.text = Localization.tr_key("ui.finale.title")
	finale_body.text = Localization.tr_key("ui.finale.body")
	finale_replay_btn.text = Localization.tr_key("ui.finale.replay")
	finale_panel.visible = true
	finale_replay_btn.grab_focus()

func _refresh_all() -> void:
	_update_status()
	_refresh_diary()
	_on_prompt_changed(_current_prompt_key, _current_action_key)
	_on_chapter_changed(GameState.current_chapter, _current_chapter_title)
