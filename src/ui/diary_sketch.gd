class_name DiarySketch
extends Control
## Hand-crafted procedural watercolor & sepia-ink sketch canvas for each of the 5 Field Diary pages.
## Renders unique coastal illustrations matching Chapters 1-5 (no flat placeholder boxes, no pseudo-kanji!).

var page_index: int = 0:
	set(v):
		page_index = clampi(v, 0, 4)
		queue_redraw()

func _draw() -> void:
	var w: float = size.x
	var h: float = size.y
	if w < 10.0 or h < 10.0:
		return
	var r := Rect2(Vector2.ZERO, size)
	match page_index:
		0: _draw_ch1_train_coast(r, w, h)
		1: _draw_ch2_crossing_bridge(r, w, h)
		2: _draw_ch3_stairs_torii(r, w, h)
		3: _draw_ch4_cedar_lanterns(r, w, h)
		4: _draw_ch5_submerged_dawn(r, w, h)
	# Fine sepia sketchbook border frame
	draw_rect(r.grow(-1.0), Color(0.32, 0.22, 0.14, 0.55), false, 2.0)
	draw_rect(r.grow(-6.0), Color(0.32, 0.22, 0.14, 0.22), false, 1.0)
	# Small red fictional hanko wave seal stamp (top-left)
	var seal := Rect2(14.0, 14.0, 28.0, 28.0)
	draw_rect(seal, Color(0.76, 0.20, 0.15, 0.85), false, 2.0)
	draw_arc(Vector2(28.0, 30.0), 8.0, PI, TAU, 12, Color(0.76, 0.20, 0.15, 0.85), 1.8)
	draw_line(Vector2(19.0, 34.0), Vector2(37.0, 34.0), Color(0.76, 0.20, 0.15, 0.85), 1.6)

func _draw_ch1_train_coast(r: Rect2, w: float, h: float) -> void:
	# Bright midday turquoise coast seen from the Shiokaze train window
	draw_rect(r, Color(0.56, 0.82, 0.94, 0.72))
	draw_circle(Vector2(w * 0.78, h * 0.26), 22.0, Color(1.0, 0.94, 0.70, 0.88))
	# Soft cumulus cloud bands
	for c in [[0.28, 0.28, 34.0], [0.42, 0.24, 42.0], [0.56, 0.30, 30.0]]:
		draw_circle(Vector2(w * c[0], h * c[1]), c[2], Color(0.98, 0.97, 0.93, 0.75))
	# Distant blue ridge
	draw_colored_polygon(PackedVector2Array([
		Vector2(0.0, h * 0.56), Vector2(w * 0.26, h * 0.42), Vector2(w * 0.55, h * 0.52),
		Vector2(w * 0.82, h * 0.45), Vector2(w, h * 0.56), Vector2(w, h * 0.62), Vector2(0.0, h * 0.62)
	]), Color(0.32, 0.56, 0.64, 0.65))
	# Sea gradient bands
	draw_rect(Rect2(0.0, h * 0.56, w, h * 0.44), Color(0.08, 0.58, 0.64, 0.78))
	for i in 5:
		var wy := h * (0.64 + float(i) * 0.065)
		draw_line(Vector2(w * 0.08, wy), Vector2(w * 0.92, wy), Color(0.95, 0.99, 1.0, 0.36), 1.6)
	# Train window frame & sill silhouette
	draw_rect(r, Color(0.24, 0.16, 0.11, 0.88), false, 10.0)
	draw_line(Vector2(w * 0.36, 0.0), Vector2(w * 0.36, h), Color(0.24, 0.16, 0.11, 0.62), 3.0)
	draw_line(Vector2(w * 0.70, 0.0), Vector2(w * 0.70, h), Color(0.24, 0.16, 0.11, 0.62), 3.0)

func _draw_ch2_crossing_bridge(r: Rect2, w: float, h: float) -> void:
	draw_rect(r, Color(0.62, 0.86, 0.94, 0.70))
	draw_rect(Rect2(0.0, h * 0.52, w, h * 0.48), Color(0.10, 0.62, 0.66, 0.78))
	# Iconic white coastal bridge spanning across the lagoon
	draw_line(Vector2(0.0, h * 0.58), Vector2(w, h * 0.52), Color(0.97, 0.96, 0.92, 0.95), 7.0)
	for i in 6:
		var px := w * (0.12 + float(i) * 0.16)
		draw_line(Vector2(px, h * 0.56), Vector2(px, h * 0.74), Color(0.92, 0.90, 0.85, 0.9), 4.0)
	# Railway crossing X mark in ink (yellow/black clue!)
	var cx := w * 0.28
	var cy := h * 0.58
	draw_line(Vector2(cx, cy - 28.0), Vector2(cx, h), Color(0.16, 0.14, 0.12, 0.92), 5.0)
	draw_line(Vector2(cx - 26.0, cy - 16.0), Vector2(cx + 26.0, cy + 16.0), Color(0.92, 0.74, 0.18, 0.95), 6.0)
	draw_line(Vector2(cx + 26.0, cy - 16.0), Vector2(cx - 26.0, cy + 16.0), Color(0.16, 0.14, 0.12, 0.95), 5.0)
	# Red warning lights
	draw_circle(Vector2(cx - 12.0, cy + 28.0), 6.0, Color(0.84, 0.20, 0.16, 0.92))
	draw_circle(Vector2(cx + 12.0, cy + 28.0), 6.0, Color(0.84, 0.20, 0.16, 0.92))

