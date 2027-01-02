class_name IceStore
extends Node3D
## La cámara de hielo de la lonja: encierra un momento, deja oír dos chasquidos fuera y cuelga un chubasquero
## de más, que falta en cuanto se pasa de largo. Más tarde reconoce las cosas de los cinco nombres.
## El origen está en el centro del suelo de la cámara.

## Medio ancho y medio fondo del interior.
@export var half_size: Vector2 = Vector2(3.1, 2.3)
## Dónde cuelga el fluorescente y dónde suenan los chasquidos.
@export var light_offset: Vector3 = Vector3.ZERO
@export var click_far: Vector3 = Vector3.ZERO
@export var click_near: Vector3 = Vector3.ZERO

## Cosa de cada nombre: la bandera de tenerla y lo que se recuerda al cogerla.
const BELONGINGS: Dictionary = {
	"lost_kokeshi": "vo.market.name_hana", "lost_watch": "vo.market.name_genzo", "lost_bento": "vo.market.name_kiyo",
	"lost_harmonica": "vo.market.name_satoru", "lost_comb": "vo.market.name_otsune",
}
const DROP_FALL_M: float = 1.98
## Altura del bajo del chubasquero respecto al gancho y tamaño de su vuelo.
const HEM_Y: float = -1.17

var _coat: Node3D
var _tube: Node3D
var _light: OmniLight3D
var _drops: Array[Node3D] = []
var _time: float = 0.0
var _linger: float = 0.0
var _shut_for: float = 0.0
var _clicks: int = 0
var _lever_for: float = 0.0
var _passed: bool = false
var _drip_in: float = 0.0

func _ready() -> void:
	_coat = get_node("Coat") as Node3D
	_tube = get_node("Tube") as Node3D
	for i in 5:
		_drops.append(get_node("Drop%d" % i) as Node3D)
	_light = OmniLight3D.new()
	_light.position = light_offset
	_light.light_color = Color(0.86, 0.91, 1.0)
	_light.light_energy = Tuning.ICE_LIGHT_ENERGY
	_light.omni_range = Tuning.ICE_LIGHT_RANGE_M
	add_child(_light)
	# Al cargar, la puerta ya cerrada no vuelve a contar lo que ya se oyó.
	if GameState.has_flag("ice_clicked"):
		_clicks = 2
	if GameState.has_flag("ice_shut"):
		_shut_for = Tuning.ICE_DOOR_SEC
	_show_coat(GameState.has_flag("ice_shut") and not GameState.has_flag("ice_coat_gone"))
	EventBus.flag_set.connect(_on_flag)

func _on_flag(name_: String) -> void:
	if name_ == "names_known":
		for flag: String in BELONGINGS:
			if GameState.has_flag(flag):
				_say("vo.market.names_have")
				return
	elif BELONGINGS.has(name_) and GameState.has_flag("names_known"):
		_say(BELONGINGS[name_])

func _say(key: String) -> void:
	EventBus.vo_line_requested.emit("speaker.protagonist", key)

func _show_coat(shown: bool) -> void:
	_coat.visible = shown
	for drop in _drops:
		drop.visible = shown

func _physics_process(delta: float) -> void:
	var player := get_tree().get_first_node_in_group("player") as Node3D
	if player == null or not GameState.in_gameplay:
		return
	var local := player.global_position - global_position
	var inside := absf(local.x) < half_size.x and absf(local.z) < half_size.y and absf(local.y) < 1.5
	_time += delta
	_flicker(local.length())
	if not GameState.has_flag("ice_shut"):
		# Se cierra cuando ya estás al fondo, mirando la repisa.
		if GameState.has_flag("ice_open") and inside and local.z < 0.1:
			_linger += delta
			if _linger >= Tuning.ICE_LINGER_SEC:
				GameState.set_flag("ice_shut")
				AudioManager.play_at("creak_long", global_position + click_near, 14.0)
				AudioManager.hush(Tuning.ICE_CLICK_SEC + Tuning.ICE_CLICK_GAP_SEC + 2.0)
		else:
			_linger = 0.0
	elif not GameState.has_flag("ice_freed"):
		_shut(delta, inside)
	elif not GameState.has_flag("ice_coat_gone"):
		_watch_coat(delta, player, inside)
	elif not GameState.has_flag("ice_gone_said") and _sees(_coat.global_position + Vector3.DOWN * 0.6) and player.global_position.distance_to(_coat.global_position) < Tuning.ICE_COAT_PASS_M + 1.5:
		GameState.set_flag("ice_gone_said")
		_say("vo.market.gone")

