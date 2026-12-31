extends Node
## El menú cabe en 16:9, panorámico y 4:3, y siempre hay un botón con el foco.
## Uso: godot --headless --path . --script res://src/tests/test_ui_layout.gd

const SIZES: Array[Vector2i] = [Vector2i(1920, 1080), Vector2i(2560, 1080), Vector2i(1280, 960), Vector2i(1280, 720)]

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
			push_error("Ajustes fuera de pantalla")
		if size == SIZES[-1]:
			var original := Localization.current_locale
			for locale: String in Localization.locales():
				Localization.use_locale(locale)
				menu._settings._refresh_labels()
				for i in menu._settings._tabs.size():
					menu._settings._tabs[i].grab_focus()
					await get_tree().process_frame
					await get_tree().process_frame
					var page := menu._settings._pages[i]
					if not page.visible or page.size.x + 32 > menu._settings._scroll.size.x or not screen.encloses(menu._settings.get_global_rect()):
						failed += 1
						push_error("Ajustes sin margen en %s, página %s" % [locale, i])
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
			var objects := pause.get("_objects_btn") as Button
			if objects == null:
				failed += 1
				push_error("Falta la consulta de objetos en pausa")
			else:
				for flags: Array in [[], ["coin"], ["coin", "scope_used"]]:
					GameState.apply_save_dict({"flags": flags, "pebbles": 0})
					objects.pressed.emit()
					await get_tree().process_frame
					var panel := pause.get("_objects") as Control
					var focus := vp.gui_get_focus_owner() as Button
					var expected := "item.coin" if flags.size() == 1 else "ui.settings.back"
					if not focus or not panel.is_ancestor_of(focus) or focus.text != Localization.tr_key(expected):
						failed += 1
						push_error("Foco inicial incorrecto en Objetos")
					panel.call("_close")
					if not objects.has_focus():
						failed += 1
						push_error("Falta el foco al volver de Objetos")
				GameState.apply_save_dict({"flags": ["ticket", "has_lantern", "amulet", "amulet_used", "furin_gold", "furin_hung"], "pebbles": 2})
				GameState.is_paused = true
				objects.pressed.emit()
				await get_tree().process_frame
				await get_tree().process_frame
				var bag := pause.get("_objects") as Control
				if bag.get("items") != ["item.ticket", "item.lantern", "ui.tools.pebbles"] or not screen.encloses(bag.get_global_rect()):
					failed += 1
					push_error("Objetos en pausa tras cargar la partida")
				bag.call("_close")
				if not GameState.is_paused or not objects.has_focus() or GameState.note_open:
					failed += 1
					push_error("Cerrar objetos debe volver a pausa")
				GameState.reset_run()
			pause.free()
		var hud := Hud.new()
		vp.add_child(hud)
		EventBus.story_event.emit("scope_on")
		await get_tree().process_frame
		if hud._dot.visible or not hud._scope.visible:
			failed += 1
			push_error("La retícula no debe tapar el visor")
		EventBus.story_event.emit("scope_off")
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
			if not GameState.has_flag("objects_hint") or not hud._hint.text.contains(Localization.tr_key("ui.pause.objects")):
				failed += 1
				push_error("La primera inspección debe indicar dónde están los objetos")
		GameState.in_gameplay = false
		if hud._flash.get_index() > hud._stamp.get_index() or hud._paper.get_index() > hud._stamp.get_index():
			failed += 1
			push_error("El papel tapa el sello")
		if hud._diary._book.get_global_rect().get_center().distance_to(screen.get_center()) > 2.0:
			failed += 1
			push_error("Cuaderno descentrado")
		var initial := Localization.current_locale
		for ending: String in ["give", "ask", "board"]:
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
