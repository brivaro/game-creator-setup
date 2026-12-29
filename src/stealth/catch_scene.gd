class_name CatchScene
extends CanvasLayer
## Lo que pasa cuando el Revisor te atrapa. Tres versiones que se van turnando: te devora, te pica o te hace trizas.
## Con los sustos suaves no hay grito, ni primer plano, ni sacudida.

enum Kind { DEVOUR, PUNCH, SHRED }

const SHADER: Shader = preload("res://assets/shaders/ui/shred.gdshader")

static var _turn: int = -1

var _rect: ColorRect
var _mat: ShaderMaterial

func _ready() -> void:
	layer = 40
	_rect = ColorRect.new()
	_rect.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_rect.visible = false
	_mat = ShaderMaterial.new()
	_mat.shader = SHADER
	_rect.material = _mat
	add_child(_rect)

## Termina con la pantalla en negro; quien la llama recoloca al jugador y llama a release().
func play(player: PlayerController, figure: ConductorFigure) -> void:
	if _turn < 0:
		_turn = RunVariation.pick("catch", 3)
	var kind := (_turn % 3) as Kind
	_turn += 1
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
	# Se planta delante, a un brazo, mirando al jugador.
	figure.global_position = Vector3(eye.global_position.x, figure.global_position.y, eye.global_position.z) + flat * 0.95
	figure.global_rotation = Vector3(0.0, atan2(flat.x, flat.z), 0.0)
	figure.reset_physics_interpolation()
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
		figure.animate(get_process_delta_time(), 0.0, 0.8)
		glow.global_position = cam.global_position + Vector3(0.0, -0.55, 0.0) - cam.global_basis.z * 0.25
		glow.light_energy = 1.1 * k
		cam.global_transform = from.interpolate_with(from.looking_at(face.call() as Vector3, Vector3.UP), k)
	)
	await _run(0.55, func(_t: float) -> void:
		figure.animate(get_process_delta_time(), 0.0, 0.8)
		cam.look_at(face.call() as Vector3, Vector3.UP)
	)

	if full:
		AudioManager.play_ui("catch_scream")
	else:
		AudioManager.play_ui("punch")
	# Te coge la cabeza con las dos manos y te levanta hasta su cara. Del abrigo salen las otras.
	if full:
		figure.hold("hold", 12.0)
	var low := cam.global_position
	await _run(0.62, func(t: float) -> void:
		var k := 1.0 - pow(1.0 - t, 3.0)
		figure.animate(get_process_delta_time(), 0.0, 1.0)
		var high := (face.call() as Vector3) - flat * (0.42 if full else 0.80) - Vector3(0.0, 0.03, 0.0)
		var shake := Vector3(randf_range(-1.0, 1.0), randf_range(-1.0, 1.0), 0.0) * (0.012 * GameState.screen_shake_scale if full else 0.0)
		cam.global_position = low.lerp(high, k) + shake
		cam.look_at(face.call() as Vector3, Vector3.UP)
		cam.fov = lerpf(eye.fov, 58.0, k)
		glow.global_position = cam.global_position + Vector3(0.0, -0.30, 0.0)
	)
	EventBus.vo_line_requested.emit("speaker.conductor", "vo.caught")
	await _run(0.30 if full else 0.7, func(_t: float) -> void: figure.animate(get_process_delta_time(), 0.0, 1.0))

	_rect.visible = true
	match kind:
		Kind.DEVOUR:
			_mat.set_shader_parameter("mode", 1)
			_mat.set_shader_parameter("amount", 0.0)
			AudioManager.play_ui("catch_tear")
			var start := cam.global_position
			await _run(0.38, func(t: float) -> void:
				figure.animate(get_process_delta_time(), 0.0, 1.0)
				figure.set_mouth(0.25 * t)
				cam.global_position = start.lerp(figure.mouth_position(), t * t)
				cam.fov = lerpf(58.0, 100.0, t * t)
				_mat.set_shader_parameter("amount", 1.0 if t > 0.96 else 0.0)
			)
		Kind.PUNCH:
			_mat.set_shader_parameter("mode", 1)
			for i in 6:
				_mat.set_shader_parameter("amount", (float(i) + 0.8) / 7.0)
				figure.click()
				AudioManager.play_ui("punch")
				await get_tree().create_timer(0.20 - 0.022 * float(i)).timeout
			await _run(0.22, func(t: float) -> void: _mat.set_shader_parameter("amount", lerpf(0.86, 1.0, t)))
		Kind.SHRED:
			_mat.set_shader_parameter("mode", 0)
			AudioManager.play_ui("catch_tear")
			await _run(0.95, func(t: float) -> void: _mat.set_shader_parameter("amount", t))
	# Negro limpio hasta que el jugador reaparece.
	_rect.material = null
	_rect.color = Color.BLACK
	figure.set_mouth(0.0)
	figure.pose_now("idle")
	# El cuerpo vuelve a colgar de quien lo mueve.
	figure.transform = Transform3D.IDENTITY
	eye.make_current()
	cam.queue_free()
	glow.queue_free()
	await get_tree().create_timer(0.7).timeout

func release() -> void:
	var tw := create_tween()
	tw.tween_property(_rect, "color:a", 0.0, 0.9)
	tw.tween_callback(func() -> void:
		_rect.visible = false
		_rect.color = Color.WHITE
		_rect.material = _mat
	)

func _run(seconds: float, step: Callable) -> void:
	var t := 0.0
	while t < 1.0:
		t = minf(1.0, t + get_process_delta_time() / seconds)
		step.call(t)
		await get_tree().process_frame
