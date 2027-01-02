class_name TravelBody
extends Node3D
## Cuerpo en primera persona. La biela manda sobre los pies y el manillar sobre los codos.
## La cabeza y los brazos caídos solo los ven el espejo y el modo foto; a pie, el modo foto enseña la figura entera.

## Estatura: el cuerpo entero se encoge con ella.
var stature: float = 1.0
var _skull: Node3D
var _arms: Node3D
var _whole: Node3D
var _stance: String = ""
var _shirt: Node3D
var _thighs: Array[Node3D] = []
var _shins: Array[Node3D] = []
var _shoes: Array[Node3D] = []
var _sleeves: Array[Node3D] = []
var _cycle: float = 0.0
var _stride: float = 0.0
var _direction := Vector3.FORWARD

func _ready() -> void:
	_shirt = _part("shirt")
	_skull = _part("head")
	_arms = _part("arms")
	for piece: Node3D in [_skull, _arms]:
		for mesh in piece.find_children("*", "MeshInstance3D", true, false):
			(mesh as MeshInstance3D).layers = HauntedMirror.MIRROR_LAYER
	for i in 2:
		_thighs.append(_part("thigh"))
		_shins.append(_part("shin"))
		_shoes.append(_part("shoe"))
		_sleeves.append(_part("sleeve"))
	visible = false
	EventBus.photo_mode_changed.connect(_on_photo_mode)

## Con el juego en pausa y a pie, las piezas de mirar hacia abajo dejan sitio a la figura entera. Al volver, la
## siguiente pose las recoloca.
func _on_photo_mode(on: bool) -> void:
	if on == (_whole != null) or (on and (not visible or _stance.is_empty())):
		return
	for piece: Node3D in get_children():
		piece.visible = not on
	if not on:
		_whole.queue_free()
		_whole = null
		return
	var figure := "jizo_child" if stature < 1.0 else "self_" + _stance
	_whole = (load("res://assets/world/props/%s.glb" % figure) as PackedScene).instantiate() as Node3D
	_whole.scale = Vector3.ONE / stature
	add_child(_whole)
	WorldMaterials.apply(_whole)

func _part(id: String) -> Node3D:
	var piece := (load("res://assets/world/props/travel_%s.glb" % id) as PackedScene).instantiate() as Node3D
	add_child(piece)
	WorldMaterials.apply(piece)
	for mesh in piece.find_children("*", "MeshInstance3D", true, false):
		(mesh as MeshInstance3D).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return piece

func pose(player: CharacterBody3D, rig: CameraRig, bike: Bicycle, seated: bool, delta: float, seat_turn: float = 0.0) -> void:
	var eye := rig.position.y / stature
	var pelvis := Vector3(0, clampf(eye - 0.67, 0.44, 0.92), 0.116)
	var chest := Vector3(rig.position.x, eye - 0.24, 0.22)
	if bike:
		global_transform = bike.body_frame()
		pelvis = Vector3(0, 0.89, 0.415)
		chest = pelvis + Vector3(0, 0.315, 0.115) * stature
	else:
		transform = Transform3D(Basis(Vector3.UP, seat_turn).scaled(Vector3.ONE * stature), Vector3.ZERO)
		if seated:
			pelvis = Vector3(0, 0.54, 0.04)
			chest.z = 0.14
		else:
			var crouch := smoothstep(1.46, 0.92, eye)
			pelvis.y = maxf(pelvis.y, 0.59)
			pelvis.z += 0.095 * crouch
			chest.z -= 0.055 * crouch
		var local := player.basis.inverse() * player.velocity
		local.y = 0.0
		var speed := local.length()
		if speed > 0.05:
			_direction = local / speed
		_stride = move_toward(_stride, minf(speed * 0.095, 0.33), delta * 1.7)
		_cycle += delta * speed * 3.65
	_span(_shirt, pelvis, chest, 0.46)
	_stance = "" if bike or seated else "stand" if eye > Tuning.PHOTO_UPRIGHT_EYE_M else "crouch"
	_skull.position = chest
	_arms.visible = bike == null
	_arms.position = chest
	for i in 2:
		var side := -1.0 if i == 0 else 1.0
		var hip := pelvis + Vector3(side * 0.091, 0, 0)
		var ankle := Vector3(side * 0.117, 0.098, -0.07)
		_sleeves[i].visible = bike != null
		if bike:
			ankle = bike.pedal(side) + Vector3(0, 0.118, 0.075)
			_span(_sleeves[i], bike.elbow(side), chest + Vector3(side * 0.155, 0, -0.036) * stature, 0.32)
		elif seated:
			ankle.z = -0.43
		else:
			ankle += _direction * (side * sin(_cycle) * _stride)
			ankle.y += maxf(0.0, side * cos(_cycle)) * _stride * 0.32
		var axis := ankle - hip
		var bend := Vector3(side * 0.115, 0, -1).slide(axis.normalized()).normalized()
		var knee := (hip + ankle) * 0.5 + bend * sqrt(maxf(0.0004, 0.423 * 0.423 - axis.length_squared() * 0.25))
		_span(_thighs[i], knee, hip, 0.42)
		_span(_shins[i], ankle, knee, 0.42)
		_shoes[i].position = ankle
		_shoes[i].rotation.y = -side * 0.065

func _span(piece: Node3D, start: Vector3, end: Vector3, length_m: float) -> void:
	var axis := end - start
	var y := axis.normalized()
	var z := Vector3.RIGHT.cross(y).normalized()
	piece.transform = Transform3D(Basis(y.cross(z), axis / length_m, z), start)
