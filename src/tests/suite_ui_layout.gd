extends Node
## El menú cabe en 16:9, panorámico y 4:3, y siempre hay un botón con el foco.
## Uso: godot --headless --path . --script res://src/tests/test_ui_layout.gd

const SIZES: Array[Vector2i] = [Vector2i(1920, 1080), Vector2i(2560, 1080), Vector2i(1280, 960), Vector2i(1280, 800), Vector2i(1280, 720)]

func run() -> int:
	var failed: int = 0
	for size in SIZES:
		var vp := SubViewport.new()
		vp.size = size
		get_tree().root.add_child(vp)
		var menu := MenuOverlay.new()
		vp.add_child(menu)
		await get_tree().process_frame
		menu.open()
		await get_tree().process_frame
		await get_tree().process_frame
		var screen := Rect2(Vector2.ZERO, Vector2(size))
		for node in menu.find_children("*", "Button", true, false):
			var button := node as Button
			if button.is_visible_in_tree() and not screen.encloses(button.get_global_rect()):
				failed += 1
				push_error("%s fuera de pantalla a %s" % [button.text, size])
		if vp.gui_get_focus_owner() == null:
			failed += 1
			push_error("Menú sin foco a %s" % size)
		if (menu._root.get_child(0) as TextureRect).size.y < size.y:
			failed += 1
			push_error("El degradado no cubre el menú")
		menu._open_settings()
		await get_tree().process_frame
		if not screen.encloses(menu._settings.get_global_rect()):
			failed += 1
			push_error("Ajustes fuera de %s, panel %s, mínimo %s, pie %s" % [size, menu._settings.get_global_rect(), menu._settings.get_combined_minimum_size(), menu._settings._notice.size])
		var original := Localization.current_locale
		for locale: String in Localization.locales():
			Localization.use_locale(locale)
			menu._settings._refresh_labels()
			for i in menu._settings._tabs.size():
				menu._settings._tabs[i].grab_focus()
				await get_tree().process_frame
				await get_tree().process_frame
				var page := menu._settings._pages[i]
				if not page.visible or page.size.x + 16 > menu._settings._scroll.size.x or not screen.encloses(menu._settings.get_global_rect()):
					failed += 1
					push_error("Ajustes sin margen en %s, página %s a %s" % [locale, i, size])
		Localization.use_locale(original)
		menu.hide()
		if size == SIZES[-1]:
			var pause := (load("res://src/ui/pause_menu.tscn") as PackedScene).instantiate() as CanvasLayer
			vp.add_child(pause)
			var original_volume := float(GameState.bus_volumes["Master"])
			GameState.bus_volumes["Master"] = 0.37
			pause.call("set_open", true)
			(pause.get("settings_btn") as Button).pressed.emit()
			await get_tree().process_frame
			var settings := pause.get("_settings_panel") as SettingsPanel
			var volume := settings._first[2] as HSlider
			if not is_equal_approx(volume.value, 0.37) or not screen.encloses(settings.get_global_rect()):
				failed += 1
				push_error("La pausa debe mostrar los ajustes actuales dentro de pantalla")
			GameState.bus_volumes["Master"] = original_volume
			settings.closed.emit()
			if pause.get("_objects_btn") != null:
				failed += 1
				push_error("La pausa no lleva los objetos: tienen su propio botón")
			# La misma tecla de pausa devuelve al juego.
			failed += _check_objects_input()
			failed += await _check_objects(vp, screen)
			failed += await _check_settings(vp)
			pause.free()
		var hud := Hud.new()
		vp.add_child(hud)
		EventBus.story_event.emit("scope_on")
		await get_tree().process_frame
		if hud._dot.visible or not hud._scope.visible:
			failed += 1
			push_error("La retícula no debe tapar el visor")
		EventBus.story_event.emit("scope_off")
		GameState.said.clear()
		EventBus.vo_line_requested.emit("speaker.protagonist", "vo.ch1.seat_1")
		EventBus.vo_line_requested.emit("speaker.protagonist", "vo.ch1.seat_1")
		if hud._queue.size() != 1:
			failed += 1
			push_error("Una frase no debe entrar dos veces en la cola")
		hud._tick_subtitles(0.01)
		EventBus.vo_line_requested.emit("speaker.protagonist", "vo.ch1.seat_1")
		if not hud._queue.is_empty():
			failed += 1
			push_error("Repetición de una frase mientras se lee")
		EventBus.vo_flush_requested.emit()
		hud._on_chapter(1, "chapter.1.title")
		hud._note.open("note.letter")
		await get_tree().process_frame
		await get_tree().process_frame
		var sheet := hud._note.find_children("*", "PanelContainer", true, false)[0] as PanelContainer
		if hud._card.visible or hud._prompt.visible or hud._hint.visible or hud._subs.visible:
			failed += 1
			push_error("La carta debe ocultar el título, las pistas y los subtítulos")
		if not screen.encloses(sheet.get_global_rect()) or sheet.get_global_rect().get_center().distance_to(screen.get_center()) > 2.0:
			failed += 1
			push_error("Carta descentrada a %s: %s" % [size, sheet.get_global_rect()])
		hud._note.hide()
		GameState.note_open = false
		GameState.in_gameplay = true
		hud._prepare_stamp("train")
		hud._move_stamp(Vector2(4000, -4000))
		if not hud._paper.get_global_rect().encloses(hud._stamp.get_global_rect()):
			failed += 1
			push_error("El sello se sale del papel")
		hud._close_stamp()
		if size == SIZES[-1]:
			var viewer := hud._inspection
			for item: String in ["ticket", "key_wind", "key_station", "coin", "amulet", "matches", "lantern", "furin_gold", "whistle"]:
				EventBus.item_taken.emit("item." + item)
				if not viewer.visible or not GameState.note_open:
					failed += 1
					push_error("No se puede examinar " + item)
					continue
				var pivot := viewer.get("_pivot") as Node3D
				var start := pivot.transform
				var motion := InputEventMouseMotion.new()
				motion.relative = Vector2(32, 16)
				vp.push_input(motion)
				var close := InputEventAction.new()
				close.action = "pause"
				close.pressed = true
				var moved := pivot.transform != start
				vp.push_input(close)
				if not moved or GameState.note_open or viewer.visible:
					failed += 1
					push_error("No se puede girar o cerrar " + item)
				await get_tree().process_frame
			hud._hint_left = 0.0
			hud._card.modulate.a = 0.0
			hud._process(0.01)
			if not GameState.has_flag("objects_hint") or not hud._hint.text.contains(Localization.tr_key("ui.objects.title")) or not hud._hint.text.contains("[%s]" % InputGlyph.for_action("objects")):
				failed += 1
				push_error("La primera inspección debe indicar con qué botón se abren los objetos")
		GameState.in_gameplay = false
		if hud._flash.get_index() > hud._stamp.get_index() or hud._paper.get_index() > hud._stamp.get_index():
			failed += 1
			push_error("El papel tapa el sello")
		if hud._diary._book.get_global_rect().get_center().distance_to(screen.get_center()) > 2.0:
			failed += 1
			push_error("Cuaderno descentrado")
		var initial := Localization.current_locale
		for ending: String in Profile.ENDING_STAMPS:
			for locale: String in Localization.locales():
				Localization.use_locale(locale)
				hud.show_finale(ending)
				await get_tree().process_frame
				await get_tree().process_frame
				var back := hud._finale.find_children("*", "Button", true, false)[0] as Button
				var button_rect := back.get_global_rect()
				var paper := hud._finale.find_children("*", "TextureRect", true, false)[0] as TextureRect
				var stamp := paper.get_child(0) as TextureRect
				var fit := paper.texture.get_size()
				fit *= minf(paper.size.x / fit.x, paper.size.y / fit.y)
				if not Rect2((paper.size - fit) * 0.5, fit).encloses(Rect2(stamp.position, stamp.size)):
					push_error("Sello fuera del dibujo en " + ending)
					failed += 1
				for text in hud._finale.find_children("*", "Label", true, false):
					var rect := (text as Label).get_global_rect()
					if not screen.encloses(rect) or not screen.encloses(button_rect) or button_rect.intersects(rect):
						failed += 1
						push_error("Final %s en %s a %s: texto y botón sin espacio" % [ending, locale, size])
				hud._finale.free()
				hud._finale = null
		Localization.use_locale(initial)
		vp.free()
	return failed

