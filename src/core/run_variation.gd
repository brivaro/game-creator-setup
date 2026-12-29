class_name RunVariation
extends RefCounted
## Lo que cambia de una partida a otra. La primera es siempre la misma; las siguientes salen de una semilla
## guardada con la partida, así que al continuar nada cambia. Los textos con pistas usan los mismos datos.

const LOCK_COUNTS: Array[int] = [3, 5, 2]
const LOCK_ORDERS: Array[Array] = [[0, 1, 2], [2, 0, 1], [1, 2, 0], [0, 2, 1], [1, 0, 2], [2, 1, 0]]
const LEVERS: Array[Array] = [[1, 0, 1], [0, 1, 1], [1, 1, 0], [0, 0, 1], [1, 0, 0]]
## Orden de las campanas: 0 ola, 1 flor, 2 hoja, 3 sol.
const SONGS: Array[Array] = [[2, 0, 3, 1], [3, 1, 0, 2], [0, 3, 2, 1], [1, 2, 3, 0], [2, 1, 0, 3], [3, 0, 2, 1]]
## Faroles del laberinto que toca encender, entre los cinco que hay.
const MAZE_SETS: Array[Array] = [[0, 1, 2], [0, 3, 2], [2, 3, 4], [0, 4, 2], [1, 2, 3]]
const MOODS: Array[String] = ["patient", "restless", "cunning"]
## Tramos de lluvia en metros: principio, plena, plena, fin.
const RAINS: Array[Array] = [[688.0, 726.0, 768.0, 826.0], [1086.0, 1112.0, 1190.0, 1236.0], [150.0, 196.0, 250.0, 300.0], [975.0, 1000.0, 1062.0, 1096.0]]

## Elección estable para esta partida entre count opciones. En la primera partida, siempre la 0.
static func pick(id: String, count: int) -> int:
	if GameState.run_index == 0 or count < 2:
		return 0
	return absi(hash("%d/%s" % [GameState.run_seed, id])) % count

static func is_repeat() -> bool:
	return GameState.run_index > 0

static func solution(id: String) -> PackedInt32Array:
	match id:
		"lock":
			var out := PackedInt32Array()
			for i: int in LOCK_ORDERS[pick("lock", LOCK_ORDERS.size())]:
				out.append(LOCK_COUNTS[i])
			return out
		"song":
			return PackedInt32Array(SONGS[pick("song", SONGS.size())])
		"sea":
			# Al otro lado del mar las palancas van al revés.
			var mirrored := PackedInt32Array()
			for v: int in LEVERS[pick("levers", LEVERS.size())]:
				mirrored.append(1 - v)
			return mirrored
	return PackedInt32Array(LEVERS[pick("levers", LEVERS.size())])

static func maze_lanterns() -> Array:
	return MAZE_SETS[pick("maze", MAZE_SETS.size())]

static func conductor_mood() -> String:
	return MOODS[pick("mood", MOODS.size())]

## Lluvia (0..1) en ese punto del recorrido. Siempre entra y se va andando, nunca de golpe.
static func rain_at(metres: float) -> float:
	var r: Array = RAINS[pick("rain", RAINS.size())]
	return smoothstep(float(r[0]), float(r[1]), metres) * (1.0 - smoothstep(float(r[2]), float(r[3]), metres))

## Huecos de las pistas escritas: orden de la cuenta, palancas y campanas de esta partida.
static func text_args() -> Dictionary:
	var out := {}
	var order: Array = LOCK_ORDERS[pick("lock", LOCK_ORDERS.size())]
	var levers := solution("crossing")
	var song := solution("song")
	for i in 3:
		out["count%d" % (i + 1)] = Localization.tr_key("clue.count_%d" % int(order[i]))
		out["lever%d" % (i + 1)] = Localization.tr_key("clue.lever_%s" % ("up" if levers[i] == 1 else "down"))
	for i in 4:
		var chime := Localization.tr_key("clue.chime_%d" % song[i])
		out["chime%d" % (i + 1)] = chime.left(1).to_upper() + chime.substr(1) if i == 0 else chime
	return out
