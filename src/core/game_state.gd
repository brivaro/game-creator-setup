extends Node
## Estado de la partida (banderas, recuerdos, punto guardado) y ajustes del jugador.

const CHAPTER_COUNT: int = 8
const MEMORY_TOTAL: int = 6
const PAGE_COUNT: int = 9

var flags: Dictionary = {}
var memories: Array[int] = []
var lit_groups: Dictionary = {}
var current_chapter: int = 1
var checkpoint_id: String = ""
var progress_m: float = 0.0
var unlocked_pages: int = 1
var ending: String = ""
## Cuántas partidas se habían terminado al empezar esta, y la semilla de sus cambios.
var run_index: int = 0
var run_seed: int = 0
## Veces que el Revisor ha atrapado al jugador desde el último punto guardado: con cada una afloja un poco.
var recent_catches: int = 0
var pebbles: int = 0
## Dónde se quedó la bici; INF mientras no se haya cogido.
var bike_at: Vector3 = Vector3.INF
var bike_yaw: float = 0.0

var lantern_on: bool = false
var is_hidden: bool = false
var diary_open: bool = false
var note_open: bool = false
var in_gameplay: bool = false
var is_paused: bool = false
var debug_visible: bool = false
var debug_show_cones: bool = false

var mouse_sensitivity: float = 1.0
var head_bob_scale: float = 1.0
var screen_shake_scale: float = 1.0
var brightness: float = 1.0
var invert_y: bool = false
var hold_crouch: bool = false
var hold_lean: bool = true
var hold_sprint: bool = true
var subtitles_enabled: bool = true
var high_contrast_hints: bool = false
var diary_slowmo: bool = false
## 0 tranquilo (nunca te atrapa), 1 normal, 2 último tren.
var difficulty: int = 1
## Sustos: false los deja sin grito, sin primer plano y sin sacudida.
var full_scares: bool = true
var bus_volumes: Dictionary = {"Master": 0.9, "Music": 0.72, "SFX": 0.95, "Ambience": 0.80, "UI": 0.85}

func reset_run() -> void:
	flags.clear()
	memories.clear()
	lit_groups.clear()
	current_chapter = 1
	checkpoint_id = ""
	progress_m = 0.0
	unlocked_pages = 1
	ending = ""
	recent_catches = 0
	pebbles = 0
	bike_at = Vector3.INF
	run_index = Profile.runs_finished
	run_seed = randi()
	reset_transient()
	Tuning.reset_defaults()

func reset_transient() -> void:
	lantern_on = false
	is_hidden = false
	diary_open = false
	note_open = false
	is_paused = false
	Engine.time_scale = 1.0

func has_flag(flag: String) -> bool:
	return flag.is_empty() or flags.has(flag)

func set_flag(flag: String) -> void:
	if flag.is_empty() or flags.has(flag):
		return
	flags[flag] = true
	EventBus.flag_set.emit(flag)

func add_lit(group_id: String) -> int:
	lit_groups[group_id] = int(lit_groups.get(group_id, 0)) + 1
	return int(lit_groups[group_id])

func is_gentle() -> bool:
	return difficulty == 0

func unlock_page(page_number: int) -> void:
	if page_number > unlocked_pages:
		unlocked_pages = mini(page_number, PAGE_COUNT)
		EventBus.diary_page_unlocked.emit(unlocked_pages)

func find_memory(memory_id: int) -> void:
	if memories.has(memory_id):
		return
	memories.append(memory_id)
	EventBus.memory_found.emit(memory_id)

func blocks_player() -> bool:
	return is_paused or diary_open or note_open or not in_gameplay

func to_save_dict() -> Dictionary:
	return {
		"save_version": 2,
		"flags": flags.keys(),
		"memories": memories.duplicate(),
		"lit_groups": lit_groups.duplicate(),
		"chapter": current_chapter,
		"checkpoint": checkpoint_id,
		"progress_m": progress_m,
		"pages": unlocked_pages,
		"run_index": run_index,
		"run_seed": run_seed,
		"pebbles": pebbles,
		"bike": [] if bike_at == Vector3.INF else [bike_at.x, bike_at.y, bike_at.z, bike_yaw],
	}

func apply_save_dict(data: Dictionary) -> void:
	reset_run()
	for flag: Variant in data.get("flags", []) as Array:
		flags[str(flag)] = true
	for memory_id: Variant in data.get("memories", []) as Array:
		memories.append(int(memory_id))
	var groups: Dictionary = data.get("lit_groups", {}) as Dictionary
	for key: Variant in groups:
		lit_groups[str(key)] = int(groups[key])
	current_chapter = clampi(int(data.get("chapter", 1)), 1, CHAPTER_COUNT)
	checkpoint_id = str(data.get("checkpoint", ""))
	progress_m = float(data.get("progress_m", 0.0))
	unlocked_pages = clampi(int(data.get("pages", 1)), 1, PAGE_COUNT)
	run_index = int(data.get("run_index", 0))
	run_seed = int(data.get("run_seed", 0))
	pebbles = int(data.get("pebbles", 0))
	var bike := data.get("bike", []) as Array
	if bike.size() == 4:
		bike_at = Vector3(float(bike[0]), float(bike[1]), float(bike[2]))
		bike_yaw = float(bike[3])
