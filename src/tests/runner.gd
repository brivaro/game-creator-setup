class_name SummerTestRunner
extends SceneTree
## Carga cada prueba cuando los autoloads ya existen. Un error de script también falla la prueba.

class Errors extends Logger:
	var count: int = 0
	func _log_error(_function: String, _file: String, _line: int, _code: String, _rationale: String, _notify: bool, kind: int, _traces: Array[ScriptBacktrace]) -> void:
		if kind != Logger.ERROR_TYPE_WARNING:
			count += 1

var _errors := Errors.new()

func _initialize() -> void:
	OS.add_logger(_errors)
	create_timer(45.0, true, false, true).timeout.connect(_timeout)
	await process_frame
	var path: String = get_script().resource_path.replace("/test_", "/suite_")
	var suite := load(path) as GDScript
	if not suite or not suite.can_instantiate():
		_finish(1)
		return
	var checks: Node = suite.new()
	root.add_child(checks)
	var failed: int = await checks.call("run")
	checks.free()
	# El mezclador libera las voces en su propio hilo, también con el controlador Dummy.
	var audio := root.get_node("AudioManager")
	audio.set_process(false)
	for voice in audio.get_children():
		if voice is AudioStreamPlayer:
			(voice as AudioStreamPlayer).stop()
		elif voice is AudioStreamPlayer3D:
			(voice as AudioStreamPlayer3D).stop()
	for i in 20:
		OS.delay_msec(10)
		await process_frame
	_finish(maxi(failed, _errors.count))

func _timeout() -> void:
	push_error("La prueba no ha terminado")
	_finish(1)

func _finish(failed: int) -> void:
	OS.remove_logger(_errors)
	print("%s: %d fallos" % [get_script().resource_path, failed])
	quit(1 if failed > 0 else 0)
