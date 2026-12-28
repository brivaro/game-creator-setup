extends SceneTree
## Headless automated tests for pure game rules, Tuning, Localization parity,
## SaveSystem round-trip, ChapterBeats manifest, and 10 consecutive run resets.
## Usage: godot --headless --path . --script res://src/tests/test_gameplay_rules.gd

var _failures: int = 0

func _initialize() -> void:
	_test_tuning_defaults()
	_test_localization_parity()
	_test_narrative_beats()
	_test_ten_reset_stability()
	_test_save_dict_round_trip()

	print("Gameplay Rules Results: %d failed" % _failures)
	quit(1 if _failures > 0 else 0)

func _assert_true(cond: bool, msg: String) -> void:
	if not cond:
		_failures += 1
		push_error("FAIL: %s" % msg)

func _test_tuning_defaults() -> void:
	Tuning.walk_speed_mps = 99.0
	Tuning.reset_defaults()
	_assert_true(is_equal_approx(Tuning.walk_speed_mps, 2.6), "Tuning.reset_defaults restores walk_speed_mps")
	_assert_true(Tuning.lantern_stealth_mult > 1.5, "Lantern raises anomaly detection distance")
	_assert_true(Tuning.crouch_speed_mps < Tuning.walk_speed_mps, "Crouch speed slower than walk speed")

func _test_localization_parity() -> void:
	var file: FileAccess = FileAccess.open("res://config/i18n/strings.csv", FileAccess.READ)
	_assert_true(file != null, "strings.csv exists")
	if file == null:
		return
	var header: PackedStringArray = file.get_csv_line()
	_assert_true(header.size() >= 3, "CSV header has keys,es,en")
	var row_count: int = 0
	while not file.eof_reached():
		var row: PackedStringArray = file.get_csv_line()
		if row.size() >= 1 and not row[0].strip_edges().is_empty():
			row_count += 1
			_assert_true(row.size() == 3 and not row[1].is_empty() and not row[2].is_empty(), "Row %s has exact 3 cols (keys,es,en)" % row[0])
	file.close()
	_assert_true(row_count >= 50, "At least 50 localization rows present")

func _test_narrative_beats() -> void:
	var ch1: Array[Dictionary] = ChapterBeats.get_beats_for_chapter(1)
	var ch4: Array[Dictionary] = ChapterBeats.get_beats_for_chapter(4)
	_assert_true(ch1.size() >= 2, "Chapter 1 has FTUE VO beats")
	_assert_true(ch4.size() >= 2, "Chapter 4 has stealth VO beats")

func _test_ten_reset_stability() -> void:
	var gs: Node = root.get_node_or_null("GameState")
	if gs == null:
		return
	for i in 10:
		gs.set("current_chapter", 4)
		gs.set("has_station_token", true)
		gs.set("furin_step", 3)
		gs.call("reset_run")
		_assert_true(int(gs.get("current_chapter")) == 1, "Reset %d restores chapter 1" % i)
		_assert_true(not bool(gs.get("has_station_token")), "Reset %d clears token" % i)
		_assert_true(int(gs.get("furin_step")) == 0, "Reset %d clears furin puzzle" % i)

func _test_save_dict_round_trip() -> void:
	var gs: Node = root.get_node_or_null("GameState")
	if gs == null:
		return
	gs.set("current_chapter", 3)
	gs.set("has_station_token", true)
	gs.set("has_stair_key", true)
	gs.set("furin_step", 2)
	var d: Dictionary = gs.call("to_save_dict") as Dictionary
	_assert_true(int(d.get("save_version", 0)) == 1, "Save schema version is 1")
	gs.call("reset_run")
	gs.call("apply_save_dict", d)
	_assert_true(int(gs.get("current_chapter")) == 3, "Save round-trip restores chapter")
	_assert_true(bool(gs.get("has_stair_key")), "Save round-trip restores stair key")
	_assert_true(int(gs.get("furin_step")) == 2, "Save round-trip restores furin step")
	gs.call("reset_run")
