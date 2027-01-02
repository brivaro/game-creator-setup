class_name VoiceQueue
extends RefCounted
## Turno de palabra. Lo que cuenta la historia se dice una vez por partida; la respuesta a algo que acabas de hacer
## puede repetirse, con un respiro. Lo importante pasa delante, una conversación no se parte
## y lo que ha perdido su momento se calla.

enum Rank { ANSWER, STORY, VOICE, DANGER }

const SPEAKER_RANK: Dictionary = {
	"speaker.conductor": Rank.DANGER, "speaker.mio": Rank.VOICE, "speaker.child": Rank.VOICE, "speaker.phone": Rank.VOICE,
	"speaker.radio": Rank.VOICE, "speaker.station": Rank.VOICE,
}
## Segundos que cada cosa espera su hueco.
const PATIENCE: Array[float] = [3.0, 40.0, 40.0, 6.0]

var _lines: Array[Dictionary] = []
var _now: Dictionary = {}
var _left: float = 0.0
var _clock: float = 0.0
var _cooling: Dictionary = {}
var _group: int = 0
var _frame: int = -1

## Frase de la historia. where: dónde estaba el jugador al pedirla.
func tell(speaker: String, key: String, where: Vector3) -> void:
	if key.is_empty() or GameState.said.has(key) or _has(key):
		return
	_insert(speaker, key, int(SPEAKER_RANK.get(speaker, Rank.STORY)), where)

## Respuesta a una acción. Solo importa la última: las que esperaban turno se pierden.
func answer(speaker: String, key: String, where: Vector3) -> void:
	if key.is_empty() or _has(key) or _clock < float(_cooling.get(key, -1.0)):
		return
	var rank := int(SPEAKER_RANK.get(speaker, Rank.ANSWER))
	if Engine.get_process_frames() != _frame:
		_lines = _lines.filter(func(line: Dictionary) -> bool: return int(line["rank"]) != Rank.ANSWER)
	_cooling[key] = _clock + Tuning.VO_REPEAT_SEC
	_insert(speaker, key, rank, where)

func flush() -> void:
	_lines.clear()
	_now = {}
	_left = 0.0

func is_empty() -> bool:
	return _lines.is_empty()

func size() -> int:
	return _lines.size()

func is_speaking() -> bool:
	return _left > 0.0

## Segundos que dura la frase que se acaba de dar.
func speak_for(seconds: float) -> void:
	_left = seconds

## Avanza el reloj. Devuelve la frase que toca decir ahora, o un diccionario vacío.
func tick(delta: float, where: Vector3) -> Dictionary:
	_clock += delta
	if _left > 0.0:
		_left -= delta
		# Un comentario se corta si habla él.
		if _left > 0.0 and not _lines.is_empty() and int(_lines[0]["rank"]) == Rank.DANGER and int(_now.get("rank", 0)) == Rank.ANSWER:
			_left = 0.0
		if _left > 0.0:
			return {}
	while not _lines.is_empty():
		var line: Dictionary = _lines.pop_front()
		if line["group"] != _now.get("group", -1) and _is_stale(line, where):
			_lines = _lines.filter(func(other: Dictionary) -> bool: return other["group"] != line["group"])
			continue
		_now = line
		GameState.said[str(line["key"])] = true
		return line
	_now = {}
	return {}

func _has(key: String) -> bool:
	if _left > 0.0 and str(_now.get("key", "")) == key:
		return true
	return _lines.any(func(line: Dictionary) -> bool: return line["key"] == key)

func _insert(speaker: String, key: String, rank: int, where: Vector3) -> void:
	# Lo que se pide en el mismo fotograma es una sola conversación.
	if Engine.get_process_frames() != _frame:
		_frame = Engine.get_process_frames()
		_group += 1
	var line := {"speaker": speaker, "key": key, "rank": rank, "where": where, "born": _clock, "group": _group}
	var at := _lines.size()
	while at > 0 and int(_lines[at - 1]["rank"]) < rank and _lines[at - 1]["group"] != _group and _lines[at - 1]["group"] != _now.get("group", -1):
		at -= 1
	_lines.insert(at, line)

func _is_stale(line: Dictionary, where: Vector3) -> bool:
	var age := _clock - float(line["born"])
	if age > PATIENCE[int(line["rank"])]:
		return true
	return age > Tuning.VO_PATIENCE_SEC and (line["where"] as Vector3).distance_to(where) > Tuning.VO_PATIENCE_M