## Teclado y mando tienen su botón, y no lo comparten con otra acción.
func _check_objects_input() -> int:
	var failed := 0
	if InputBindings.events("objects", InputBindings.KEY_SLOT).size() != 1 or InputBindings.events("objects", InputBindings.PAD_SLOT).size() != 1:
		return 1
	var used: Dictionary = {}
	for action: String in InputBindings.ACTIONS:
		for slot: String in InputBindings.SLOTS:
			for event in InputBindings.events(action, slot):
				if used.has(InputBindings.signature(event)):
					failed += 1
					push_error("%s y %s comparten %s" % [action, used[InputBindings.signature(event)], InputBindings.signature(event)])
				used[InputBindings.signature(event)] = action
	return failed

func _check_objects(vp: SubViewport, screen: Rect2) -> int:
	var failed := 0
	for key: String in preload("res://src/ui/item_inspection.gd").MODELS:
		if not Localization.has_key(preload("res://src/ui/item_inspection.gd").description_key(key)):
			failed += 1
			push_error("Falta la descripción de " + key)
	# Estado del guardado, lo que se lleva, huecos de los viajeros y pieza elegida al abrir.
	for case: Array in [
		[[], [], [], 0, ""],
		[["coin"], [], ["item.coin"], 0, "item.coin"],
		[["coin", "scope_used"], [], [], 0, ""],
		[["lost_watch"], [], [], 5, "item.watch"],
		[["ticket"], ["vo.depot.enter"], ["item.ticket"], 5, "item.ticket"],
	]:
		GameState.apply_save_dict({"flags": case[0], "said": case[1], "pebbles": 0})
		var panel := ObjectsPanel.new()
		vp.add_child(panel)
		await get_tree().process_frame
		var expected := str(case[4])
		var name_ok: bool = panel._name.text == ("" if expected.is_empty() else Localization.tr_key(expected))
		if panel.items != case[2] or panel.lost.size() != int(case[3]) or not name_ok or (panel._pivot == null) != expected.is_empty():
			failed += 1
			push_error("Objetos mal con %s: %s, %s, «%s»" % [case[0], panel.items, panel.lost, panel._name.text])
		var focus := (panel._root as Control).get_viewport().gui_get_focus_owner()
		if focus == null or not panel._root.is_ancestor_of(focus):
			failed += 1
			push_error("Objetos se abre sin foco con %s" % [case[0]])
		panel.free()
	GameState.apply_save_dict({"flags": ["ticket", "has_lantern", "amulet", "amulet_used", "furin_gold", "furin_hung", "lost_comb", "back_kokeshi"], "pebbles": 2})
	var bag := ObjectsPanel.new()
	var closed: Array[int] = [0]
	bag.closed.connect(func() -> void: closed[0] += 1)
	vp.add_child(bag)
	await get_tree().process_frame
	await get_tree().process_frame
	if bag.items != ["item.ticket", "item.lantern", "ui.tools.pebbles"] or not screen.encloses((bag._root as Control).get_global_rect()):
		failed += 1
		push_error("Objetos tras cargar la partida: %s" % [bag.items])
	if bag.lost[0] != ["item.kokeshi", "returned"] or bag.lost[4] != ["item.comb", "held"] or bag.lost[1] != ["item.watch", "missing"]:
		failed += 1
		push_error("Fila de los viajeros: %s" % [bag.lost])
	bag.move(1)
	if bag._name.text != Localization.tr_key("item.lantern") or bag._about.text != Localization.tr_key("item.lantern.desc"):
		failed += 1
		push_error("No se cambia de pieza")
	var pivot := bag._pivot as Node3D
	var before := pivot.transform
	var turn := InputEventKey.new()
	turn.physical_keycode = KEY_D
	turn.pressed = true
	vp.push_input(turn)
	bag._process(0.1)
	if bag._pivot.transform == before:
		failed += 1
		push_error("La pieza no gira con el teclado")
	var wheel := InputEventMouseButton.new()
	wheel.button_index = MOUSE_BUTTON_WHEEL_UP
	wheel.pressed = true
	vp.push_input(wheel)
	if (bag._view.get_node("Camera") as Camera3D).position.z >= Tuning.INSPECT_FAR:
		failed += 1
		push_error("La rueda no acerca la pieza")
	for action: String in ["objects", "pause"]:
		var press := InputEventAction.new()
		press.action = action
		press.pressed = true
		vp.push_input(press)
	if closed[0] < 2:
		failed += 1
		push_error("Objetos no se cierra con su tecla y con pausa")
	bag.free()
	GameState.reset_run()
	return failed

