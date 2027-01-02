class_name Conductor
extends Node3D
## El Revisor. Recorre un grafo de puntos, sigue la luz y el ruido, y se le oye antes de verlo: el clic-clic
## del picabilletes marca su distancia y su estado. Cuando el clic calla, está escuchando.
##
## Aprende dentro de la partida: registra los escondites donde ya encontró a alguien, se cansa de las piedras
## y adelanta por otro pasillo a quien siempre corre. Un regulador de tensión lo aleja si lleva mucho cerca y
## lo acerca si lleva mucho lejos, siempre a una zona y nunca a la posición exacta del jugador.

enum State { ASLEEP, PATROL, LISTEN, SUSPECT, INVESTIGATE, SEARCH, PURSUIT, ATTENTION, WITHDRAW }

@export var graph_id: String = "maze"
@export var active_flag: String = ""
@export var stop_flag: String = ""
## Segundos entre la bandera y su llegada, y lo que se oye y se dice al llegar.
@export var wake_delay: float = 0.0
@export var wake_sfx: String = ""
@export var wake_vo: String = ""
## Un encuentro cerrado: al atraparte o al recargar, no se repite.
@export var once: bool = false
## Punto del grafo desde el que no pasa mientras falte la bandera.
@export var blocked_from: int = -1
@export var blocked_until: String = ""
## Puntos del grafo en los que agacha la cabeza para pasar, y el que mira hacia arriba al llegar (el pie de una escalera).
@export var low_points: PackedInt32Array = PackedInt32Array()
@export var look_up_at: int = -1
@export var look_up_to: Vector3 = Vector3.ZERO

const EYE: Vector3 = Vector3(0.0, 1.85, 0.0)
const ARRIVE_M: float = 0.35
## Segundos entre clics en cada estado; 0 es silencio.
const CLICKS: Dictionary = {
	State.PATROL: 2.6, State.LISTEN: 0.0, State.SUSPECT: 2.0, State.INVESTIGATE: 1.6, State.SEARCH: 1.9,
	State.PURSUIT: 0.55, State.ATTENTION: 0.0, State.WITHDRAW: 3.2,
}
## Multiplicadores por carácter: ronda, vista, oído, constancia al buscar.
const MOODS: Dictionary = {
	"patient": [1.0, 1.0, 1.0, 1.0], "restless": [1.22, 0.95, 1.1, 0.6], "cunning": [0.95, 1.05, 1.15, 1.5],
}

var _state: State = State.ASLEEP
var _figure: ConductorFigure
var _astar := AStar3D.new()
var _wander: bool = true
var _mood: Array = MOODS["patient"]
var _path: PackedVector3Array = PackedVector3Array()
var _goal: Vector3
var _spawn: Vector3
var _alert: float = 0.0
var _last_seen: Vector3
var _last_heading: Vector3 = Vector3.ZERO
var _wait: float = 0.0
var _mercy: float = 0.0
var _click_in: float = 1.0
var _patrol_index: int = 0
var _player: PlayerController
var _cone: MeshInstance3D
## Segundos que aún puede quedarse quieto cuando tú te paras, y si ya se ha inclinado al retirarse.
var _echo: float = 0.0
var _rush: float = 0.0
## Si corre a cuatro apoyos, cuánto lleva lejos de ti persiguiéndote y lo que le queda de estirarse el uniforme.
var _low: bool = false
var _far_for: float = 0.0
var _tidy: float = 0.0
var _arrived: float = 0.0
var _waking: bool = false
var _fading: bool = false
var _bait: DroppedLantern
var _listened: int = -1

## Memoria de esta partida.
var _spots: Array[HideSpot] = []
var _search: Array[Vector3] = []
var _pebbles_heard: int = 0
var _escapes_running: int = 0
## Tensión acumulada (0..1) y segundos sin contacto.
var _pressure: float = 0.0
var _quiet: float = 0.0
## El registro de un escondite contigo dentro, y lo que falta para que vuelva a hacerlo.
var _close: CloseCall
var _close_rest: float = 0.0

