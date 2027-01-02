class_name ConductorCoat
extends RefCounted
## El faldón del abrigo empapado: ocho cadenas de tres eslabones que pesan, chocan con las piernas y tiran de sus vecinas.
## Los puntos viven en el mundo y no en el cuerpo: por eso el paño llega tarde a un giro, se enrolla y sigue cuando él se para.

const CHAINS: int = 8
const LINKS: int = 3
const STEP_SEC: float = 1.0 / 90.0
const MAX_STEPS: int = 5
const SPEED_LIMIT: float = 9.0
const HEM_UP_M: float = 0.014
## Grosor de la pierna bajo el paño: muslo, rodilla y tobillo.
const LEG_M: Array[float] = [0.100, 0.082, 0.066]
## Cuánto manda la forma cosida en cada altura: arriba el cinturón, abajo casi nada.
const SEWN: Array[float] = [34.0, 11.0, 4.5]
## Lo que puede abrirse o cerrarse respecto a la cadena de al lado.
const SPREAD_MAX: float = 1.34
const SPREAD_MIN: float = 0.46

## Giro de cada hueso respecto a su padre, en orden 0a, 0b, 0c, 1a…
var turns: Array[Quaternion] = []
## Cuánto se aleja el paño de su sitio (0 a 1): sirve para el sonido y las pruebas.
var unrest: float = 0.0

var _rest: PackedVector3Array = PackedVector3Array()
var _dirs: PackedVector3Array = PackedVector3Array()
var _size: PackedFloat32Array = PackedFloat32Array()
var _gap: PackedFloat32Array = PackedFloat32Array()
var _out: PackedVector3Array = PackedVector3Array()
var _at: PackedVector3Array = PackedVector3Array()
var _vel: PackedVector3Array = PackedVector3Array()
var _before: PackedVector3Array = PackedVector3Array()
var _hips: Transform3D
var _live: bool = false
var _time: float = 0.0

## rest: por cada cadena, su anclaje, sus dos articulaciones y la punta, respecto al hueso de la cadera.
func _init(rest: PackedVector3Array) -> void:
	_rest = rest
	for i in CHAINS:
		var flat := Vector3(rest[i * 4 + 3].x, 0.0, rest[i * 4 + 3].z)
		_out.append(flat.normalized())
		for j in LINKS:
			var link := rest[i * 4 + j + 1] - rest[i * 4 + j]
			_dirs.append(link.normalized())
			_size.append(link.length())
			_gap.append(rest[i * 4 + j + 1].distance_to(rest[((i + 1) % CHAINS) * 4 + j + 1]))
			turns.append(Quaternion.IDENTITY)
			_at.append(Vector3.ZERO)
			_vel.append(Vector3.ZERO)
			_before.append(Vector3.ZERO)

## El siguiente fotograma empieza con el paño en su sitio, sin inercia de lo anterior.
func forget() -> void:
	_live = false

## hips: la cadera en el mundo. legs: cadera, rodilla y tobillo de cada pierna, primero la izquierda. wind: aire que le da, en m/s.
## open separa los dos delanteros; loose (0 a 1) suelta la forma cosida para que cuelgue a plomo.
func tick(delta: float, hips: Transform3D, legs: PackedVector3Array, floor_y: float, wind: Vector3, open: float, loose: float) -> void:
	_time += delta
	if not _live:
		_live = true
		_hips = hips
		for i in CHAINS:
			for j in LINKS:
				_at[i * LINKS + j] = hips * _goal(i, j, open)
				_vel[i * LINKS + j] = Vector3.ZERO
	var from := _hips
	var steps := clampi(ceili(delta / STEP_SEC - 0.01), 1, MAX_STEPS)
	var h := delta / steps
	for s in steps:
		_step(h, from.interpolate_with(hips, float(s + 1) / steps), legs, floor_y, wind, open, loose)
	_hips = hips
	_to_bones(hips, open)

func _goal(i: int, j: int, open: float) -> Vector3:
	var p := _rest[i * 4 + j + 1]
	# Los delanteros (cadenas 0, 1, 6 y 7) se apartan hacia los lados.
	var front := maxf(0.0, -_out[i].z)
	p.x += signf(_out[i].x) * open * front * 0.16 * float(j + 1)
	p.z += open * front * 0.07 * float(j + 1)
	return p

