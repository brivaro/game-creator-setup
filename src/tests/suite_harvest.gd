extends Node
## Se recorre la colisión importada, sin teletransportar al niño entre peldaños.

const FOOT := Vector3(-26.766, 3.56, -73.502)
const LANDING := Vector3(-28.852, 6.06, -76.915)

var _failed: int = 0

func run() -> int:
	var fields := (load("res://assets/world/regions/arrozales.glb") as PackedScene).instantiate()
	add_child(fields)
	var player := (load("res://src/player/player.tscn") as PackedScene).instantiate() as PlayerController
	add_child(player)
	player.set_physics_process(false)
	player.set_child(true)
	await get_tree().physics_frame
	var along := (LANDING - FOOT).slide(Vector3.UP).normalized()
	for offset: float in [0.0, -0.12, 0.12]:
		var side := along.cross(Vector3.UP) * offset
		await _walk(player, FOOT + side, LANDING + side)
		await _walk(player, LANDING + side, FOOT + side)
	fields.free()
	_look_back(player)
	_chase(player)
	await _dial()
	_rain()
	player.free()
	return _failed

func _rain() -> void:
	var weather := Weather.new()
	weather.set_physics_process(false)
	add_child(weather)
	var road := WorldMaterials.get_material("asphalt") as ShaderMaterial
	if not road or not road.get_shader_parameter("tex_noise"):
		push_error("El asfalto repite una única muestra sin variación espacial")
		_failed += 1
	else:
		weather.level = 1.0
		weather._dry_ground(0.1)
		if road.get_shader_parameter("wetness") != 1.0:
			_failed += 1
		weather.level = 0.0
		weather._dry_ground(Tuning.DRY_SECONDS)
		if road.get_shader_parameter("wetness") != 0.0:
			_failed += 1
	var splash := weather._make_splash()
	var surface: Array = splash.draw_pass_1.surface_get_arrays(0)
	var vertices: PackedVector3Array = surface[Mesh.ARRAY_VERTEX]
	var tops := 0
	for point in vertices:
		if point.y > 0.01:
			tops += 1
	if tops != 3 or not "INSTANCE_CUSTOM.y" in Weather.RING.code:
		_failed += 1
		push_error("La lluvia necesita tres gotas y la edad del impacto")
	weather.free()

func _dial() -> void:
	var lever := SwitchLever.new()
	var wheel := Node3D.new()
	wheel.name = "Visual"
	lever.add_child(wheel)
	lever.show_digit = true
	lever.states = 10
	add_child(lever)
	for turn in 10:
		lever._on_used(null)
		if lever._digit.position.y == 0.0 or lever._digit.text != str((turn + 1) % 10):
			_failed += 1
	await get_tree().create_timer(0.35).timeout
	if lever.state != 0 or absf(lever._digit.position.y) > 0.0001:
		_failed += 1
		push_error("El número no vuelve al centro tras pasar de 9 a 0")
	lever.free()

func _look_back(player: PlayerController) -> void:
	var bike := Bicycle.new()
	var visual := Node3D.new()
	visual.name = "Visual"
	bike.add_child(visual)
	bike.remembers = false
	add_child(bike)
	player.teleport_to(Vector3.ZERO, 0.0)
	for direction: float in [-1.0, 1.0]:
		bike._heading = 0.0
		bike._steer = 0.0
		for tick in 150:
			player._set_look(direction * PI * minf(tick / 25.0, 1.0), 0.0)
			bike.drive(player, Vector2.UP, 1.0 / 60.0)
		print("Mirada atrás, giro de la bici ", rad_to_deg(bike._heading))
		if absf(bike._heading) > deg_to_rad(20.0):
			_failed += 1
			push_error("Mirar atrás cambia de sentido la bici")
	bike.free()

func _chase(player: PlayerController) -> void:
	GameState.in_gameplay = true
	GameState.difficulty = 0
	var chase := NightChaser.new()
	add_child(chase)
	chase.set_physics_process(false)
	player.global_position = Vector3.ZERO
	chase.start(PackedVector3Array([Vector3.ZERO, Vector3.FORWARD * 20.0]), player)
	var farthest := 0.0
	var worst := 0.0
	for tick in 1320:
		# La calle gira en sentido opuesto a la ruta prevista y vuelve por el mismo puente.
		player.global_position.x = clampf(minf(tick, 960 - tick) / 15.0, 0.0, 16.0)
		var before := chase.global_position
		chase._physics_process(1.0 / 60.0)
		worst = maxf(worst, before.distance_to(chase.global_position))
		farthest = maxf(farthest, chase.global_position.x)
	print("Desvío ", farthest, " vuelta ", chase.global_position.x, " salto ", worst)
	if farthest < 10.9 or chase.global_position.x > 5.1 or worst > Tuning.NIGHT_CHASE_FAR_MPS / 60.0 + 0.001:
		_failed += 1
		push_error("El Revisor pierde el rastro fuera del eje de la carretera o salta")
	chase.free()
	GameState.in_gameplay = false

func _walk(player: PlayerController, start: Vector3, end: Vector3) -> void:
	player.global_position = start + Vector3.UP * 0.03
	player.velocity = Vector3.ZERO
	var along := (end - start).slide(Vector3.UP).normalized()
	var worst := 0.0
	for tick in 300:
		await get_tree().physics_frame
		var previous := player.global_position
		var down := -0.1 if player.is_on_floor() else player.velocity.y - Tuning.gravity_mps2 / 60.0
		player.velocity = along * 1.65 + Vector3.UP * down
		player.move_on_path()
		worst = maxf(worst, absf(player.global_position.y - previous.y))
		if (end - player.global_position).dot(along) < 0.04:
			break
	var miss := player.global_position.distance_to(end)
	print("Escalera ", start, " -> ", player.global_position, " error=", miss, " salto=", worst)
	if miss > 0.12 or worst > Tuning.MAX_STEP_M:
		_failed += 1
		push_error("Bloqueo o salto entre %s y %s" % [start, end])