func _check_settings(vp: SubViewport) -> int:
	var failed := 0
	var path: String = SaveSystem.SETTINGS_PATH
	var backup := FileAccess.get_file_as_string(path) if FileAccess.file_exists(path) else ""
	var panel := SettingsPanel.new()
	vp.add_child(panel)
	await get_tree().process_frame
	panel.focus_first()

	# Un guardado anterior, sin las claves nuevas: conserva lo suyo y lo demás queda de fábrica.
	var old := FileAccess.open(path, FileAccess.WRITE)
	old.store_string(JSON.stringify({"save_version": 1, "locale": "es", "brightness": 1.25, "fullscreen": true, "bus_volumes": {"Master": 0.5}}))
	old.close()
	GameState.subtitle_size = 3
	Graphics.set_quality("low")
	SaveSystem.load_settings()
	if not is_equal_approx(GameState.brightness, 1.25) or GameState.graphics["window"] != "borderless" or GameState.graphics["quality"] != "high" \
			or GameState.subtitle_size != 1 or not InputBindings.changes().is_empty() or not is_equal_approx(float(GameState.bus_volumes["Master"]), 0.5):
		failed += 1
		push_error("Un guardado antiguo no se lee bien: %s" % [GameState.graphics])

	# A medida: parte de la calidad puesta, cambia un grupo y al elegir otra calidad se olvida.
	Graphics.set_quality("low")
	Graphics.set_choice("shadows", 3)
	var mixed := Graphics.level()
	if GameState.graphics["quality"] != "custom" or mixed["shadow_px"] != Tuning.QUALITY["ultra"]["shadow_px"] or mixed["scale"] != Tuning.QUALITY["low"]["scale"]:
		failed += 1
		push_error("La calidad a medida no mezcla bien: %s" % [mixed])
	if Graphics.choice("shadows") != 3 or Graphics.choice("vegetation") != 0:
		failed += 1
		push_error("Los ajustes a medida no enseñan lo puesto")
	Graphics.set_quality("medium")
	if Graphics.level()["shadow_px"] != Tuning.QUALITY["medium"]["shadow_px"]:
		failed += 1
		push_error("Elegir una calidad no deshace lo hecho a mano")

	# El selector se mueve con izquierda y derecha.
	var quality := panel._order[1][0] as ChoiceStepper
	panel._sync()
	var right := InputEventAction.new()
	right.action = "ui_right"
	right.pressed = true
	quality.gui_input.emit(right)
	if GameState.graphics["quality"] != "high":
		failed += 1
		push_error("El selector de calidad no responde: %s" % GameState.graphics["quality"])

	# Capturar una tecla desde el panel, choque incluido, y que Esc cancele sin cambiar nada.
	panel._select(3)
	var bind: Dictionary = {}
	for entry: Dictionary in panel._binds:
		if entry["action"] == "whistle" and entry["slot"] == InputBindings.KEY_SLOT:
			bind = entry
	var button := bind["button"] as Button
	panel._start_capture("whistle", InputBindings.KEY_SLOT, button)
	vp.push_input(_key(KEY_ESCAPE))
	if not panel._capture.is_empty() or button.text != "V":
		failed += 1
		push_error("Esc no cancela la captura: %s" % button.text)
	panel._start_capture("whistle", InputBindings.KEY_SLOT, button)
	vp.push_input(_key(KEY_F))
	if button.text != "F" or InputGlyph.for_slot("lantern_toggle", InputBindings.KEY_SLOT) != "V" or not panel._notice.text.contains(Localization.tr_key("ui.bind.lantern_toggle")):
		failed += 1
		push_error("La reasignación con choque no intercambia ni avisa: %s · %s" % [button.text, panel._notice.text])

	# Vuelta a empezar: la tecla guardada sigue puesta y responde.
	InputBindings.apply({})
	if not _key(KEY_V).is_action_pressed("whistle"):
		failed += 1
		push_error("Restaurar no devuelve la tecla de fábrica")
	SaveSystem.load_settings()
	if not _key(KEY_F).is_action_pressed("whistle") or not _key(KEY_V).is_action_pressed("lantern_toggle") or _key(KEY_V).is_action_pressed("whistle"):
		failed += 1
		push_error("La tecla reasignada no sobrevive al reinicio")

	# Los avisos enseñan la tecla real.
	InputGlyph.using_pad = false
	if InputGlyph.for_action("whistle") != "F":
		failed += 1
		push_error("El aviso no enseña la tecla puesta")
	InputBindings.apply({})
	panel.free()
	if backup.is_empty():
		DirAccess.remove_absolute(ProjectSettings.globalize_path(path))
	else:
		var restore := FileAccess.open(path, FileAccess.WRITE)
		restore.store_string(backup)
		restore.close()
	GameState.subtitle_size = 1
	GameState.brightness = 1.0
	GameState.graphics["window"] = "windowed"
	Graphics.set_quality(Tuning.QUALITY_DEFAULT)
	GameState.bus_volumes["Master"] = 0.9
	return failed

func _key(code: Key) -> InputEventKey:
	var event := InputEventKey.new()
	event.physical_keycode = code
	event.pressed = true
	return event