func _step(h: float, hips: Transform3D, legs: PackedVector3Array, floor_y: float, wind: Vector3, open: float, loose: float) -> void:
	var gravity := Tuning.COAT_GRAVITY * h
	var calm := 1.0 / (1.0 + Tuning.COAT_DAMP * h)
	var air := Tuning.COAT_AIR * h
	for i in CHAINS:
		var gust := wind * (0.72 + 0.28 * sin(_time * 2.3 + float(i) * 1.9))
		for j in LINKS:
			var k := i * LINKS + j
			var v := _vel[k]
			v.y -= gravity
			v += (gust - v) * (air * float(j + 1))
			v *= calm
			_before[k] = _at[k]
			# Abierto a la fuerza, los delanteros van a su sitio sin esperar al peso.
			var sewn := minf((SEWN[j] * (1.0 - 0.86 * loose) + 26.0 * open * (1.0 - loose) * maxf(0.0, -_out[i].z)) * h, 0.6)
			_at[k] = (_at[k] + v * h).lerp(hips * _goal(i, j, open), sewn)
	for pass_index in 2:
		_neighbours()
		_legs(legs, hips)
		_lengths(hips, floor_y)
	for k in _at.size():
		_vel[k] = ((_at[k] - _before[k]) / h).limit_length(SPEED_LIMIT)
		if _at[k].y <= floor_y + HEM_UP_M + 0.002:
			_vel[k] *= 0.6

## El paño no se estira ni deja que una cadena cruce a la otra. Entre la 7 y la 0 está abierto.
func _neighbours() -> void:
	for i in CHAINS:
		var slit := i == CHAINS - 1
		for j in LINKS:
			var a := i * LINKS + j
			var b := ((i + 1) % CHAINS) * LINKS + j
			var span := _at[b] - _at[a]
			var size := span.length()
			var wanted := clampf(size, _gap[a] * (0.30 if slit else SPREAD_MIN), INF if slit else _gap[a] * SPREAD_MAX)
			if is_equal_approx(size, wanted) or size < 0.0001:
				continue
			var fix := span * (0.5 * (size - wanted) / size)
			_at[a] += fix
			_at[b] -= fix

## Cada cadena choca con la pierna de su lado. El empujón va siempre hacia fuera: el paño no se cuela entre las piernas.
func _legs(legs: PackedVector3Array, hips: Transform3D) -> void:
	for i in CHAINS:
		var side := 0 if _out[i].x < 0.0 else 3
		var outward := hips.basis * _out[i]
		for j in LINKS:
			var k := i * LINKS + j
			# El eslabón de arriba toca el muslo, el del medio el muslo y la espinilla, y el de abajo la espinilla.
			for part in range(0 if j < 2 else 1, 1 if j == 0 else 2):
				var a := legs[side + part]
				var bone := legs[side + part + 1] - a
				var t := clampf((_at[k] - a).dot(bone) / maxf(bone.length_squared(), 0.0001), 0.0, 1.0)
				var away := _at[k] - (a + bone * t)
				var reach := lerpf(LEG_M[part], LEG_M[part + 1], t)
				var gap := away.length()
				if gap >= reach:
					continue
				var dir := away / maxf(gap, 0.0001)
				if dir.dot(outward) < 0.1:
					dir = (dir + outward * 1.2).normalized()
				_at[k] = a + bone * t + dir * reach

func _lengths(hips: Transform3D, floor_y: float) -> void:
	var ground := floor_y + HEM_UP_M
	for i in CHAINS:
		var hook := hips * _rest[i * 4]
		for j in LINKS:
			var k := i * LINKS + j
			var at := hook + (_at[k] - hook).normalized() * _size[k]
			if at.y < ground and hook.y > ground:
				# Toca el suelo: se tumba hacia donde ya iba, sin acortarse.
				var flat := Vector3(at.x - hook.x, 0.0, at.z - hook.z)
				if flat.length_squared() < 0.0001:
					flat = hips.basis * _out[i]
				var high := hook.y - ground
				at = hook + flat.normalized() * sqrt(maxf(0.0, _size[k] * _size[k] - high * high))
				at.y = ground
			_at[k] = at
			hook = at

func _to_bones(hips: Transform3D, open: float) -> void:
	var inverse := hips.basis.orthonormalized().transposed()
	unrest = 0.0
	for i in CHAINS:
		var hook := hips * _rest[i * 4]
		var carried := Quaternion.IDENTITY
		for j in LINKS:
			var k := i * LINKS + j
			var dir := carried.inverse() * (inverse * (_at[k] - hook)).normalized()
			turns[k] = Quaternion(_dirs[k], dir.normalized())
			carried = (carried * turns[k]).normalized()
			hook = _at[k]
		unrest = maxf(unrest, _at[i * LINKS + 2].distance_to(hips * _goal(i, 2, open)))

## Punta de una cadena, en el mundo.
func hem(chain: int) -> Vector3:
	return _at[chain * LINKS + LINKS - 1]
