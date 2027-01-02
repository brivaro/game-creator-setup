class_name LostTray
extends Interactable
## Bandeja del depósito de objetos perdidos. Al devolver lo de un viajero, su mano suelta el abrigo del Revisor.

@export var lost_id: String = ""
## Punto del túnel, lejos, donde algo suelta el aire tras cada devolución.
@export var breath_at: Vector3 = Vector3.ZERO

func _ready() -> void:
	requires_flag = "lost_" + lost_id
	missing_vo = "vo.depot.missing"
	sets_flag = "back_" + lost_id
	one_shot = true
	super._ready()
	_show_item()

func _on_used(_player: Node3D) -> void:
	AudioManager.play_at("memory", global_position, 16.0)
	AudioManager.play_at("coin", global_position, 10.0)
	EventBus.vo_line_requested.emit("speaker.protagonist", "vo.lost." + lost_id)
	_show_item.call_deferred()
	_check_all.call_deferred()
	_answer.call_deferred()

func _show_item() -> void:
	(get_node("Item") as Node3D).visible = GameState.has_flag(sets_flag)

func _check_all() -> void:
	if GameState.lost_returned() == GameState.LOST.size() and not GameState.has_flag("lost_all"):
		GameState.set_flag("lost_all")
		EventBus.vo_line_requested.emit("speaker.protagonist", "vo.lost.all")

## Primero se para el reloj; después, a lo lejos, algo respira. Con el último, todo calla antes.
func _answer() -> void:
	await get_tree().create_timer(Tuning.DEPOT_CLOCK_STOP_SEC, false).timeout
	if GameState.has_flag("lost_all"):
		AudioManager.hush(Tuning.DEPOT_HUSH_SEC)
	await get_tree().create_timer(Tuning.DEPOT_BREATH_SEC, false).timeout
	AudioManager.play_at("con_breath", breath_at, Tuning.DEPOT_BREATH_REACH_M)
