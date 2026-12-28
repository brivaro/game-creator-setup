extends SceneTree
## Headless UI layout test checking MainMenu fits 16:9, ultrawide, and 4:3 with active gamepad focus.
## Usage: godot --headless --path . --script res://src/tests/test_ui_layout.gd

const SIZES: Array[Vector2i] = [
	Vector2i(1920, 1080),
	Vector2i(2560, 1080),
	Vector2i(1280, 960),
]

func _initialize() -> void:
	var failed: int = 0
	for size in SIZES:
		var vp := SubViewport.new()
		vp.size = size
		root.add_child(vp)
		var scene: PackedScene = load("res://src/ui/main_menu.tscn") as PackedScene
		var ui := scene.instantiate() as Control
		vp.add_child(ui)
		await process_frame
		await process_frame
		var screen := Rect2(Vector2.ZERO, Vector2(size))
		for node in ui.find_children("*", "Control", true, false):
			var c := node as Control
			if c.is_visible_in_tree() and not screen.encloses(c.get_global_rect()):
				failed += 1
				push_error("%s off-screen at %s: %s" % [ui.get_path_to(c), size, c.get_global_rect()])
		if vp.gui_get_focus_owner() == null:
			failed += 1
			push_error("MainMenu has no focused control at %s" % size)
		vp.free()
	print("UI Layout Results: %d failed" % failed)
	quit(1 if failed > 0 else 0)
