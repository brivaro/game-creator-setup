class_name Scare
extends Node3D
## Un susto pequeño del mundo: algo que cae, una mano entre el bambú, una pelota que baja sola.
## Los que comparten grupo se reparten: en cada partida salta uno solo, y no siempre el mismo.

@export_enum("fall", "reach", "roll", "lights", "sound", "figure") var kind: String = "fall"
@export var pool: String = ""
@export var pool_size: int = 1
@export var pool_index: int = 0
@export var trigger_m: float = 5.0
@export var needs_flag: String = ""
@export var sfx: String = ""
@export var vo_lines: PackedStringArray = PackedStringArray()
## Desplazamiento del brazo (reach) o puntos de la caída en coordenadas del mundo (roll).
@export var travel: Vector3 = Vector3.ZERO
@export var path: PackedVector3Array = PackedVector3Array()
## Segundos entre dos puntos de path y radio de la pelota que rueda.
@export var step_s: float = 0.0333
@export var radius: float = 0.085

var _visual: Node3D
var _done: bool = false

func _ready() -> void:
	_visual = get_node_or_null("Visual") as Node3D
	var chosen := pool.is_empty() or RunVariation.pick("scare_" + pool, pool_size) == pool_index
	if not chosen or GameState.has_flag(_flag()):
		_done = true
		set_physics_process(false)
		if _visual and (kind == "reach" or kind == "roll" or not chosen and kind != "fall"):
			_visual.visible = false
	elif _visual and (kind == "reach" or kind == "roll"):
		_visual.visible = false

func _physics_process(_delta: float) -> void:
	if _done or not GameState.in_gameplay or not GameState.has_flag(needs_flag):
		return
	var camera := get_viewport().get_camera_3d()
	if camera == null or camera.global_position.distance_to(global_position) > trigger_m:
		return
	_done = true
	set_physics_process(false)
	GameState.set_flag(_flag())
	_play()

func _flag() -> String:
	return "scare_%s" % name

func _play() -> void:
	if not sfx.is_empty() and kind != "roll" and kind != "fall":
		AudioManager.play_at(sfx, global_position + Vector3(0.0, 1.0, 0.0), 30.0)
	match kind:
		"fall":
			AudioManager.play_at("straw", global_position + Vector3.UP, 24.0)
			var tw := create_tween()
			tw.tween_property(_visual, "rotation:x", deg_to_rad(84.0), 0.62).as_relative().set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN)
			tw.tween_callback(_impact)
			tw.tween_property(_visual, "rotation:x", deg_to_rad(-7.0), 0.12).as_relative()
			tw.tween_property(_visual, "rotation:x", deg_to_rad(7.0), 0.10).as_relative()
		"reach":
			_visual.visible = true
			var home := _visual.position
			var tw := create_tween()
			tw.tween_property(_visual, "position", home + travel, 0.10).set_trans(Tween.TRANS_EXPO).set_ease(Tween.EASE_OUT)
			tw.tween_property(_visual, "position", home + travel * 0.86, 0.55)
			tw.tween_property(_visual, "position", home, 0.45).set_trans(Tween.TRANS_SINE)
			tw.tween_callback(_visual.hide)
			_shake(0.45)
		"roll":
			_roll()
		"lights":
			_lights_out()
		"figure":
			var figure := ConductorFigure.build()
			figure.pose_now("rise")
			add_child(figure)
			await get_tree().create_timer(1.1, false).timeout
			figure.vanish(0.5)
	for line in vo_lines:
		EventBus.vo_line_requested.emit("speaker.protagonist", line)

func _impact() -> void:
	if not sfx.is_empty():
		AudioManager.play_at(sfx, global_position, 30.0)
	_shake(0.20)

func _shake(trauma: float) -> void:
	if GameState.full_scares:
		EventBus.camera_shake_requested.emit(trauma)

## La pelota sigue su trayectoria ya calculada: gira lo que avanza, suena en cada bote y se queda quieta al final.
func _roll() -> void:
	_visual.visible = true
	_visual.top_level = true
	_visual.global_position = path[0]
	var last := [0]
	var tw := create_tween()
	tw.tween_method(func(t: float) -> void:
		var i := mini(int(t), path.size() - 2)
		var pos := path[i].lerp(path[i + 1], t - float(i))
		_visual.global_rotate(Vector3.BACK, (_visual.global_position.x - pos.x) / radius)
		_visual.global_position = pos
		while last[0] < i:
			last[0] += 1
			_bounce(last[0])
	, 0.0, float(path.size() - 1), step_s * float(path.size() - 1))

## Un bote es un punto en el que la pelota bajaba deprisa y sale hacia arriba.
func _bounce(i: int) -> void:
	if path[i].y - path[i - 1].y < -Tuning.BALL_BOUNCE_DROP and path[i + 1].y > path[i].y:
		AudioManager.play_at(sfx, path[i], 24.0)

## Las luces cercanas se apagan de una en una, acercándose.
func _lights_out() -> void:
	var near: Array[Light3D] = []
	for node in get_tree().get_nodes_in_group("practical_lights"):
		var light := node as Light3D
		if light.visible and light.global_position.distance_to(global_position) < 34.0:
			near.append(light)
	near.sort_custom(func(a: Light3D, b: Light3D) -> bool:
		return a.global_position.distance_squared_to(global_position) > b.global_position.distance_squared_to(global_position)
	)
	for light in near:
		light.visible = false
		AudioManager.play_at("light_off", light.global_position, 30.0)
		await get_tree().create_timer(0.42, false).timeout
	await get_tree().create_timer(3.0, false).timeout
	for light in near:
		light.visible = true
