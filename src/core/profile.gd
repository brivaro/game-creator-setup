extends Node
## Lo que sobrevive a las partidas: sellos, finales vistos y cuántas veces se ha terminado (user://profile_v1.json).

const PATH: String = "user://profile_v1.json"
const PLACE_STAMPS: Array[String] = ["train", "station", "fields", "bridge", "chimes", "house", "shrine", "sea"]
const ENDING_STAMPS: Array[String] = ["give", "board", "ask", "home"]

var stamps: Array[String] = []
var endings: Array[String] = []
var runs_finished: int = 0

func _ready() -> void:
	if not FileAccess.file_exists(PATH):
		return
	var data: Variant = JSON.parse_string(FileAccess.get_file_as_string(PATH))
	if not (data is Dictionary):
		return
	var dict := data as Dictionary
	for id: Variant in dict.get("stamps", []) as Array:
		stamps.append(str(id))
	for id: Variant in dict.get("endings", []) as Array:
		endings.append(str(id))
	runs_finished = int(dict.get("runs_finished", 0))

func add_stamp(id: String) -> bool:
	if stamps.has(id):
		return false
	stamps.append(id)
	_save()
	return true

func finish_run(kind: String) -> void:
	runs_finished += 1
	if not endings.has(kind):
		endings.append(kind)
	_save()

func has_anything() -> bool:
	return not stamps.is_empty() or not endings.is_empty()

func _save() -> void:
	var file := FileAccess.open(PATH, FileAccess.WRITE)
	if file:
		file.store_string(JSON.stringify({"stamps": stamps, "endings": endings, "runs_finished": runs_finished}, "\t"))