func _draw_ch3_stairs_torii(r: Rect2, w: float, h: float) -> void:
	# Amber dusk sky
	draw_rect(r, Color(0.90, 0.54, 0.36, 0.74))
	draw_rect(Rect2(0.0, 0.0, w, h * 0.38), Color(0.38, 0.28, 0.48, 0.45))
	draw_circle(Vector2(w * 0.50, h * 0.38), 26.0, Color(1.0, 0.76, 0.40, 0.85))
	# Perspective stone stairs climbing toward the Torii
	for i in 9:
		var t := float(i) / 8.0
		var y := lerpf(h * 0.46, h * 0.98, t)
		var hw := lerpf(w * 0.10, w * 0.42, t)
		draw_line(Vector2(w * 0.5 - hw, y), Vector2(w * 0.5 + hw, y), Color(0.28, 0.20, 0.18, 0.78), 3.0)
	# Vermilion handrails
	draw_line(Vector2(w * 0.40, h * 0.46), Vector2(w * 0.06, h), Color(0.80, 0.22, 0.16, 0.92), 4.0)
	draw_line(Vector2(w * 0.60, h * 0.46), Vector2(w * 0.94, h), Color(0.80, 0.22, 0.16, 0.92), 4.0)
	# Torii gate silhouette at top
	draw_line(Vector2(w * 0.34, h * 0.26), Vector2(w * 0.66, h * 0.26), Color(0.76, 0.18, 0.14, 0.95), 7.0)
	draw_line(Vector2(w * 0.38, h * 0.32), Vector2(w * 0.62, h * 0.32), Color(0.76, 0.18, 0.14, 0.95), 4.0)
	draw_line(Vector2(w * 0.41, h * 0.26), Vector2(w * 0.41, h * 0.46), Color(0.76, 0.18, 0.14, 0.95), 5.0)
	draw_line(Vector2(w * 0.59, h * 0.26), Vector2(w * 0.59, h * 0.46), Color(0.76, 0.18, 0.14, 0.95), 5.0)
	# 3 small furin wind-chime sequence dots
	for fi in 3:
		var fx := w * (0.20 + float(fi) * 0.30)
		draw_circle(Vector2(fx, h * 0.14), 6.0, Color(0.95, 0.92, 0.84, 0.88))
		draw_line(Vector2(fx, h * 0.17), Vector2(fx, h * 0.25), Color(0.82, 0.24, 0.20, 0.82), 2.0)

func _draw_ch4_cedar_lanterns(r: Rect2, w: float, h: float) -> void:
	# Deep indigo sanctuary night
	draw_rect(r, Color(0.08, 0.13, 0.26, 0.92))
	# Towering cedar trunks framing center path
	for tx in [0.10, 0.24, 0.76, 0.90]:
		draw_rect(Rect2(w * tx - 9.0, 0.0, 18.0, h), Color(0.04, 0.06, 0.10, 0.95))
	# 3 glowing stone lanterns (key puzzle clue!)
	for lpos in [[0.28, 0.68], [0.50, 0.52], [0.72, 0.68]]:
		var p := Vector2(w * lpos[0], h * lpos[1])
		draw_circle(p, 20.0, Color(1.0, 0.72, 0.30, 0.24))
		draw_circle(p, 8.0, Color(1.0, 0.80, 0.40, 0.94))
		draw_rect(Rect2(p.x - 6.0, p.y + 8.0, 12.0, 26.0), Color(0.32, 0.32, 0.36, 0.88))
	# Distant eerie cyan eyes hint
	draw_circle(Vector2(w * 0.50 - 4.0, h * 0.28), 2.5, Color(0.24, 0.96, 0.90, 0.88))
	draw_circle(Vector2(w * 0.50 + 4.0, h * 0.28), 2.5, Color(0.24, 0.96, 0.90, 0.88))

func _draw_ch5_submerged_dawn(r: Rect2, w: float, h: float) -> void:
	# Deep night fading into pink-gold dawn horizon
	draw_rect(r, Color(0.14, 0.22, 0.42, 0.88))
	draw_rect(Rect2(0.0, h * 0.34, w, h * 0.22), Color(0.92, 0.56, 0.42, 0.55))
	draw_circle(Vector2(w * 0.50, h * 0.52), 24.0, Color(1.0, 0.84, 0.52, 0.92))
	# Shimmering dawn sea
	draw_rect(Rect2(0.0, h * 0.52, w, h * 0.48), Color(0.08, 0.30, 0.44, 0.90))
	draw_line(Vector2(w * 0.36, h * 0.56), Vector2(w * 0.64, h * 0.56), Color(1.0, 0.84, 0.56, 0.72), 2.5)
	draw_line(Vector2(w * 0.42, h * 0.62), Vector2(w * 0.58, h * 0.62), Color(1.0, 0.84, 0.56, 0.55), 2.0)
	# Submerged railway rails disappearing straight into the rising sun
	draw_line(Vector2(w * 0.22, h), Vector2(w * 0.47, h * 0.53), Color(0.76, 0.78, 0.84, 0.88), 3.0)
	draw_line(Vector2(w * 0.78, h), Vector2(w * 0.53, h * 0.53), Color(0.76, 0.78, 0.84, 0.88), 3.0)
	for i in 7:
		var t := float(i) / 6.0
		var ry := lerpf(h * 0.56, h * 0.96, t)
		var hw := lerpf(w * 0.04, w * 0.26, t)
		draw_line(Vector2(w * 0.5 - hw, ry), Vector2(w * 0.5 + hw, ry), Color(0.30, 0.22, 0.18, 0.68), 2.0)
