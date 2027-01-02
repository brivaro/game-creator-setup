class_name FootTrail
extends Node3D
## Alguien que no se ve echa a andar: sus pisadas mojadas aparecen una a una, con su sonido, y se secan detrás.
## A la altura de la mano va lo que se le devolvió, hecho de luz.

const PROP: String = "res://assets/world/props/%s.glb"
## Por viajero: huella, sonido, zancada en metros, pasos por segundo, separación entre pies, altura de la mano y objeto.
const WALKS: Dictionary = {
	"kokeshi": ["print_bare", "foot_bare", 0.46, 4.2, 0.07, 0.48, "kokeshi"],
	"watch": ["print_shoe", "foot_shoe", 0.62, 1.7, 0.10, 0.84, "pocket_watch"],
	"bento": ["print_heel", "foot_heel", 0.52, 2.0, 0.07, 0.92, "bento"],
	"harmonica": ["print_shoe", "foot_shoe", 0.56, 1.5, 0.10, 0.88, "harmonica"],
	"comb": ["print_geta", "foot_geta", 0.44, 1.8, 0.08, 1.02, "comb"],
}
## Cada cuántos pasos apoya el bastón quien lo lleva, y a qué distancia del cuerpo.
const CANE: Dictionary = {"harmonica": 2}
const CANE_M: float = 0.30

var _item: Node3D

## Recorre path de principio a fin. Termina cuando la última pisada se ha secado.
func walk(who: String, path: PackedVector3Array) -> void:
	var spec := WALKS[who] as Array
	var stride := float(spec[2])
	var pause := 1.0 / float(spec[3])
	var length := 0.0
	for i in range(1, path.size()):
		length += path[i].distance_to(path[i - 1])
	_item = _light_of(str(spec[6]))
	_item.global_position = path[0] + Vector3.UP * float(spec[5])
	var steps := int(length / stride)
	for i in steps:
		var at := _along(path, float(i) * stride)
		var ahead := (_along(path, float(i) * stride + 0.2) - at).normalized()
		var side := ahead.cross(Vector3.UP) * float(spec[4]) * (1.0 if i % 2 == 0 else -1.0)
		_stamp(str(spec[0]), at + side, ahead, i % 2 == 0)
		AudioManager.play_at(str(spec[1]), at, 16.0)
		if CANE.has(who) and i % int(CANE[who]) == 0:
			_stamp("print_cane", at + ahead * 0.25 + ahead.cross(Vector3.UP) * CANE_M, ahead, true)
			AudioManager.play_at("foot_cane", at, 16.0)
		var hand := at + ahead * stride + ahead.cross(Vector3.UP) * 0.2 + Vector3.UP * (float(spec[5]) + 0.02 * sin(float(i) * PI))
		_item.create_tween().tween_property(_item, "global_position", hand, pause)
		# Hacia el final, la luz que lleva se pierde en la del amanecer.
		if i == steps - 4:
			_fade(_item, 4.0 * pause)
		await get_tree().create_timer(pause, false).timeout
	await get_tree().create_timer(Tuning.PRINT_DRY_SEC, false).timeout
	queue_free()

func _along(path: PackedVector3Array, metres: float) -> Vector3:
	for i in range(1, path.size()):
		var part := path[i].distance_to(path[i - 1])
		if metres <= part or i == path.size() - 1:
			return path[i - 1].lerp(path[i], metres / maxf(part, 0.001))
		metres -= part
	return path[path.size() - 1]

func _stamp(prop: String, at: Vector3, ahead: Vector3, left: bool) -> void:
	var mark := (load(PROP % prop) as PackedScene).instantiate() as Node3D
	add_child(mark)
	WorldMaterials.apply(mark)
	mark.global_position = at
	mark.rotation.y = atan2(-ahead.x, -ahead.z)
	# La huella está dibujada con el pie derecho.
	if left:
		mark.scale.x = -1.0
	_set_clear(1.0, mark)
	var tw := mark.create_tween()
	tw.tween_method(_set_clear.bind(mark), 1.0, 0.0, 0.12)
	tw.tween_interval(Tuning.PRINT_DRY_SEC * 0.35)
	tw.tween_method(_set_clear.bind(mark), 0.0, 1.0, Tuning.PRINT_DRY_SEC * 0.65)
	tw.tween_callback(mark.queue_free)

func _light_of(prop: String) -> Node3D:
	var node := (load(PROP % prop) as PackedScene).instantiate() as Node3D
	add_child(node)
	var glow := StandardMaterial3D.new()
	glow.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	glow.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	glow.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	glow.albedo_color = Tuning.PRINT_LIGHT
	for child in node.find_children("*", "MeshInstance3D", true, false):
		var mesh := child as MeshInstance3D
		mesh.material_override = glow
		mesh.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_set_clear(1.0, node)
	node.create_tween().tween_method(_set_clear.bind(node), 1.0, 0.0, 1.2)
	return node

func _fade(node: Node3D, seconds: float) -> void:
	node.create_tween().tween_method(_set_clear.bind(node), 0.0, 1.0, seconds)

func _set_clear(amount: float, node: Node3D) -> void:
	for mesh in node.find_children("*", "MeshInstance3D", true, false):
		(mesh as MeshInstance3D).transparency = amount