## Puerta cerrada: portazo, el chubasquero de más, los dos chasquidos y la palanca.
func _shut(delta: float, inside: bool) -> void:
	# Quien carga la partida fuera encuentra la puerta abierta: la cámara nunca deja a nadie sin salida.
	if not inside:
		GameState.set_flag("ice_freed")
		# Si la hilera está a la vista, no se cuelga nada delante de los ojos.
		if _sees(_coat.global_position + Vector3.DOWN * 0.6):
			GameState.set_flag("ice_gone_said")
			GameState.set_flag("ice_coat_gone")
		else:
			_show_coat(true)
		return
	var before := _shut_for
	_shut_for += delta
	if before < Tuning.ICE_DOOR_SEC and _shut_for >= Tuning.ICE_DOOR_SEC:
		AudioManager.play_at("door_slam", global_position + click_near, 16.0)
		_show_coat(true)
	if _clicks == 0 and _shut_for >= Tuning.ICE_CLICK_SEC:
		_clicks = 1
		AudioManager.play_at("punch", global_position + click_far, 18.0)
	elif _clicks == 1 and _shut_for >= Tuning.ICE_CLICK_SEC + Tuning.ICE_CLICK_GAP_SEC:
		_clicks = 2
		AudioManager.play_at("punch", global_position + click_near, 18.0)
		_say("vo.market.click")
		GameState.set_flag("ice_clicked")
	if GameState.has_flag("ice_lever"):
		_lever_for += delta
		if _lever_for >= Tuning.ICE_LEVER_SEC:
			GameState.set_flag("ice_freed")

func _watch_coat(delta: float, player: Node3D, inside: bool) -> void:
	var hook := _coat.global_position
	var distance := Vector2(player.global_position.x - hook.x, player.global_position.z - hook.z).length()
	var seen := _sees(hook) or _sees(hook + Vector3.DOWN * 0.6) or _sees(hook + Vector3.DOWN * 1.15)
	if not inside and distance < Tuning.ICE_COAT_PASS_M:
		_passed = true
	if seen and not inside and distance < Tuning.ICE_COAT_LOOK_M and not GameState.has_flag("ice_coat_seen"):
		GameState.set_flag("ice_coat_seen")
		_say("vo.market.coat")
	# Solo falta cuando no se está mirando.
	if not inside and not seen and (_passed and distance > Tuning.ICE_COAT_GONE_M or distance > Tuning.ICE_COAT_GONE_M * 3.0):
		GameState.set_flag("ice_coat_gone")
		_show_coat(false)
		return
	_drip(delta, distance)

func _sees(point: Vector3) -> bool:
	var camera := get_viewport().get_camera_3d()
	return camera != null and camera.is_position_in_frustum(point)

## Cinco gotas que caen del bajo una detrás de otra, y se oyen.
func _drip(delta: float, distance: float) -> void:
	for i in _drops.size():
		var fall := fmod(_time / Tuning.ICE_DRIP_SEC + float(i) * 0.37, 1.0)
		var drop := _drops[i]
		drop.position.y = _coat.position.y + HEM_Y - (DROP_FALL_M + HEM_Y) * fall * fall
	_drip_in -= delta
	if _drip_in <= 0.0 and distance < Tuning.ICE_COAT_PASS_M + 1.5:
		_drip_in = Tuning.ICE_DRIP_SEC
		AudioManager.play_at("drip", _coat.global_position + Vector3.DOWN * 1.9, 6.0)

## El fluorescente falla cada pocos segundos y se apaga un instante con el portazo.
func _flicker(distance: float) -> void:
	if distance > 30.0:
		return
	var lit := 1.0
	if fmod(_time, 5.3) < 0.34 and int(_time * 24.0) % 3 != 0:
		lit = 0.18
	if GameState.has_flag("ice_shut") and _shut_for >= Tuning.ICE_DOOR_SEC and _shut_for < Tuning.ICE_DOOR_SEC + 1.1:
		lit = 0.0
	_light.light_energy = Tuning.ICE_LIGHT_ENERGY * lit
	_tube.visible = lit > 0.5