func _ready() -> void:
	add_to_group("conductor")
	_spawn = global_position
	var graph := (WorldData.new().raw["graphs"] as Dictionary)[graph_id] as Dictionary
	_wander = bool(graph["wander"])
	var points := WorldData.to_path(graph["points"])
	for i in points.size():
		_astar.add_point(i, points[i])
	for edge: Variant in graph["edges"] as Array:
		var e := edge as Array
		_astar.connect_points(int(e[0]), int(e[1]))
	if blocked_from >= 0 and not GameState.has_flag(blocked_until):
		for i in range(blocked_from, points.size()):
			_astar.set_point_disabled(i, true)
	if once and GameState.has_flag(active_flag):
		GameState.set_flag(stop_flag)
	_mood = MOODS[RunVariation.conductor_mood()]
	_figure = ConductorFigure.build()
	_figure.audible = true
	add_child(_figure)
	_build_debug_cone()
	EventBus.flag_set.connect(func(flag: String) -> void:
		if blocked_from >= 0 and flag == blocked_until:
			for i in _astar.get_point_count():
				_astar.set_point_disabled(i, false)
		_sync_active()
	)
	EventBus.debug_cones_toggled.connect(func(on: bool) -> void: _cone.visible = on)
	_collect_spots.call_deferred()
	_sync_active()

func _collect_spots() -> void:
	for node in get_tree().get_nodes_in_group("hide_spots"):
		var spot := node as HideSpot
		if spot.global_position.distance_to(_astar.get_point_position(_astar.get_closest_point(spot.global_position))) < 8.0:
			_spots.append(spot)

func _sync_active() -> void:
	var active := GameState.has_flag(active_flag) and not (not stop_flag.is_empty() and GameState.has_flag(stop_flag))
	if active and _state == State.ASLEEP:
		if wake_delay > 0.0 and GameState.in_gameplay:
			_arrive()
			return
		_enter(State.PATROL)
	elif not active and _state != State.ASLEEP:
		_enter(State.ASLEEP)
		if once:
			AudioManager.force_music("")
		_fade_out()
		return
	visible = _fading or (active and not _waking)
	set_physics_process(active and not _waking)

func _arrive() -> void:
	if _waking:
		return
	_waking = true
	visible = false
	set_physics_process(false)
	await get_tree().create_timer(wake_delay, false).timeout
	_waking = false
	if not is_inside_tree() or GameState.has_flag(stop_flag):
		return
	if not wake_sfx.is_empty():
		AudioManager.play_at(wake_sfx, global_position, 30.0)
	if not wake_vo.is_empty():
		EventBus.vo_line_requested.emit("speaker.protagonist", wake_vo)
	if once:
		AudioManager.force_music("hunt")
	_figure.reveal()
	visible = true
	_mercy = maxf(_mercy, Tuning.REVEAL_SEC)
	set_physics_process(true)
	_enter(State.PATROL)

## Se retira: se deshace en vez de desaparecer de golpe.
func _fade_out() -> void:
	set_physics_process(false)
	if not visible:
		return
	_fading = true
	var tw := create_tween()
	tw.tween_method(_figure.set_dissolve, 0.0, 1.0, 1.4)
	tw.tween_callback(func() -> void:
		_fading = false
		visible = false
		_figure.set_dissolve(0.0)
	)

func is_awake() -> bool:
	return _state != State.ASLEEP

func figure() -> ConductorFigure:
	return _figure

## Vuelve al punto de partida tras atrapar al jugador o al reaparecer este. Lo aprendido se conserva.
func reset_patrol() -> void:
	if _close:
		_close.cancel()
	_close = null
	_rush = 0.0
	_stand_up()
	_tidy = 0.0
	if once and _state != State.ASLEEP:
		GameState.set_flag(stop_flag)
	global_position = _start_point()
	_alert = 0.0
	_pressure = 0.0
	_quiet = 0.0
	_mercy = Tuning.conductor_mercy_sec
	reset_physics_interpolation()
	if _state != State.ASLEEP:
		_enter(State.PATROL)

