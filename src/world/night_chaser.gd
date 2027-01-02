class_name NightChaser
extends Node3D
## El que te sigue por la carretera en la noche de la cosecha. No busca ni duda: viene. De lejos corre bajo; cerca, se levanta.

var _figure: ConductorFigure
var _path := PackedVector3Array()
var _marks := PackedFloat32Array()
var _at: float = 0.0
var _click_in: float = 0.5
var _player: PlayerController

func figure() -> ConductorFigure:
	return _figure

func start(path: PackedVector3Array, player: PlayerController) -> void:
	_path = path
	_player = player
	var along := 0.0
	_marks.append(0.0)
	for i in range(1, path.size()):
		along += path[i].distance_to(path[i - 1])
		_marks.append(along)
	_figure = ConductorFigure.build()
	_figure.audible = true
	add_child(_figure)
	global_position = path[0]
	_face(path[1])
	_figure.reveal()

func _physics_process(delta: float) -> void:
	if GameState.blocks_player() or _player.is_cinematic():
		return
	var gap := _metres_of(_player.global_position) - _at
	var reach := Tuning.NIGHT_GENTLE_GAP_M if GameState.is_gentle() else 0.0
	var speed := lerpf(Tuning.NIGHT_CHASE_NEAR_MPS, Tuning.NIGHT_CHASE_FAR_MPS, smoothstep(5.0, 38.0, gap))
	if gap <= reach:
		speed = 0.0
	_at = minf(_at + speed * delta, _marks[_marks.size() - 1])
	var here := _point(_at)
	if gap < 2.5 and gap > reach:
		# Al final va a por ti, estés en el lado que estés de la carretera.
		here = global_position.move_toward(_player.global_position, speed * delta)
	_face(_player.global_position if gap < 6.0 else _point(_at + 1.5))
	global_position = here
	_figure.crawl(gap > Tuning.NIGHT_CRAWL_GAP_M)
	_figure.hold("" if speed > 0.0 else "rise")
	_figure.watch(_player.camera_rig.camera.global_position)
	_figure.animate(delta, speed, 1.0)
	_figure.set_alert(1.0)
	EventBus.threat_changed.emit(1.0 - smoothstep(6.0, 34.0, gap), "PURSUIT")
	_click_in -= delta
	if _click_in <= 0.0:
		_click_in = lerpf(0.5, 1.7, smoothstep(4.0, 40.0, gap))
		_figure.click()
		AudioManager.play_at("punch", global_position + Vector3.UP * 1.6, 46.0)
	if not GameState.is_gentle() and global_position.distance_to(_player.global_position) < Tuning.conductor_reach_m:
		set_physics_process(false)
		EventBus.player_caught.emit(self)

func _face(target: Vector3) -> void:
	var to := target - global_position
	if Vector2(to.x, to.z).length_squared() > 0.01:
		rotation.y = atan2(-to.x, -to.z)

func _point(metres: float) -> Vector3:
	for i in range(1, _marks.size()):
		if metres <= _marks[i]:
			return _path[i - 1].lerp(_path[i], (metres - _marks[i - 1]) / maxf(_marks[i] - _marks[i - 1], 0.001))
	return _path[_path.size() - 1]

func _metres_of(at: Vector3) -> float:
	var best := 0.0
	var nearest := INF
	for i in range(1, _path.size()):
		var on := Geometry3D.get_closest_point_to_segment(at, _path[i - 1], _path[i])
		var away := on.distance_squared_to(at)
		if away < nearest:
			nearest = away
			best = _marks[i - 1] + on.distance_to(_path[i - 1])
	return best
