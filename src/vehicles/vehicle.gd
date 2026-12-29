class_name Vehicle
extends Interactable
## Algo a lo que te subes: mientras lo llevas, es él quien mueve al jugador.

@export var eye_m: float = 1.42

var rider: PlayerController

func can_interact() -> bool:
	return rider == null and super.can_interact()

func _on_used(player: Node3D) -> void:
	board(player as PlayerController)

func board(player: PlayerController) -> void:
	rider = player
	player.mount(self, eye_m)
	_boarded()
	_refresh()

## Mientras lo llevas no tapa lo que hay detrás.
func _refresh() -> void:
	super._refresh()
	if rider:
		collision_layer = 0

## Baja al jugador en el sitio donde esté.
func leave() -> void:
	if rider == null:
		return
	var player := rider
	rider = null
	player.dismount()
	_left(player)
	_refresh()

## El jugador ha reaparecido en otro sitio: el vehículo se queda solo.
func abandon() -> void:
	if rider:
		rider = null
		_left(null)
		_refresh()

## Mueve al jugador un paso de física. input: x lateral, y negativo hacia delante.
func drive(_player: PlayerController, _input: Vector2, _delta: float) -> void:
	pass

func ring() -> void:
	pass

func _boarded() -> void:
	pass

func _left(_player: PlayerController) -> void:
	pass
