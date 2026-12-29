extends SceneTree
## El menú cabe en 16:9, panorámico y 4:3, y siempre hay un botón con el foco.
## Uso: godot --headless --path . --script res://src/tests/test_ui_layout.gd

const SIZES: Array[Vector2i] = [Vector2i(1920, 1080), Vector2i(2560, 1080), Vector2i(1280, 960)]

func _initialize() -> void:
	var failed: int = 0
	for size in SIZES:
		var vp := SubViewport.new()
		vp.size = size
		root.add_child(vp)
		var menu := MenuOverlay.new()
		vp.add_child(menu)
		await process_frame
		menu.open()
		await process_frame
		await process_frame
		var screen := Rect2(Vector2.ZERO, Vector2(size))
		for node in menu.find_children("*", "Button", true, false):
			var button := node as Button
			if button.is_visible_in_tree() and not screen.encloses(button.get_global_rect()):
				failed += 1
				push_error("%s fuera de pantalla a %s" % [button.text, size])
		if vp.gui_get_focus_owner() == null:
			failed += 1
			push_error("Menú sin foco a %s" % size)
		vp.free()
	print("UI Layout Results: %d failed" % failed)
	quit(1 if failed > 0 else 0)
