extends SceneTree
## Headless shader compile verification (Godot 4.8 dummy renderer runs full shader compiler).
## Usage: godot --headless --path . --script res://src/tests/compile_shaders.gd

func _initialize() -> void:
	var paths: PackedStringArray = _find("res://", "gdshader")
	var count: int = 0
	for path in paths:
		print("compiling ", path)
		var shader := load(path) as Shader
		if shader:
			shader.get_shader_uniform_list()
			count += 1
	print("Compiled %d shaders" % count)
	quit(0)

func _find(dir: String, ext: String) -> PackedStringArray:
	var found := PackedStringArray()
	for file in DirAccess.get_files_at(dir):
		if file.get_extension() == ext:
			found.append(dir.path_join(file))
	for sub in DirAccess.get_directories_at(dir):
		if not sub.begins_with("."):
			found.append_array(_find(dir.path_join(sub), ext))
	return found