## Su sitio de siempre, salvo que quede encima de quien acaba de volver al punto guardado: entonces, lo más lejos que pueda.
func _start_point() -> Vector3:
	if _player == null or _spawn.distance_to(_player.global_position) >= Tuning.RESPAWN_CLEAR_M:
		return _spawn
	return _farthest_point()

# --- Lo que puede distraerlo ------------------------------------------------------

## Un farol que se prende: siempre acude.
func notice(at: Vector3) -> void:
	if _state in [State.ASLEEP, State.PURSUIT, State.ATTENTION]:
		return
	_last_seen = at
	_last_heading = Vector3.ZERO
	_enter(State.INVESTIGATE)

## Una piedra contra el suelo. A la tercera ya no mira donde cae, sino hacia el sitio de donde vino.
func hear_pebble(at: Vector3, thrown_from: Vector3) -> void:
	if _state in [State.ASLEEP, State.PURSUIT, State.ATTENTION] or global_position.distance_to(at) > Tuning.pebble_noise_m * _hearing():
		return
	_pebbles_heard += 1
	# En el túnel no se cansa: allí las piedras son una de las dos formas de abrir la barrera.
	notice(at if _pebbles_heard < 3 or not _wander else thrown_from.lerp(at, 0.35))

## La vagoneta: imposible no oírla. Corre como nunca detrás del ruido.
func hear_handcar(at: Vector3) -> void:
	if _state in [State.ASLEEP, State.ATTENTION] or global_position.distance_to(at) > 60.0:
		return
	_last_seen = at
	_rush = 2.0
	if _state != State.PURSUIT:
		_enter(State.PURSUIT)

## Un farolillo en el suelo: si lo ve, va a apagarlo.
func see_bait(bait: DroppedLantern) -> void:
	if _state in [State.ASLEEP, State.PURSUIT, State.ATTENTION] or _bait == bait or global_position.distance_to(bait.global_position) > Tuning.bait_range_m:
		return
	var query := PhysicsRayQueryParameters3D.create(global_position + EYE, bait.global_position + Vector3(0.0, 0.5, 0.0), 1)
	if get_world_3d().direct_space_state.intersect_ray(query).is_empty():
		notice(bait.global_position)
		_bait = bait

## El silbato de la jefa de estación: se cuadra unos segundos. Después sabe de dónde vino.
func obey_whistle(from: Vector3) -> void:
	if _state == State.ASLEEP or global_position.distance_to(from) > Tuning.whistle_range_m:
		return
	_last_seen = from
	_alert = 0.0
	_enter(State.ATTENTION)

## El amuleto se rompe en su mano y retrocede.
func repel() -> void:
	_mercy = Tuning.amulet_mercy_sec
	_alert = 0.0
	_enter(State.WITHDRAW)

# --- Estados ----------------------------------------------------------------------

func _enter(state: State) -> void:
	if state == State.PURSUIT and _state != State.PURSUIT:
		AudioManager.play_at("alert", global_position, 30.0)
		EventBus.camera_shake_requested.emit(0.25)
	if _state == State.PURSUIT and state != State.PURSUIT and _player and _player.is_sprinting_now():
		_escapes_running += 1
	if _low and state != State.PURSUIT:
		_stand_up()
	_state = state
	_path = PackedVector3Array()
	_wait = 0.0
	_echo = Tuning.conductor_echo_sec
	_arrived = 0.0
	if state != State.INVESTIGATE:
		_bait = null
	match state:
		State.ASLEEP:
			EventBus.threat_changed.emit(0.0, "ASLEEP")
		State.SEARCH:
			_plan_search()
		State.WITHDRAW:
			_goal = _farthest_point()

