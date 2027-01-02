class_name NightChaser
extends Node3D
## El que te sigue por la carretera en la noche de la cosecha. No busca ni duda: viene. De lejos corre bajo; cerca, se levanta.

var _figure: ConductorFigure
var _trail := PackedVector3Array()
var _first: int = 0
var _count: int = 0
var _click_in: float = 0.5
var _player: PlayerController

func figure() -> ConductorFigure:
	return _figure

func _init() -> void:
	_trail.resize(Tuning.NIGHT_TRAIL_CAPACITY)

## También se graban los desvíos durante los segundos de ventaja.
func record(at: Vector3) -> void:
	var size := _trail.size()
	if _count > 0 and _trail[(_first + _count - 1) % size].distance_to(at) < Tuning.NIGHT_TRAIL_SPACING_M:
		return
	if _count == size:
		# En una vuelta muy larga conservar ambos extremos sin saltar al siguiente tramo.
		var half := size >> 1
		for i in range(1, half):
			_trail[(_first + i) % size] = _trail[(_first + 2 * i) % size]
		_count = half
	_trail[(_first + _count) % size] = at
	_count += 1

func start(path: PackedVector3Array, player: PlayerController) -> void:
	_player = player
	_figure = ConductorFigure.build()
	_figure.audible = true
	add_child(_figure)
	global_position = path[0]
	_face(_trail[_first] if _count else path[1])
	reset_physics_interpolation()
	_figure.reveal()

func _physics_process(delta: float) -> void:
	if GameState.blocks_player() or _player.is_cinematic():
		return
	var target := _player.global_position
	record(target)
	var gap := global_position.distance_to(target)
	var reach := Tuning.NIGHT_GENTLE_GAP_M if GameState.is_gentle() else 0.0
	var speed := lerpf(Tuning.NIGHT_CHASE_NEAR_MPS, Tuning.NIGHT_CHASE_FAR_MPS, smoothstep(5.0, 38.0, gap))
	var budget := minf(speed * delta, maxf(0.0, gap - reach))
	var here := global_position
	while _count > 0 and budget > 0.0:
		var next := _trail[_first]
		var distance := here.distance_to(next)
		here = here.move_toward(next, budget)
		budget -= distance
		if budget >= 0.0:
			_first = (_first + 1) % _trail.size()
			_count -= 1
	if budget > 0.0:
		here = here.move_toward(target, budget)
	speed = global_position.distance_to(here) / delta
	_face(target if gap < 6.0 or not _count else _trail[_first])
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
	if not GameState.is_gentle() and here.distance_to(target) < Tuning.conductor_reach_m:
		var ray := PhysicsRayQueryParameters3D.create(here + Vector3.UP, _player.sight_point(), 1)
		if not get_world_3d().direct_space_state.intersect_ray(ray).is_empty():
			return
		set_physics_process(false)
		EventBus.player_caught.emit(self)

func _face(target: Vector3) -> void:
	var to := target - global_position
	if Vector2(to.x, to.z).length_squared() > 0.00001:
		rotation.y = atan2(-to.x, -to.z)
