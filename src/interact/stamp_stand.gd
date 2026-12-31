class_name StampStand
extends Interactable
## Mesa con el sello del lugar, como las de las estaciones. Cada sello se queda para siempre en el cuaderno del menú.

@export var stamp_id: String = ""

func _on_used(_player: Node3D) -> void:
	EventBus.stamp_requested.emit(stamp_id)
