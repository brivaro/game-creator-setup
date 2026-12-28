class_name ChapterBeats
extends RefCounted
## Structured narrative & internal monologue manifest (Phase 5 VO export & Steam Section 3 tracking).
## Zero copyrighted/trademarked Japanese names. All text lives in res://config/i18n/strings.csv.

const VO_BEATS: Array[Dictionary] = [
	{"id": "vo_001", "chapter": 1, "speaker": "speaker.protagonist", "text_key": "vo.ch1.intro", "mood": "nostalgic_warm", "duration_sec": 5.0},
	{"id": "vo_002", "chapter": 1, "speaker": "speaker.protagonist", "text_key": "vo.ch1.ftue_diary", "mood": "curious_soft", "duration_sec": 4.6},
	{"id": "vo_003", "chapter": 2, "speaker": "speaker.protagonist", "text_key": "vo.ch2.arrive", "mood": "sunny_quiet", "duration_sec": 4.8},
	{"id": "vo_004", "chapter": 2, "speaker": "speaker.protagonist", "text_key": "vo.ch2.vending_hint", "mood": "observant", "duration_sec": 4.5},
	{"id": "vo_005", "chapter": 2, "speaker": "speaker.protagonist", "text_key": "vo.ch2.vending_solved", "mood": "relieved", "duration_sec": 4.8},
	{"id": "vo_006", "chapter": 3, "speaker": "speaker.protagonist", "text_key": "vo.ch3.dusk_shift", "mood": "wistful_dusk", "duration_sec": 4.6},
	{"id": "vo_007", "chapter": 3, "speaker": "speaker.protagonist", "text_key": "vo.ch3.mirror_anomaly", "mood": "uneasy_whisper", "duration_sec": 4.4},
	{"id": "vo_008", "chapter": 3, "speaker": "speaker.protagonist", "text_key": "vo.ch3.furin_solved", "mood": "focused", "duration_sec": 4.2},
	{"id": "vo_009", "chapter": 4, "speaker": "speaker.protagonist", "text_key": "vo.ch4.night_warning", "mood": "tense_low", "duration_sec": 5.0},
	{"id": "vo_010", "chapter": 4, "speaker": "speaker.protagonist", "text_key": "vo.ch4.lantern_lit", "mood": "breathless", "duration_sec": 3.6},
	{"id": "vo_011", "chapter": 4, "speaker": "speaker.protagonist", "text_key": "vo.ch4.lanterns_done", "mood": "determined", "duration_sec": 4.5},
	{"id": "vo_012", "chapter": 5, "speaker": "speaker.protagonist", "text_key": "vo.ch5.tracks", "mood": "awed_quiet", "duration_sec": 4.8},
	{"id": "vo_013", "chapter": 5, "speaker": "speaker.protagonist", "text_key": "vo.ch5.dawn", "mood": "peaceful_closure", "duration_sec": 6.0},
	{"id": "vo_014", "chapter": 4, "speaker": "speaker.protagonist", "text_key": "vo.caught", "mood": "startled_soft", "duration_sec": 3.0},
	{"id": "vo_015", "chapter": 1, "speaker": "speaker.protagonist", "text_key": "vo.ch1.postcard", "mood": "curious_soft", "duration_sec": 4.6},
	{"id": "vo_016", "chapter": 2, "speaker": "speaker.protagonist", "text_key": "vo.ch2.bike_note", "mood": "observant", "duration_sec": 4.2},
	{"id": "vo_017", "chapter": 2, "speaker": "speaker.protagonist", "text_key": "vo.ch2.train_passing", "mood": "surprised_soft", "duration_sec": 4.4},
	{"id": "vo_018", "chapter": 3, "speaker": "speaker.protagonist", "text_key": "vo.ch3.noren_note", "mood": "uneasy_soft", "duration_sec": 4.6},
	{"id": "vo_019", "chapter": 4, "speaker": "speaker.protagonist", "text_key": "vo.ch4.jizo_plaque", "mood": "hushed", "duration_sec": 4.6},
	{"id": "vo_020", "chapter": 5, "speaker": "speaker.protagonist", "text_key": "vo.ch5.bench_note", "mood": "wistful_quiet", "duration_sec": 4.6},
]

static func get_beats_for_chapter(chapter_index: int) -> Array[Dictionary]:
	var result: Array[Dictionary] = []
	for beat in VO_BEATS:
		if int(beat.get("chapter", 0)) == chapter_index:
			result.append(beat)
	return result
