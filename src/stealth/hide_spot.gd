class_name HideSpot
extends Area3D
## Refugio natural (bambú espeso, hueco entre contrafuertes). Agachado y sin luz, el Revisor pasa de largo,
## salvo que ya haya encontrado a alguien ahí.

static var _inside: int = 0

var times_found: int = 0
## La puerta que lo cierra, si tiene.
var door: SlatDoor
var _here: bool = false

func _ready() -> void:
	add_to_group("hide_spots")
	collision_layer = 32
	collision_mask = 2
	body_entered.connect(func(_body: Node3D) -> void: _change(true))
	body_exited.connect(func(_body: Node3D) -> void: _change(false))
	tree_exiting.connect(func() -> void: _inside = 0)

func has_player() -> bool:
	return _here

func _change(entered: bool) -> void:
	_here = entered
	_inside = maxi(0, _inside + (1 if entered else -1))
	var hidden_now := _inside > 0
	if hidden_now != GameState.is_hidden:
		GameState.is_hidden = hidden_now
