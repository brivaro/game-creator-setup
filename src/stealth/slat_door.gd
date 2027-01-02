class_name SlatDoor
extends Interactable
## Puerta corredera de celosía de un escondite. Se corre desde dentro o desde fuera, deja mirar entre los listones y,
## cerrada, tapa a quien esté detrás. El Revisor puede correrla él, despacio.

const OPEN_KEY: String = "ui.action.open"
const SHUT_KEY: String = "ui.action.close"

## Lo que se corre al abrirse del todo, en su propio sistema; la pieza se coloca cerrada.
@export var slide: Vector3 = Vector3.ZERO
@export var width: float = 0.96
## Escondite que tapa, entre sus hermanos.
@export var spot: String = ""

var _home: Transform3D
var _open: float = 1.0
var _motion: Tween
var _busy: bool = false
var _searching: bool = false
var resisted: bool = false
var _shown: String = ""

func _ready() -> void:
	super._ready()
	_home = transform
	_place(1.0)
	_link.call_deferred()

func _link() -> void:
	var place := get_parent().get_node_or_null(spot) as HideSpot
	if place:
		place.door = self

func can_interact() -> bool:
	return (not _busy or (_searching and not resisted and not is_shut())) and super.can_interact()

## 0 cerrada, 1 abierta.
func openness() -> float:
	return _open

func is_shut() -> bool:
	return _open < 0.05

## Centro del hueco que deja al abrirse, a la altura de height sobre el suelo.
func gap(amount: float, height: float) -> Vector3:
	return (get_parent() as Node3D).global_transform * _home * Vector3(signf(-slide.x) * width * 0.5 + slide.x * amount * 0.5, height, 0.0)

## Hacia fuera del escondite.
func outward() -> Vector3:
	return global_basis.z

func _on_used(_player: Node3D) -> void:
	if _searching:
		resisted = true
		push(0.0, Tuning.SLAT_DOOR_SEC)
		return
	push(1.0 if _open < 0.5 else 0.0, Tuning.SLAT_DOOR_SEC)
	# Correrla con él cerca se oye.
	get_tree().call_group("conductor", "notice", global_position)

## Solo el registro del Revisor admite que se interrumpa la apertura.
func push(amount: float, seconds: float) -> void:
	_busy = true
	AudioManager.play_at("slat_slide" if seconds < 1.5 else "slat_slow", global_position + Vector3.UP, 12.0)
	if _motion and _motion.is_valid():
		_motion.kill()
	_motion = create_tween().set_process_mode(Tween.TWEEN_PROCESS_PHYSICS).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	_motion.tween_method(_place, _open, amount, seconds)
	_motion.tween_callback(func() -> void: _busy = false)

## Desde dentro se puede interrumpir el registro en cuanto asoma la rendija.
func grab(on: bool) -> void:
	_searching = on
	if on:
		resisted = false

func _place(amount: float) -> void:
	_open = amount
	transform = _home * Transform3D(Basis.IDENTITY, slide * amount)
	action_key = SHUT_KEY if amount > 0.5 or (_searching and not is_shut()) else OPEN_KEY

func set_focused(focused: bool) -> void:
	super.set_focused(focused)
	set_process(focused)

## El aviso en pantalla cambia al correrla sin dejar de mirarla.
func _process(_delta: float) -> void:
	if action_key != _shown:
		_shown = action_key
		EventBus.prompt_changed.emit(action_key)
