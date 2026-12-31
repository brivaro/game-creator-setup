extends Node
## Textos del juego. Cada columna de strings.csv es un idioma; añadir uno es añadir una columna y su nombre aquí.
## En desarrollo se lee el CSV; el juego exportado usa las traducciones importadas.

const CSV_PATH: String = "res://config/i18n/strings.csv"
const FALLBACK: String = "en"
const NAMES: Dictionary = {
	"es": "Español", "en": "English", "fr": "Français", "de": "Deutsch", "it": "Italiano",
	"pt_BR": "Português (Brasil)", "ja": "日本語", "zh_CN": "简体中文", "ko": "한국어",
}
## Escrituras sin espacios: se leen menos caracteres por segundo.
const DENSE: Array[String] = ["ja", "zh_CN", "ko"]

var current_locale: String = "es"
var _tables: Dictionary = {}
var _imported: Dictionary[String, Translation] = {}

func _ready() -> void:
	for locale: String in NAMES:
		_tables[locale] = {}
	if FileAccess.file_exists(CSV_PATH):
		_load_csv()
	else:
		_load_imported()
	use_locale(_match_system(OS.get_locale()))

func locales() -> Array:
	return NAMES.keys()

func use_locale(code: String) -> void:
	if NAMES.has(code):
		current_locale = code
		TranslationServer.set_locale(code)

func set_locale(code: String) -> void:
	use_locale(code)
	EventBus.settings_changed.emit()

func has_key(key: String) -> bool:
	return not _message("es", key).is_empty()

func _message(locale: String, key: String) -> String:
	# Las traducciones comprimidas permiten consultar claves, no enumerarlas.
	if _imported.has(locale):
		return String(_imported[locale].get_message(key))
	return str((_tables[locale] as Dictionary).get(key, ""))

func tr_key(key: String, args: Dictionary = {}) -> String:
	var raw := key
	for locale: String in [current_locale, FALLBACK, "es"]:
		var found := _message(locale, key)
		if not found.is_empty():
			raw = found
			break
	for arg_name: Variant in args:
		raw = raw.replace("{%s}" % arg_name, str(args[arg_name]))
	return raw

## En partidas repetidas, si un texto tiene versión «.again», se usa esa.
func variant_of(key: String) -> String:
	return key + ".again" if RunVariation.is_repeat() and has_key(key + ".again") else key

## Segundos cómodos para leer un subtítulo en el idioma actual.
func reading_seconds(text: String) -> float:
	return 1.3 + float(text.length()) / (7.0 if DENSE.has(current_locale) else 17.0)

func _match_system(system: String) -> String:
	if NAMES.has(system):
		return system
	var language := system.get_slice("_", 0)
	for locale: String in NAMES:
		if locale.get_slice("_", 0) == language:
			return locale
	return FALLBACK

func _load_imported() -> void:
	for locale: String in NAMES:
		var path := "res://config/i18n/strings.%s.translation" % locale
		if not ResourceLoader.exists(path):
			continue
		_imported[locale] = load(path) as Translation

func _load_csv() -> void:
	var file := FileAccess.open(CSV_PATH, FileAccess.READ)
	var header := file.get_csv_line()
	while not file.eof_reached():
		var row := file.get_csv_line()
		if row.size() < 2 or row[0].is_empty():
			continue
		for i in range(1, mini(row.size(), header.size())):
			if _tables.has(header[i]):
				(_tables[header[i]] as Dictionary)[row[0]] = row[i].c_unescape()