func _physics_process(delta: float) -> void:
	if GameState.blocks_player():
		return
	if _player == null:
		_player = get_tree().get_first_node_in_group("player") as PlayerController
		if _player == null:
			return
	if _player.is_cinematic():
		return
	_mercy = maxf(0.0, _mercy - delta)
	_rush = maxf(0.0, _rush - delta)
	_tidy = maxf(0.0, _tidy - delta)
	_close_rest = maxf(0.0, _close_rest - delta)
	if _close:
		_tick_close(delta)
		return
	var sees := _update_alert(delta)
	_update_pressure(delta, sees)
	var before := global_position
	match _state:
		State.PATROL:
			if _travel(Tuning.conductor_patrol_mps * float(_mood[0]), delta):
				if look_up_at >= 0 and global_position.distance_to(_astar.get_point_position(look_up_at)) < 0.6 and _listened != look_up_at:
					_listened = look_up_at
					_enter(State.LISTEN)
					return
				_listened = -1
				_goal = _next_patrol()
				_path = _route(_goal)
				_patrol_index += 1 if _wander else 0
				if randf() < 0.22 and _wander:
					_enter(State.LISTEN)
			if _alert >= Tuning.conductor_suspect_at:
				_enter(State.SUSPECT)
			elif _pressure >= 1.0:
				_enter(State.WITHDRAW)
		State.LISTEN:
			_wait += delta
			if _alert >= Tuning.conductor_suspect_at:
				_enter(State.SUSPECT)
			elif _wait > Tuning.conductor_listen_sec:
				_enter(State.PATROL)
		State.SUSPECT:
			_face(_last_seen, delta * 2.6)
			_wait += delta
			if _alert >= Tuning.conductor_pursuit_at:
				_enter(State.PURSUIT)
			elif _wait > 1.3 and not sees:
				_enter(State.INVESTIGATE)
		State.INVESTIGATE:
			if sees and _alert >= Tuning.conductor_pursuit_at:
				_enter(State.PURSUIT)
			else:
				if _path.is_empty():
					_path = _route(_last_seen)
				if _echoes_player():
					_echo -= delta
				elif _arrived > 0.0 or _travel(Tuning.conductor_investigate_mps, delta):
					# Se inclina a mirar qué era antes de buscar alrededor.
					_arrived += delta
					if _arrived > Tuning.conductor_inspect_sec:
						if is_instance_valid(_bait) and global_position.distance_to(_bait.global_position) < 3.4:
							_bait.snuff()
						_enter(State.SEARCH)
		State.SEARCH:
			if sees and _alert >= Tuning.conductor_pursuit_at:
				_enter(State.PURSUIT)
			else:
				_tick_search(delta)
		State.PURSUIT:
			_tick_gait(delta)
			if sees and _same_floor():
				_path = PackedVector3Array()
				_step_to(_player.global_position, _pursuit_speed(), delta)
			elif sees:
				# Te ve, pero estás en otra altura: va al punto más cercano y desde ahí te mira.
				_path = _route(_player.global_position)
				_travel(_pursuit_speed(), delta)
			else:
				if _path.is_empty():
					_path = _route(_cut_off_point())
				if _travel(_pursuit_speed() * 0.9, delta):
					_enter(State.SEARCH)
			if _state == State.PURSUIT and _mercy <= 0.0 and _same_floor() and global_position.distance_to(_player.global_position) < Tuning.conductor_reach_m and _line_of_sight():
				_catch()
				return
		State.ATTENTION:
			_wait += delta
			if _wait > Tuning.whistle_hold_sec:
				_enter(State.INVESTIGATE)
		State.WITHDRAW:
			# Antes de irse se despide con una reverencia, sin dejar de mirarte.
			_wait += delta
			if _path.is_empty():
				_path = _route(_goal)
			if _wait > Tuning.conductor_bow_sec and _travel(Tuning.conductor_investigate_mps, delta):
				_pressure = 0.0
				_enter(State.PATROL)
			elif _alert >= Tuning.conductor_pursuit_at:
				_enter(State.PURSUIT)
	_animate(delta, before.distance_to(global_position) / delta)
	_tick_punch(delta)
	var far := global_position.distance_to(_player.global_position)
	EventBus.threat_changed.emit(_alert * (1.0 - smoothstep(16.0, 26.0, far)), State.keys()[_state])

