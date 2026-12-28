extends Node
## Lightweight CSV-backed ES/EN localization loader (zero hardcoded player strings).
## Reads res://config/i18n/strings.csv directly so it works even before editor import tables.

const CSV_PATH: String = "res://config/i18n/strings.csv"

var current_locale: String = "es"
var _tables: Dictionary = {"es": {}, "en": {}}

func _ready() -> void:
	_load_csv()
	var sys_loc: String = OS.get_locale_language()
	if sys_loc == "en":
		current_locale = "en"
	else:
		current_locale = "es"

func set_locale(locale_code: String) -> void:
	if locale_code != "es" and locale_code != "en":
		return
	current_locale = locale_code
	TranslationServer.set_locale(locale_code)
	EventBus.settings_changed.emit()

func tr_key(key: String, args: Dictionary = {}) -> String:
	var table: Dictionary = _tables.get(current_locale, {}) as Dictionary
	var raw: String = ""
	if table.has(key):
		raw = str(table[key])
	else:
		var fallback: Dictionary = _tables.get("es", {}) as Dictionary
		raw = str(fallback.get(key, key))
	for arg_name in args.keys():
		raw = raw.replace("{" + str(arg_name) + "}", str(args[arg_name]))
	return raw

func _load_csv() -> void:
	if not FileAccess.file_exists(CSV_PATH):
		push_warning("Localization CSV not found: %s" % CSV_PATH)
		return
	var file: FileAccess = FileAccess.open(CSV_PATH, FileAccess.READ)
	if file == null:
		return
	var header: PackedStringArray = file.get_csv_line()
	if header.size() < 3:
		file.close()
		return
	var es_idx: int = header.find("es")
	var en_idx: int = header.find("en")
	while not file.eof_reached():
		var row: PackedStringArray = file.get_csv_line()
		if row.size() < 2 or row[0].strip_edges().is_empty():
			continue
		var key: String = row[0].strip_edges()
		if es_idx >= 0 and es_idx < row.size():
			(_tables["es"] as Dictionary)[key] = row[es_idx]
		if en_idx >= 0 and en_idx < row.size():
			(_tables["en"] as Dictionary)[key] = row[en_idx]
	file.close()
