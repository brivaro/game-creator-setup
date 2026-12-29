extends Node3D
## Root gameplay scene coordinating ChapterBuilder, TimeOfDayController, Player,
## Pause/Debug(F3), and deterministic checkpoint resets.

@onready var world_env: WorldEnvironment = $WorldEnvironment
@onready var sun_light: DirectionalLight3D = $SunLight
@onready var chapter_builder: ChapterBuilder = $ChapterBuilder
@onready var tod_controller: TimeOfDayController = $TimeOfDayController
@onready var player: PlayerController = $Player
@onready var hud: CanvasLayer = $HUD
@onready var pause_menu: CanvasLayer = $PauseMenu
@onready var debug_overlay: CanvasLayer = $DebugOverlay

func _ready() -> void:
	GameState.player_in_gameplay = true
	GameState.is_paused = false
	GameState.diary_open = false
	get_tree().paused = false
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED

	chapter_builder.build_world()
	tod_controller.sun_light = sun_light
	tod_controller.world_env = world_env
	tod_controller.water_material = chapter_builder.water_material
	tod_controller.practical_lights_root = chapter_builder.practical_lights_root

	AudioManager.start_ambience()

	EventBus.debug_waypoint_requested.connect(_on_chapter_teleport)
	EventBus.player_caught.connect(_on_player_caught)
	EventBus.chapter_changed.connect(_on_chapter_changed)

	# Start from current saved chapter checkpoint
	_on_chapter_teleport(GameState.current_chapter)
	if GameState.current_chapter == 1:
		EventBus.vo_line_requested.emit("speaker.protagonist", "vo.ch1.intro", 5.0)
		await get_tree().create_timer(5.4).timeout
		if is_inside_tree() and GameState.current_chapter == 1:
			EventBus.vo_line_requested.emit("speaker.protagonist", "vo.ch1.ftue_diary", 4.6)

func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed("pause"):
		if GameState.diary_open:
			GameState.diary_open = false
			Engine.time_scale = 1.0
			EventBus.diary_toggled.emit(false)
			Input.mouse_mode = Input.MOUSE_MODE_CAPTURED
			return
		_toggle_pause()
	elif event.is_action_pressed("debug_toggle"):
		GameState.debug_visible = not GameState.debug_visible
		EventBus.debug_overlay_toggled.emit(GameState.debug_visible)
		if GameState.debug_visible:
			Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
		elif not GameState.is_paused and not GameState.diary_open:
			Input.mouse_mode = Input.MOUSE_MODE_CAPTURED

func _toggle_pause() -> void:
	GameState.is_paused = not GameState.is_paused
	get_tree().paused = GameState.is_paused
	if pause_menu and pause_menu.has_method("set_open"):
		pause_menu.call("set_open", GameState.is_paused)
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE if GameState.is_paused else Input.MOUSE_MODE_CAPTURED

func restart_checkpoint() -> void:
	if GameState.is_paused:
		_toggle_pause()
	SceneFlow.fade_pulse(func() -> void:
		_on_chapter_teleport(GameState.current_chapter)
	)

func _on_chapter_changed(chapter_index: int, _title_key: String) -> void:
	chapter_builder.set_visible_for_chapter(chapter_index)
	if chapter_builder.anomaly_ch4:
		chapter_builder.anomaly_ch4.set_active(chapter_index == 4)

func _on_chapter_teleport(chapter_index: int) -> void:
	var info: Dictionary = chapter_builder.chapter_spawns.get(chapter_index, chapter_builder.chapter_spawns.get(1, {})) as Dictionary
	if info.is_empty():
		return
	var spawn_pos: Vector3 = info.get("pos", Vector3(0.0, 0.25, 22.0)) as Vector3
	var spawn_yaw: float = float(info.get("yaw", 0.0))
	var tod_id: String = str(info.get("tod", "midday"))
	GameState.is_hidden = false
	EventBus.hide_state_changed.emit(false)
	if chapter_index == 1 and chapter_builder.train_rig:
		chapter_builder.train_rig.reset_ride()
		if player.get_parent() != chapter_builder.train_rig:
			player.reparent(chapter_builder.train_rig, false)
		player.set_riding_train(true)
		# Local inside carriage: aisle center near rear, facing forward (-Z) toward Umishima Station!
		spawn_pos = Vector3(0.0, 0.0, 6.0)
	else:
		if player.get_parent() != self:
			player.reparent(self, false)
		player.set_riding_train(false)
	player.teleport_to(spawn_pos, spawn_yaw)
	GameState.current_chapter = chapter_index
	chapter_builder.set_visible_for_chapter(chapter_index)
	tod_controller.set_preset(tod_id, true)
	if chapter_builder.anomaly_ch4:
		chapter_builder.anomaly_ch4.set_active(chapter_index == 4)
		if chapter_index == 4:
			chapter_builder.anomaly_ch4.reset_to_patrol()
	EventBus.chapter_changed.emit(chapter_index, str(info.get("title", "chapter.1.title")))

func _on_player_caught() -> void:
	EventBus.vo_line_requested.emit("speaker.protagonist", "vo.caught", 3.0)
	restart_checkpoint()