## De lejos deja de ser un señor y corre a cuatro apoyos. Cerca se levanta para cogerte, y eso te da un instante.
func _tick_gait(delta: float) -> void:
	var far := global_position.distance_to(_player.global_position)
	if _low:
		if _rush <= 0.0 and far < Tuning.conductor_beast_until_m:
			_stand_up()
			_tidy = 0.0
		return
	_far_for = _far_for + delta if far > Tuning.conductor_beast_from_m else 0.0
	if _rush > 0.0 or _far_for > Tuning.conductor_beast_after_sec:
		_low = true
		_figure.crawl(true)
		AudioManager.play_at("con_fold", global_position, 34.0)

func _stand_up() -> void:
	if _low:
		_tidy = Tuning.conductor_tidy_sec
	_low = false
	_far_for = 0.0
	_figure.crawl(false)

## Si te paras mientras viene, se para. Dura poco: luego sigue.
func _echoes_player() -> bool:
	return _echo > 0.0 and _player.velocity.length() < 0.15 and global_position.distance_to(_player.global_position) < Tuning.conductor_echo_m

func _animate(delta: float, speed: float) -> void:
	match _state:
		State.LISTEN:
			_figure.hold("listen" if _patrol_index % 2 == 0 else "watch", 4.0)
		State.SUSPECT:
			_figure.hold("rise", 2.4)
		State.ATTENTION:
			_figure.hold("salute", 13.0)
		State.SEARCH:
			_figure.hold("tidy" if _tidy > 0.0 else ("peer" if _wait > 0.0 else ""), 3.6)
		State.INVESTIGATE:
			_figure.hold("peer" if _arrived > 0.0 else ("listen" if _echoes_player() else ""), 5.0)
		State.WITHDRAW:
			_figure.hold("bow" if _wait < Tuning.conductor_bow_sec else "", 3.0)
		_:
			_figure.hold("")
	if _alert > 0.2 or _state in [State.SUSPECT, State.PURSUIT, State.ATTENTION, State.WITHDRAW]:
		_figure.watch(_player.camera_rig.camera.global_position)
	else:
		_figure.stop_watching()
	if _state == State.LISTEN and _listened >= 0:
		_figure.hold("listen", 3.0)
		_figure.watch(look_up_to)
		_face(look_up_to, delta * 3.0)
	var stoop := 0.0
	for id in low_points:
		stoop = maxf(stoop, 1.0 - smoothstep(0.6, 1.5, global_position.distance_to(_astar.get_point_position(id))))
	_figure.stoop(stoop)
	_figure.animate(delta, speed, 1.0 if _state == State.PURSUIT else minf(_alert, 0.85))
	_figure.set_alert(_alert)

# --- Sentidos ---------------------------------------------------------------------

func _hearing() -> float:
	# La lluvia tapa los pasos. Parado a escuchar oye bastante mejor.
	return float(_mood[2]) * _strength() * (1.6 if _state == State.LISTEN else 1.0) * lerpf(1.0, Tuning.rain_hearing_mult, RunVariation.rain_at(GameState.progress_m))

## Afloja un poco si te ha cogido varias veces seguidas y por cada viajero que ya no lo agarra; aprieta en la dificultad alta.
func _strength() -> float:
	return (1.18 if GameState.difficulty == 2 else 1.0) * (1.0 - 0.08 * float(mini(GameState.recent_catches, 4))) * (1.0 - Tuning.LOST_EASE * float(GameState.lost_returned()))

func _pursuit_speed() -> float:
	if _rush > 0.0:
		return Tuning.conductor_rush_mps * _strength()
	if _low:
		return Tuning.conductor_beast_mps * _strength()
	return Tuning.conductor_pursuit_mps * _strength() * lerpf(1.0, Tuning.conductor_rise_mult, _figure.lowness())

