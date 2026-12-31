class_name CatchScene
extends CanvasLayer
## El Revisor se inclina, pica el billete y la mirada cae con el cuerpo.

var _rect: ColorRect

func _ready() -> void:
	layer = 40
	_rect = ColorRect.new()
	_rect.color = Color.TRANSPARENT
	_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_rect)
	_rect.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)

## Termina con la pantalla en negro; quien la llama recoloca al jugador y llama a release().
func play(player: PlayerController, figure: ConductorFigure) -> void:
	var full := GameState.full_scares
	var eye := player.camera_rig.camera
	var cam := Camera3D.new()
	add_child(cam)
	cam.cull_mask = eye.cull_mask
	cam.fov = eye.fov
	cam.near = 0.02
	cam.global_transform = eye.global_transform
	cam.make_current()

	var flat := figure.global_position - eye.global_position
	flat.y = 0.0
	if flat.length() < 0.05:
		flat = -eye.global_basis.z
	flat = flat.normalized()
	var original := figure.transform
	var start_yaw := figure.global_rotation.y
	var turn_to := atan2(flat.x, flat.z)
	figure.set_mouth(0.0)
	figure.watch(eye.global_position)
	var face := func() -> Vector3: return figure.face_position()
	# Luz fría desde abajo: solo se ve la cara.
	var glow := OmniLight3D.new()
	glow.light_color = Color(0.55, 0.92, 0.90)
	glow.light_energy = 0.0
	glow.omni_range = 2.2
	add_child(glow)

	EventBus.vo_flush_requested.emit()
	AudioManager.hush(3.5)
	AudioManager.play_ui("catch_breath")
	# Abre los brazos y se queda quieto un instante, con la boca todavía tapada.
	figure.hold("grab", 7.0)
	var from := cam.global_transform
	await _run(0.40, func(t: float) -> void:
		var k := smoothstep(0.0, 1.0, t)
		figure.global_rotation.y = lerp_angle(start_yaw, turn_to, k)
		figure.animate(get_process_delta_time(), 0.0, 0.8)
		glow.global_position = cam.global_position + Vector3(0.0, -0.55, 0.0) - cam.global_basis.z * 0.25
		glow.light_energy = 1.1 * k
		cam.global_transform = from.interpolate_with(from.looking_at(face.call() as Vector3, Vector3.UP), k)
	)
	await _run(0.55, func(_t: float) -> void:
		figure.animate(get_process_delta_time(), 0.0, 0.8)
		cam.look_at(face.call() as Vector3, Vector3.UP)
	)

	figure.click()
	AudioManager.play_ui("punch")
	EventBus.vo_line_requested.emit("speaker.conductor", "vo.caught")
	if full:
		figure.hold("hold", 7.0)
	var contact := cam.global_transform
	# La cámara cae sobre su propio eje, sin atravesar al Revisor ni cruzar paredes.
	var floor_y := player.global_position.y + 0.24
	var roll := GameState.screen_shake_scale * 1.12 if full else 0.0
	await _run(0.86 if full else 1.1, func(t: float) -> void:
		var k := t * t
		figure.animate(get_process_delta_time(), 0.0, 0.7)
		var pose := contact
		if full:
			pose.origin.y = lerpf(contact.origin.y, floor_y, k)
			pose.basis = contact.basis * Basis(Vector3.RIGHT, -0.5 * k) * Basis(Vector3.FORWARD, roll * k)
		cam.global_transform = pose
		glow.light_energy = 1.1 * (1.0 - k)
		_rect.color = Color(0, 0, 0, smoothstep(0.48 if full else 0.0, 1.0, t))
	)
	if full:
		AudioManager.play_ui("heartbeat")
	_rect.color = Color.BLACK
	figure.pose_now("idle")
	figure.transform = original
	eye.make_current()
	cam.queue_free()
	glow.queue_free()
	await get_tree().create_timer(0.7, false).timeout

func release() -> void:
	create_tween().tween_property(_rect, "color:a", 0.0, 0.9)

func _run(seconds: float, step: Callable) -> void:
	var t := 0.0
	while t < 1.0:
		if get_tree().paused:
			await get_tree().process_frame
			continue
		t = minf(1.0, t + get_process_delta_time() / seconds)
		step.call(t)
		await get_tree().process_frame
