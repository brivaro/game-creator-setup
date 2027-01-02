class_name LanternRig
extends Node3D
## Mano derecha con el farolillo: cuelga del puño como un péndulo, se alza al encenderlo y baja al apagarlo.
## No existe hasta que se encuentra en casa de Mio.

const HAND: PackedScene = preload("res://assets/world/props/hand_lantern.glb")
const LANTERN: PackedScene = preload("res://assets/world/props/lantern.glb")
const REST: Vector3 = Vector3(0.25, -0.05, -0.56)
const LOWERED: Vector3 = Vector3(0.31, -0.30, -0.48)
const AWAY: Vector3 = Vector3(0.36, -0.85, -0.30)

var _light: OmniLight3D
var _hang: Node3D
var _paper: StandardMaterial3D
var _pos: Vector3 = AWAY
var _swing: Vector2 = Vector2.ZERO
var _swing_v: Vector2 = Vector2.ZERO
var _phase: float = 0.0
var _power: float = 0.0
var _dropped: bool = false

func _ready() -> void:
	var hand := HAND.instantiate() as Node3D
	hand.rotation = Vector3(0.10, 0.16, 0.0)
	add_child(hand)
	_hang = Node3D.new()
	_hang.position = Vector3(0.0, -0.018, -0.026)
	add_child(_hang)
	_hang.add_child(LANTERN.instantiate())
	_paper = (WorldMaterials.get_material("lantern_paper") as StandardMaterial3D).duplicate() as StandardMaterial3D
	WorldMaterials.apply(self)
	_make_viewmodel(self)
	_light = OmniLight3D.new()
	_light.position = Vector3(0.0, -0.24, 0.0)
	_light.light_color = Tuning.lantern_color
	_light.omni_attenuation = 1.25
	_light.shadow_enabled = true
	_light.shadow_blur = 1.6
	_hang.add_child(_light)
	position = AWAY
	EventBus.flag_set.connect(func(flag: String) -> void:
		if flag == "has_lantern" and not GameState.lantern_on:
			toggle()
		elif flag == "visit_over" and GameState.needs_candle():
			_lose_candle()
	)

func _lose_candle() -> void:
	if GameState.lantern_on:
		GameState.lantern_on = false
		EventBus.lantern_toggled.emit(false)
		AudioManager.play_ui("snuff")
	EventBus.vo_line_requested.emit("speaker.protagonist", "vo.ch6.no_candle")

func toggle() -> void:
	if _dropped:
		return
	if GameState.needs_candle():
		AudioManager.play_ui("snuff")
		return
	GameState.lantern_on = not GameState.lantern_on
	EventBus.lantern_toggled.emit(GameState.lantern_on)

## Deja el farolillo encendido en el suelo, delante del jugador, y se queda a oscuras.
func drop(player: PlayerController) -> void:
	if _dropped or not GameState.has_flag("has_lantern") or GameState.needs_candle() or not player.is_on_floor():
		return
	# El asa tiene que caber y la base debe apoyarse en suelo transitable.
	var space := player.get_world_3d().direct_space_state
	var start := player.global_position + Vector3.UP * 0.5
	var forward := -Basis(Vector3.UP, player.look_yaw()).z
	var at := start + forward * Tuning.LANTERN_DROP_M
	var ray := PhysicsRayQueryParameters3D.create(start, at + forward * Tuning.LANTERN_CLEARANCE_M, 1)
	if not space.intersect_ray(ray).is_empty():
		return
	ray.from = at
	ray.to = at + Vector3.DOWN
	var hit := space.intersect_ray(ray)
	if hit.is_empty() or (hit["normal"] as Vector3).y < 0.85:
		return
	var ground: Vector3 = hit["position"]
	var clearance := PhysicsShapeQueryParameters3D.new()
	var shape := SphereShape3D.new()
	shape.radius = Tuning.LANTERN_CLEARANCE_M
	clearance.shape = shape
	clearance.collision_mask = 1
	clearance.transform = Transform3D(Basis.IDENTITY, ground + Vector3.UP * 0.17)
	if not space.intersect_shape(clearance, 1).is_empty():
		return
	_dropped = true
	if GameState.lantern_on:
		GameState.lantern_on = false
		EventBus.lantern_toggled.emit(false)
	var lantern := DroppedLantern.new()
	player.get_parent().add_child(lantern)
	lantern.global_position = ground
	AudioManager.play_at("lantern", lantern.global_position)

func pick_up(lit: bool) -> void:
	_dropped = false
	if lit != GameState.lantern_on:
		toggle()

## Al reaparecer, el farolillo vuelve a la mano aunque se quedara atrás.
func recover() -> void:
	for node in get_tree().get_nodes_in_group("bait"):
		if node is DroppedLantern:
			(node as DroppedLantern).enabled = false
		node.queue_free()
	_dropped = false

func update_sway(delta: float, speed: float, look: Vector2) -> void:
	var owned := GameState.has_flag("has_lantern") and not _dropped
	visible = owned
	if not owned:
		return
	var target := REST if GameState.lantern_on else LOWERED
	if GameState.diary_open or GameState.note_open:
		target = AWAY
	_phase += delta * (1.3 + speed * 2.3)
	var step := clampf(speed / 2.6, 0.0, 1.6)
	target += Vector3(cos(_phase * 0.5) * 0.007, absf(sin(_phase)) * -0.010, 0.0) * step + Vector3(0.0, sin(_phase * 0.4) * 0.003, 0.0)
	target += Vector3(clampf(-look.x * 0.0022, -0.035, 0.035), clampf(look.y * 0.0018, -0.025, 0.025), 0.0)
	_pos = _pos.lerp(target, minf(delta * 7.0, 1.0))
	position = _pos

	# Péndulo amortiguado: la mano tira y el farol llega tarde.
	var pull := Vector2(clampf(look.x * 0.0016, -0.05, 0.05) + cos(_phase * 0.5) * 0.010 * step, sin(_phase) * 0.012 * step)
	_swing_v += (-_swing * 46.0 - _swing_v * 3.4) * delta + pull * delta * 60.0
	_swing += _swing_v * delta
	_swing = _swing.limit_length(0.5)
	# Cuelga siempre a plomo aunque se mire arriba o abajo.
	var camera_pitch := (get_parent() as Node3D).rotation.x
	_hang.rotation = Vector3(-camera_pitch + _swing.y, 0.0, _swing.x)

	_power = move_toward(_power, 1.0 if GameState.lantern_on else 0.0, delta * (2.6 if GameState.lantern_on else 5.0))
	var t := Time.get_ticks_msec() * 0.001
	var flicker := 1.0 + 0.05 * sin(t * 8.1) + 0.03 * sin(t * 19.3) + 0.03 * sin(t * 3.3)
	_light.visible = _power > 0.01
	_light.light_energy = Tuning.lantern_energy * _power * flicker
	_light.omni_range = Tuning.lantern_range_m
	_paper.emission_energy_multiplier = 1.05 * _power * flicker

## Materiales propios con recorte de profundidad comprimido: la mano nunca atraviesa una pared.
func _make_viewmodel(root: Node3D) -> void:
	for node in root.find_children("*", "MeshInstance3D", true, false):
		var mesh := node as MeshInstance3D
		mesh.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		for i in mesh.mesh.get_surface_count():
			var source := mesh.mesh.surface_get_material(i) as StandardMaterial3D
			if source == null:
				continue
			var mat := _paper if source.resource_name == "lantern_paper" else source.duplicate() as StandardMaterial3D
			mat.use_z_clip_scale = true
			mat.z_clip_scale = 0.35
			mesh.set_surface_override_material(i, mat)