func _update_alert(delta: float) -> bool:
	if _state == State.ATTENTION:
		return false
	if GameState.debug.has("unseen"):
		_alert = 0.0
		return false
	var to_player := _player.global_position - global_position
	var dist := to_player.length()
	var mult := float(_mood[1]) * _strength()
	if GameState.lantern_on:
		mult *= Tuning.lantern_stealth_mult
	if _player.is_crouched():
		mult *= Tuning.conductor_crouch_mult
	elif _player.is_sprinting_now():
		mult *= Tuning.conductor_sprint_mult
	var covered := GameState.is_hidden and not GameState.lantern_on and _player.is_crouched()
	if covered:
		mult *= Tuning.conductor_hidden_mult
	var reach := Tuning.conductor_sight_m * mult
	var flat := Vector3(to_player.x, 0.0, to_player.z).normalized()
	var facing := (-global_basis.z).dot(flat)
	var in_cone := dist < reach and facing > cos(deg_to_rad(Tuning.conductor_cone_deg))
	# El resplandor del farolillo se nota también de reojo, aunque más despacio.
	var glow := GameState.lantern_on and dist < Tuning.conductor_glow_m and facing > -0.35
	var heard := dist < _player.get_noise_level() * _hearing()
	var sees := false
	if _mercy <= 0.0 and (in_cone or glow or dist < 1.6) and not (covered and dist > 1.6):
		sees = _line_of_sight()
	if sees:
		var moved := _player.global_position - _last_seen
		if moved.length() > 0.4:
			_last_heading = moved.normalized()
		_last_seen = _player.global_position
		var rate := Tuning.conductor_alert_rise * clampf(1.4 - dist / maxf(reach, 1.0), 0.45, 1.4)
		_alert = minf(1.0, _alert + delta * rate * (1.0 if in_cone or dist < 1.6 else 0.45))
	elif heard:
		_last_seen = _player.global_position
		_alert = minf(Tuning.conductor_suspect_at + 0.1, _alert + delta * Tuning.conductor_alert_rise * 0.6)
	else:
		_alert = maxf(0.0, _alert - delta * Tuning.conductor_alert_fall)
	return sees

## Otra planta es un salto de altura mayor que el que da una cuesta en esa distancia: el túnel baja, pero es el mismo suelo.
func _same_floor() -> bool:
	var to := _player.global_position - global_position
	return absf(to.y) < maxf(Tuning.conductor_storey_m, Vector2(to.x, to.z).length() * Tuning.CONDUCTOR_SLOPE)

func _line_of_sight() -> bool:
	if GameState.is_hidden:
		for spot in _spots:
			if spot.has_player() and spot.door and spot.door.is_shut():
				return false
	var query := PhysicsRayQueryParameters3D.create(global_position + EYE, _player.sight_point(), 1)
	return get_world_3d().direct_space_state.intersect_ray(query).is_empty()

# --- Regulador de tensión ------------------------------------------------------------

func _update_pressure(delta: float, sees: bool) -> void:
	var dist := global_position.distance_to(_player.global_position)
	if dist < Tuning.director_near_m or sees:
		_quiet = 0.0
		_pressure = minf(1.0, _pressure + delta / Tuning.director_push_sec * (0.7 if GameState.difficulty == 2 else 1.0))
	else:
		_quiet += delta
		_pressure = maxf(0.0, _pressure - delta / Tuning.director_push_sec * 0.6)

func _next_patrol() -> Vector3:
	if not _wander:
		# En el túnel va y viene de un extremo a otro.
		_patrol_index = _last_open() if _patrol_index == 0 else 0
		return _astar.get_point_position(_patrol_index)
	var near := _astar.get_closest_point(_player.global_position)
	if _quiet > Tuning.director_quiet_sec:
		# Lleva mucho sin aparecer: ronda por la zona, a dos pasillos de distancia.
		_quiet = 0.0
		var ring: Array[int] = []
		for a in _astar.get_point_connections(near):
			for b in _astar.get_point_connections(a):
				if b != near:
					ring.append(b)
		if not ring.is_empty():
			return _astar.get_point_position(ring.pick_random())
	return _astar.get_point_position(randi() % _astar.get_point_count())

