extends Node
## Centralized scene transition manager with smooth fade curtain.

const MAIN_MENU_PATH: String = "res://src/ui/main_menu.tscn"
const WORLD_PATH: String = "res://src/world/main.tscn"

var _fade_layer: CanvasLayer
var _fade_rect: ColorRect
var _transitioning: bool = false

func _ready() -> void:
	_fade_layer = CanvasLayer.new()
	_fade_layer.layer = 100
	add_child(_fade_layer)

	_fade_rect = ColorRect.new()
	_fade_rect.color = Color(0.02, 0.03, 0.06, 0.0)
	_fade_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_fade_rect.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_fade_layer.add_child(_fade_rect)

func go_to_new_game() -> void:
	GameState.reset_run()
	SaveSystem.save_game()
	_transition_to(WORLD_PATH)

func go_to_continue() -> void:
	if not SaveSystem.load_game():
		GameState.reset_run()
	_transition_to(WORLD_PATH)

func go_to_main_menu() -> void:
	GameState.player_in_gameplay = false
	GameState.is_paused = false
	Engine.time_scale = 1.0
	get_tree().paused = false
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	_transition_to(MAIN_MENU_PATH)

func fade_pulse(on_black: Callable) -> void:
	if _transitioning:
		return
	_transitioning = true
	var tw: Tween = create_tween()
	tw.tween_property(_fade_rect, "color:a", 1.0, Tuning.chapter_fade_sec * 0.65)
	tw.tween_callback(func() -> void:
		if on_black.is_valid():
			on_black.call()
	)
	tw.tween_interval(0.18)
	tw.tween_property(_fade_rect, "color:a", 0.0, Tuning.chapter_fade_sec)
	tw.tween_callback(func() -> void:
		_transitioning = false
	)

func _transition_to(path: String) -> void:
	if _transitioning:
		return
	_transitioning = true
	var tw: Tween = create_tween()
	tw.tween_property(_fade_rect, "color:a", 1.0, 0.35)
	await tw.finished
	if not is_inside_tree():
		_transitioning = false
		return
	get_tree().change_scene_to_file(path)
	await get_tree().scene_changed
	if not is_inside_tree():
		_transitioning = false
		return
	var tw_out: Tween = create_tween()
	tw_out.tween_property(_fade_rect, "color:a", 0.0, 0.45)
	await tw_out.finished
	_transitioning = false