func _last_open() -> int:
	return _astar.get_point_count() - 1 if blocked_from < 0 or GameState.has_flag(blocked_until) else blocked_from - 1

func _farthest_point() -> Vector3:
	var best := _spawn
	for id in _astar.get_point_ids():
		var p := _astar.get_point_position(id)
		if not _astar.is_point_disabled(id) and p.distance_squared_to(_player.global_position) > best.distance_squared_to(_player.global_position):
			best = p
	return best

# --- Búsqueda -----------------------------------------------------------------------

## Mira primero por donde ibas, luego los escondites cercanos: antes los que ya le funcionaron.
func _plan_search() -> void:
	_search.clear()
	if _last_heading != Vector3.ZERO:
		_search.append(_astar.get_point_position(_astar.get_closest_point(_last_seen + _last_heading * 6.0)))
	var near: Array[HideSpot] = []
	for spot in _spots:
		if spot.global_position.distance_to(_last_seen) < Tuning.conductor_search_radius_m:
			near.append(spot)
	near.sort_custom(func(a: HideSpot, b: HideSpot) -> bool:
		if a.times_found != b.times_found:
			return a.times_found > b.times_found
		return a.global_position.distance_squared_to(_last_seen) < b.global_position.distance_squared_to(_last_seen)
	)
	var limit := maxi(1, roundi(2.0 * float(_mood[3]))) + (1 if GameState.difficulty == 2 else 0)
	for i in mini(limit, near.size()):
		_search.append(near[i].global_position)

func _tick_search(delta: float) -> void:
	if _tidy > 0.0:
		return
	if _search.is_empty():
		_enter(State.PATROL)
		return
	var target := _search[0]
	if _path.is_empty() and _wait <= 0.0:
		_path = _route(target)
		if _path.is_empty():
			_path = PackedVector3Array([global_position])
	if _wait <= 0.0 and not _travel(Tuning.conductor_investigate_mps * 0.85, delta):
		return
	# Llega, se asoma y escucha un momento. Si estás ahí bien escondido, lo registra despacio.
	if _wait <= 0.0 and _try_close_call(target):
		return
	_wait += delta
	_face(target, delta * 4.0)
	if _wait > Tuning.conductor_search_sec:
		_search.remove_at(0)
		_wait = 0.0
		var spot := _spot_with_player(target)
		if spot and (spot.times_found > 0 or not _player.is_crouched() or GameState.lantern_on):
			_last_seen = _player.global_position
			_alert = 1.0
			_enter(State.PURSUIT)

func _try_close_call(target: Vector3) -> bool:
	var spot := _spot_with_player(target)
	if spot == null or spot.times_found > 0 or _close_rest > 0.0 or GameState.lantern_on or not _same_floor():
		return false
	if not _player.is_crouched() and (spot.door == null or not spot.door.is_shut()):
		return false
	if not CloseCall.fits(self, _player, spot.door):
		return false
	_close_rest = Tuning.CLOSE_CALL_REST_SEC
	_close = CloseCall.new(self, _figure, _player, spot.door)
	EventBus.hint_requested.emit("ui.hint.still", "", 5.0)
	return true

func _tick_close(delta: float) -> void:
	var result := _close.tick(delta)
	_figure.animate(delta, 0.0, 0.5)
	EventBus.threat_changed.emit(_close.dread(), "CLOSE")
	if result == CloseCall.Result.GOING:
		return
	_close = null
	if result == CloseCall.Result.FOUND:
		_catch()
		return
	# No te ha encontrado: se retira lejos y te deja un respiro para salir.
	_alert = 0.0
	_enter(State.WITHDRAW)

func _spot_with_player(at: Vector3) -> HideSpot:
	for spot in _spots:
		if spot.has_player() and spot.global_position.distance_to(at) < 1.0:
			return spot
	return null

## Con el jugador fuera de la vista: por dónde saldrá. A quien siempre huye corriendo le corta el paso.
func _cut_off_point() -> Vector3:
	var ahead := _last_seen + _last_heading * 4.0
	if _escapes_running < 2 or not _wander:
		return ahead
	var exit_id := _astar.get_closest_point(_last_seen + _last_heading * 9.0)
	return _astar.get_point_position(exit_id)

# --- Movimiento -----------------------------------------------------------------------

## Camino por el grafo. Si ya ha rebasado el primer punto no vuelve a él: recalculando a cada paso se quedaría yendo y viniendo.
func _route(to: Vector3) -> PackedVector3Array:
	var path := _astar.get_point_path(_astar.get_closest_point(global_position), _astar.get_closest_point(to))
	if path.size() > 1 and global_position.distance_to(path[1]) < path[0].distance_to(path[1]) + ARRIVE_M:
		path.remove_at(0)
	return path

## Avanza por la ruta. Devuelve true cuando no queda camino.
func _travel(speed: float, delta: float) -> bool:
	if _path.is_empty():
		return true
	if _step_to(_path[0], speed, delta):
		_path.remove_at(0)
	return _path.is_empty()

func _step_to(target: Vector3, speed: float, delta: float) -> bool:
	_face(target, delta * 5.0)
	global_position = global_position.move_toward(target, speed * delta)
	return global_position.distance_to(target) < ARRIVE_M

func _face(target: Vector3, weight: float) -> void:
	var dir := target - global_position
	if Vector2(dir.x, dir.z).length_squared() > 0.01:
		rotation.y = lerp_angle(rotation.y, atan2(-dir.x, -dir.z), minf(weight, 1.0))

func _tick_punch(delta: float) -> void:
	var every := float(CLICKS.get(_state, 0.0))
	if every <= 0.0:
		_click_in = 0.3
		return
	_click_in -= delta
	if _click_in <= 0.0:
		_click_in = every
		AudioManager.play_at("punch", global_position + EYE, 24.0)
		_figure.click()

func _catch() -> void:
	for spot in _spots:
		if spot.has_player():
			spot.times_found += 1
	if GameState.is_gentle():
		EventBus.vo_flush_requested.emit()
		EventBus.vo_answer_requested.emit("speaker.conductor", "vo.caught")
		# En tranquila te pica el billete, se inclina y se va por su pie.
		_figure.click()
		if once:
			GameState.set_flag(stop_flag)
		else:
			repel()
		return
	if GameState.has_flag("amulet") and not GameState.has_flag("amulet_used"):
		GameState.set_flag("amulet_used")
		EventBus.amulet_broken.emit()
		repel()
		return
	GameState.recent_catches += 1
	EventBus.player_caught.emit(self)

func _build_debug_cone() -> void:
	_cone = MeshInstance3D.new()
	var tri := ImmediateMesh.new()
	var half := deg_to_rad(Tuning.conductor_cone_deg)
	tri.surface_begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in 12:
		var a := lerpf(-half, half, float(i) / 12.0)
		var b := lerpf(-half, half, float(i + 1) / 12.0)
		tri.surface_add_vertex(Vector3.ZERO)
		tri.surface_add_vertex(Vector3(sin(a), 0.0, -cos(a)) * Tuning.conductor_sight_m)
		tri.surface_add_vertex(Vector3(sin(b), 0.0, -cos(b)) * Tuning.conductor_sight_m)
	tri.surface_end()
	_cone.mesh = tri
	var mat := StandardMaterial3D.new()
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.albedo_color = Color(0.3, 1.0, 0.95, 0.22)
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	_cone.material_override = mat
	_cone.position.y = 0.15
	_cone.visible = GameState.debug_show_cones
	add_child(_cone)
