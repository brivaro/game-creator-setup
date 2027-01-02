// Emisor de Godot 4.8: materiales .tres, horas .tres, escenas .tscn, ajustes de importación y datos del mundo.
// Con --keep-scenes no reescribe src/world/regions (úsalo si has retocado esas escenas a mano en el editor).
import { PLACES } from './shortcuts.mjs';
import { mkdirSync, writeFileSync, existsSync, readdirSync, readFileSync } from 'node:fs'; import { chain, T, RY, I4 } from './lib.mjs'; import * as L from './layout.mjs'; import { regions, scatter } from './regions.mjs'; import { MODELS, levels } from './vegetation.mjs'; import { TOD_PRESETS, MOON } from './tod.mjs'; import { story, CAT, WILDLIFE, FLOCKS, KOI, DRAGONFLIES, FIREFLIES, GRAPHS } from './story.mjs'; import { SEATRACK } from './regions.mjs'; import { MATS, parts, shade } from './scenes.mjs'; import { PROPS } from './props.mjs'; import { FAUNA } from './fauna.mjs'; import { Kit } from './kit.mjs'; import { writeGLB } from './lib.mjs'; import { buildConductor, poseData, BONES } from './conductor.mjs'; import { H, terrainBlinds } from './terrain.mjs'; import { unchanged } from './cache.mjs';
const n = (v) => { const s = Number(v.toFixed(5)).toString(); return /[.e]/.test(s) ? s : s + '.0'; }, col = (c) => `Color(${c.slice(0, 3).map(n).join(', ')}, ${n(c[3] ?? 1)})`, xform = (m) => `Transform3D(${[m[0], m[4], m[8], m[1], m[5], m[9], m[2], m[6], m[10], m[12], m[13], m[14]].map(n).join(', ')})`;
const val = (v) => (typeof v === 'string' ? JSON.stringify(v) : typeof v === 'boolean' ? String(v) : typeof v === 'number' ? (Number.isInteger(v) ? String(v) : n(v)) : v.vec ? `Vector3(${v.vec.map(n).join(', ')})` : v.sarr ? `PackedStringArray(${v.sarr.map((s) => JSON.stringify(s)).join(', ')})` : v.varr ? `PackedVector3Array(${v.varr.flat().map(n).join(', ')})` : v.iarr ? `PackedInt32Array(${v.iarr.join(', ')})` : v.raw);
export const CLASSES = { Grove: ['Node3D', 'world/grove'], NightFall: ['Node3D', 'world/night_fall'], IceDoor: ['Node3D', 'stealth/ice_door'], IceStore: ['Node3D', 'stealth/ice_store'], StepsAbove: ['Node3D', 'stealth/steps_above'], DepotClock: ['Node3D', 'interact/depot_clock'], DepotVisit: ['Area3D', 'interact/depot_visit'], MusicRoom: ['Node3D', 'world/music_room'], Interactable: ['Area3D', 'interact/interactable'], LoreNote: ['Area3D', 'interact/lore_note'], SwitchLever: ['Area3D', 'interact/switch_lever'], SequenceButton: ['Area3D', 'interact/sequence_button'], Telescope: ['Area3D', 'interact/telescope'], PhoneBooth: ['Area3D', 'interact/phone_booth'], RadioSet: ['Area3D', 'interact/radio_set'], StoneLantern: ['Area3D', 'interact/stone_lantern'], SwitchPuzzle: ['Node3D', 'interact/switch_puzzle'], SequencePuzzle: ['Node3D', 'interact/sequence_puzzle'], FinalChoice: ['Node3D', 'interact/final_choice'], FlagMover: ['Node3D', 'world/flag_mover'], StoryTrigger: ['Area3D', 'world/story_trigger'], SketchSpot: ['Area3D', 'interact/sketch_spot'], HideSpot: ['Area3D', 'stealth/hide_spot'], SlatDoor: ['Area3D', 'stealth/slat_door'], NightStreet: ['Node3D', 'world/night_street'], GazeStatue: ['Node3D', 'stealth/gaze_statue'], Apparition: ['Node3D', 'stealth/apparition'], HauntedMirror: ['Node3D', 'stealth/haunted_mirror'], Spinner: ['Node3D', 'world/spinner'], StampStand: ['Area3D', 'interact/stamp_stand'], LostTray: ['Area3D', 'interact/lost_tray'], PebblePile: ['Area3D', 'interact/pebble_pile'], NoiseTrap: ['Area3D', 'stealth/noise_trap'], Scare: ['Node3D', 'stealth/scare'], Conductor: ['scene', 'stealth/conductor'], Announcement: ['Area3D', 'world/announcement'], Bicycle: ['Area3D', 'vehicles/bicycle'], Handcar: ['Area3D', 'vehicles/handcar'], SignalMark: ['Node3D', 'interact/signal_mark'], HouseVisit: ['Node3D', 'stealth/house_visit'], RadioLure: ['Area3D', 'interact/radio_lure'], ChalkBoard: ['Node3D', 'world/chalk_board'], SoundSpot: ['Node3D', 'world/sound_spot'], Prop: ['Node3D', ''] };
class Scene {
  constructor(root) { this.e = new Map(); this.s = new Map(); this.x = []; this.b = [`[node name="${root}" type="Node3D"]\n`]; }
  occluder(boxes) { if (!boxes.length) return; const F = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]; this.x.push(`[sub_resource type="ArrayOccluder3D" id="Blinds"]\nvertices = PackedVector3Array(${boxes.flat(2).map(n).join(', ')})\nindices = PackedInt32Array(${boxes.flatMap((_, i) => F.flatMap(([a, b, c, d]) => [a, b, c, a, c, d].map((q) => q + i * 8))).join(', ')})\n`); this.node('Blinds', 'OccluderInstance3D', '.', { occluder: 'SubResource("Blinds")' }); }
  ext(type, path) { const k = type + path; if (!this.e.has(k)) this.e.set(k, `${this.e.size + 1}`); return `ExtResource("${this.e.get(k)}")`; }
  box(s) { const k = s.map(n).join(', '); if (!this.s.has(k)) this.s.set(k, `Box_${this.s.size + 1}`); return `SubResource("${this.s.get(k)}")`; }
  node(name, type, parent, props = {}, inst) { this.b.push(`[node name="${name}"${inst ? '' : ` type="${type}"`} parent="${parent}"${inst ? ` instance=${inst}` : ''}${props.groups ? ` groups=[${props.groups.map((g) => `"${g}"`).join(', ')}]` : ''}]\n${Object.entries(props).filter(([k]) => k !== 'groups').map(([k, v]) => `${k} = ${v}`).join('\n')}\n`); }
  put(o, parent = '.') {
    const [type, src] = CLASSES[o.c], path = parent === '.' ? o.id : `${parent}/${o.id}`, m = chain(T(...o.p), RY(o.ry || 0)), props = { transform: xform(m) };
    if (type === 'scene') { for (const [k, v] of Object.entries(o.x || {})) props[k] = val(v); this.node(o.id, '', parent, props, this.ext('PackedScene', `res://src/${src}.tscn`)); return; }
    if (src) props.script = this.ext('Script', `res://src/${src}.gd`); if (type === 'Area3D') { props.collision_layer = { trigger: 0, hide: 32 }[o.layer] ?? 4; props.collision_mask = o.layer ? 2 : 0; } for (const [k, v] of Object.entries(o.x || {})) props[k] = val(v); this.node(o.id, type, parent, props);
    if (o.box) this.node('Shape', 'CollisionShape3D', path, { ...(o.boxp ? { transform: xform(T(...o.boxp)) } : {}), shape: this.box(o.box) });
    if (o.vis) this.node('Visual', '', path, o.vis[1] ? { transform: xform(o.vis[1]) } : {}, this.ext('PackedScene', `res://assets/world/props/${o.vis[0]}.glb`));
    if (o.body) { this.node('Body', 'AnimatableBody3D', path, { transform: xform(T(...o.body.slice(0, 3))), collision_layer: 1, collision_mask: 0, sync_to_physics: 'false' }); this.node('Shape', 'CollisionShape3D', `${path}/Body`, { shape: this.box(o.body.slice(3)) }); }
    for (const k of o.kids || []) this.put(k, path);
  }
  text() { return `[gd_scene load_steps=${this.e.size + this.s.size + this.x.length + 1} format=3]\n\n${[...this.e].map(([k, id]) => { const [, t, p] = /^(PackedScene|Script)(.*)$/.exec(k); return `[ext_resource type="${t}" path="${p}" id="${id}"]`; }).join('\n')}\n\n${[...this.s].map(([k, id]) => `[sub_resource type="BoxShape3D" id="${id}"]\nsize = Vector3(${k})\n`).join('\n')}\n${this.x.join('\n')}${this.x.length ? '\n' : ''}${this.b.join('\n')}`; }
}
const importGLB = (res, mats, lods) => `[remap]

importer="scene"
importer_version=1
type="PackedScene"

[deps]

source_file="${res}"

[params]

nodes/root_type=""
nodes/root_name=""
nodes/apply_root_scale=true
nodes/root_scale=1.0
nodes/use_name_suffixes=true
nodes/use_node_type_suffixes=true
meshes/ensure_tangents=true
meshes/generate_lods=${lods}
meshes/create_shadow_meshes=true
meshes/light_baking=0
meshes/force_disable_compression=true
animation/import=false
import_script/path=""
materials/extract=0
_subresources={
"materials": {
${mats.map((m) => `"${m}": {\n"use_external/enabled": true,\n"use_external/path": "res://assets/materials/${m}.tres"\n}`).join(',\n')}
}
}
gltf/naming_version=2
gltf/embedded_image_handling=1
`;
function material(name, m) {
  const ex = [], ref = (t, p) => { ex.push(`[ext_resource type="${t}" path="${p}" id="${ex.length + 1}"]`); return `ExtResource("${ex.length}")`; }, P = 'res://assets/textures/pbr_cc0/', W = 'res://assets/world/tex/', o = [`resource_name = "${name}"`]; let type = 'StandardMaterial3D';
  if (m.shader) {
    type = 'ShaderMaterial'; o.push('render_priority = 0', `shader = ${ref('Shader', `res://assets/shaders/world/${m.shader}.gdshader`)}`); const p = (k, v) => o.push(`shader_parameter/${k} = ${v}`), t = (k, f) => p(k, ref('Texture2D', f));
    if (m.shader === 'terrain') { for (const [k, f] of [['tex_grass', 'grass_albedo'], ['tex_soil', 'forest_albedo'], ['tex_rock', 'concrete_albedo'], ['tex_sand', 'sand_albedo'], ['nrm_grass', 'grass_normal'], ['nrm_soil', 'forest_normal'], ['nrm_rock', 'concrete_normal']]) t(k, `${P}${f}.jpg`); t('tex_gravel', W + 'pebbles_albedo.png'); t('tex_noise', W + 'noise.png'); t('tex_caustics', W + 'caustics.png'); }
    if (m.shader === 'asphalt') {
      for (const map of ['albedo', 'rough', 'normal']) t('tex_' + map, P + m.tex + '_' + map + '.jpg');
      t('tex_noise', W + 'noise.png');
      p('tint', col(m.tint)); p('scale_m', n(m.size)); p('rough', n(m.rough)); p('bump', n(m.ns));
    }
    if (m.shader === 'conductor') { t('tex_noise', W + 'noise.png'); p('cloth_color', col(m.tint)); }
    if (m.shader === 'con_paper') { t('tex_ticket', W + 'tickets.png'); t('tex_noise', W + 'noise.png'); }
    if (m.shader === 'weave') { t('tex_noise', W + 'noise.png'); p('base_color', col(m.tint)); p('rough', n(m.rough)); p('thread', n(m.thread)); p('bump', n(m.bump)); }
    if (m.shader === 'con_flesh') { t('tex_noise', W + 'noise.png'); p('base_color', col(m.tint)); p('rough', n(m.rough)); p('metal', n(m.metal || 0)); p('bump', n(m.bump)); }
    if (m.shader === 'water' || m.shader === 'paddy') { t('tex_normal', W + 'water_normal.png'); t('tex_noise', W + 'noise.png'); if (name === 'water_still') p('still', '1.0'); }
    if (m.shader === 'light_shaft' || m.shader === 'steam' || m.shader === 'mist') t('tex_noise', W + 'noise.png'); if (m.shader === 'ticket') t('tex_ticket', W + 'tickets.png'); if (m.shader === 'glint') { t('tex_noise', W + 'noise.png'); p('glint_color', col(m.tint)); } if (m.shader === 'cloth') { t('tex_weave', P + 'stucco_albedo.jpg'); p('cloth_color', col(m.tint)); }
    if (m.shader === 'foliage') { t('tex_leaves', W + 'leaves.png'); p('leaf_color', col(m.tint)); p('leaf_light', col(m.tint.map((v, i) => Math.min(1, v * [1.7, 1.42, 1.25][i] + [0.09, 0.07, 0.01][i])))); }
    if (m.shader === 'grass') for (const k of ['base_color', 'tip_color', 'petal_color', 'fade_start', 'fade_end', 'appear_start', 'appear_end']) if (m[k] !== undefined) p(k, Array.isArray(m[k]) ? col(m[k]) : n(m[k]));
  } else {
    o.push('vertex_color_use_as_albedo = true', `albedo_color = ${col(m.tint)}`, `metallic = ${n(m.metal || 0)}`, `roughness = ${n(Math.min(1, m.rough))}`); if (m.alpha === 'blend') o.push('transparency = 1'); if (m.two) o.push('cull_mode = 2');
    if (m.tex) { const D = m.own ? W : P, X = m.own ? 'png' : 'jpg'; o.push(`albedo_texture = ${ref('Texture2D', `${D}${m.tex}_albedo.${X}`)}`, `roughness_texture = ${ref('Texture2D', `${D}${m.tex}_rough.${X}`)}`, 'roughness_texture_channel = 0', 'normal_enabled = true', `normal_scale = ${n(m.ns)}`, `normal_texture = ${ref('Texture2D', `${D}${m.tex}_normal.${X}`)}`, `uv1_scale = Vector3(${n(1 / m.size)}, ${n(1 / m.size)}, ${n(1 / m.size)})`, 'texture_filter = 5'); }
    if (m.relief) o.push('heightmap_enabled = true', `heightmap_scale = ${n(m.relief / m.size * 100)}`, 'heightmap_deep_parallax = true', 'heightmap_min_layers = 8', 'heightmap_max_layers = 28', `heightmap_texture = ${ref('Texture2D', `${m.own ? W : P}${m.tex}_height.png`)}`);
    if (m.emit) o.push('emission_enabled = true', `emission = ${col(m.emit)}`, `emission_energy_multiplier = ${n(m.energy)}`); if (m.night) o.push(`metadata/night_energy = ${n(m.night)}`);
  }
  return `[gd_resource type="${type}"${ex.length ? ` load_steps=${ex.length + 1}` : ''} format=3]\n\n${ex.join('\n')}${ex.length ? '\n\n' : ''}[resource]\n${o.join('\n')}\n`;
}
const r3 = (v) => Math.round(v * 1000) / 1000, pt = (p) => [r3(p[0]), r3(p[1]), r3(p[2])];
export function writeMaterials(dir) {
  for (const [k, m] of Object.entries(MATS)) writeFileSync(`${dir}/${k}.tres`, material(k, m));
}
export async function emitGodot(ROOT, names) {
  const A = `${ROOT}/assets/world`, MD = `${ROOT}/assets/materials`, keep = process.argv.includes('--keep-scenes'); for (const d of [MD, `${A}/props`, `${ROOT}/src/world/regions`, `${ROOT}/config/lighting_presets`]) mkdirSync(d, { recursive: true });
  writeMaterials(MD);
  // Importación: sin compresión de posiciones (evita temblor en mallas grandes) y con los materiales .tres enlazados.
  const imp = (dir, f, geos, lods) => {
    const path = `${A}/${dir}/${f}.glb.import`;
    const uid = existsSync(path) ? readFileSync(path, 'utf8').match(/^uid="uid:\/\/[^"]+"/m)?.[0] : null;
    const source = importGLB(`res://assets/world/${dir}/${f}.glb`, [...new Set(geos.flatMap((g) => [...g.groups.keys()]))], lods);
    writeFileSync(path, uid ? source.replace('type="PackedScene"', 'type="PackedScene"\n' + uid) : source);
  };
  { const same = [unchanged('props', 'props.mjs', Object.keys(PROPS).map((k) => `${A}/props/${k}.glb`)), unchanged('fauna', 'fauna.mjs', [])]; if (same.includes(false)) for (const [k, mats] of await (await import('./pieces.mjs')).buildPieces(`${A}/props`)) imp('props', k, [{ groups: new Map(mats.map((m) => [m, 1])) }], 'true'); }
  if (!unchanged('props', 'props.mjs', Object.keys(PROPS).map((k) => `${A}/props/${k}.glb`)) || !unchanged('fauna', 'fauna.mjs', [])) for (const [k, f] of Object.entries({ ...PROPS, ...FAUNA })) { const g = new Kit(); f(g); if (/^(mio|mio_sit|jizo_child|rider_\w+|cat_\w+)$/.test(k)) shade(g, 0.10, 0.45); else if (!/^(con_lamp|wall_arm)$/.test(k)) shade(g, 0.35, 0.65); writeGLB(`${A}/props/${k}.glb`, parts(g, k), MATS); imp('props', k, [g, ...(g.rig || []).map((q) => q.k)], 'true'); }
  if (!unchanged('conductor', 'conductor.mjs', [`${A}/props/conductor.glb`, `${A}/conductor.json`])) { const body = buildConductor(); writeGLB(`${A}/props/conductor.glb`, body, MATS, BONES); imp('props', 'conductor', body.map((q) => q.geo), 'true'); writeFileSync(`${A}/conductor.json`, JSON.stringify(poseData())); }
  for (const k of names) imp('regions', k, [regions[k]], 'false'); const G = (m) => ({ groups: new Map([[m, 1]]) }); imp('regions', 'terrain', [G('terrain')], 'false'); imp('regions', 'sea', [G('water')], 'false'); for (const f of readdirSync(`${A}/models`).filter((x) => x.endsWith('.glb'))) { const k = f.slice(0, -4), g = new Kit(); if (MODELS[k]) MODELS[k].f(g); else { const K = await import('./kit.mjs'); if (k === 'train_car') (K.trainCar(g), K.sunShafts(g, TOD_PRESETS.ride)); else if (k === 'strap') K.strap(g); else K.doorLeaf(g, 1, 0); } imp('models', k, [g], MODELS[k] ? 'false' : 'true'); }
  for (const [k, p] of Object.entries(TOD_PRESETS)) writeFileSync(`${ROOT}/config/lighting_presets/${k}.tres`, `[gd_resource type="Resource" script_class="LightingPreset" load_steps=2 format=3]\n\n[ext_resource type="Script" path="res://config/lighting_preset.gd" id="1"]\n\n[resource]\nscript = ExtResource("1")\npreset_id = "${k}"\nsun_azimuth_deg = ${n(p.az)}\nsun_elevation_deg = ${n(p.el)}\nsun_color = ${col(p.sun)}\nsun_energy = ${n(p.energy)}\nmoon_energy = ${n(p.moon)}\nambient_color = ${col(p.amb)}\nambient_energy = ${n(p.ambE)}\nfog_color = ${col(p.fog)}\nfog_density = ${n(p.fogD)}\nexposure = ${n(p.exp)}\nsaturation = ${n(p.sat)}\ncontrast = ${n(p.con)}\nglow_intensity = ${n(p.glow)}\nsky_zenith = ${col(p.zenith)}\nsky_middle = ${col(p.middle)}\nsky_horizon = ${col(p.horizon)}\nsky_ground = ${col(p.ground)}\ncloud_light = ${col(p.cl)}\ncloud_shade = ${col(p.cs)}\nstars = ${n(p.stars)}\nsun_disc = ${n(p.disc)}\ncirrus = ${n(p.cirrus)}\nwater_shallow = ${col(p.shallow)}\nwater_mid = ${col(p.mid)}\nwater_deep = ${col(p.deep)}\ncaustics = ${n(p.caustic)}\nlamps = ${n(p.lamps)}\nmoon_azimuth_deg = ${n(p.moonAz)}\nmoon_elevation_deg = ${n(p.moonEl)}\nmoon_color = ${col(p.moonCol)}\nmoon_disc_color = ${col(p.moonDisc)}\nmoon_size = ${n(p.moonSize)}\nmist = ${n(p.mist)}\n`);
  // Escenas de zona: geometría, luces y todo lo interactivo como nodos editables
  const title = (s) => s.replace(/(^|_)(\w)/g, (_, a, b) => b.toUpperCase()), zones = names.filter((k) => !k.startsWith('via_')), W = new Scene('World');
  for (const z of zones) { const s = new Scene(title(z)); s.node('Geometry', '', '.', {}, s.ext('PackedScene', `res://assets/world/regions/${z}.glb`)); s.node('Lights', 'Node3D', '.'); regions[z].lights.forEach((l, i) => s.node(`Light${i + 1}`, 'OmniLight3D', 'Lights', { transform: xform(T(...l.p)), light_color: col(l.c), light_energy: n(l.e), omni_range: n(l.r), omni_attenuation: '1.3', distance_fade_enabled: 'true', distance_fade_begin: '46.0', distance_fade_length: '18.0', groups: [l.always ? 'always_lights' : 'practical_lights'] })); s.occluder(regions[z].blinds); for (const o of story[z] || []) s.put(o); const f = `${ROOT}/src/world/regions/${z}.tscn`; if (!keep || !existsSync(f) || process.argv.includes('--refresh-scene=' + z)) writeFileSync(f, s.text()); W.node(title(z), '', '.', {}, W.ext('PackedScene', `res://src/world/regions/${z}.tscn`)); }
  W.node('Terrain', '', '.', {}, W.ext('PackedScene', 'res://assets/world/regions/terrain.glb')); { const b = terrainBlinds(); W.x.push(`[sub_resource type="ArrayOccluder3D" id="Blinds"]\nvertices = PackedVector3Array(${b.v.flat().map(n).join(', ')})\nindices = PackedInt32Array(${b.i.join(', ')})\n`); W.node('TerrainBlinds', 'OccluderInstance3D', '.', { occluder: 'SubResource("Blinds")' }); } W.node('Sea', '', '.', {}, W.ext('PackedScene', 'res://assets/world/regions/sea.glb')); W.node('Railway', 'Node3D', '.'); for (const k of names.filter((x) => x.startsWith('via_'))) W.node(title(k), '', 'Railway', {}, W.ext('PackedScene', `res://assets/world/regions/${k}.glb`)); W.node('Scatter', 'Node3D', '.', { script: W.ext('Script', 'res://src/world/scatter_field.gd') }); W.node('Wildlife', 'Node3D', '.', { script: W.ext('Script', 'res://src/world/wildlife.gd') }); writeFileSync(`${ROOT}/src/world/world.tscn`, W.text());
  // Datos: recorrido, horas, capítulos, puntos de guardado, vías, grafos del Revisor, animales
  const R = L.ROUTE, yaw = (d) => { const a = L.along(Math.max(0.5, d)), b = L.along(Math.min(R.at(-1)[3] - 0.5, d + 3)); return r3(Math.atan2(-(b[0] - a[0]), -(b[2] - a[2])) * 57.2958); }, cp = (id, d, dy = 0) => ({ id, s: r3(d), pos: pt(L.along(Math.max(0.5, d)).map((v, i) => v + (i === 1 ? dy : 0))), yaw: yaw(d) }), s = L.s;
  const ch = L.CHAPTERS(), data = { sea: 0, route: R.filter((_, i) => i % 2 === 0 || i === R.length - 1).map((p) => p.map(r3)), tod: L.TOD().map(([d, p]) => ({ s: r3(d), preset: p })), chapters: ch.map((c) => ({ n: c.n, s: r3(c.s), key: c.key })), checkpoints: [cp('anden', 1.5, 0.05), cp('camino', s('camino') + 1, 0.1), cp('cruce', s('cruce') - 6, 0.1), cp('puente', s('puente') + 2, 0.1), cp('mirador', s('mirador') - 8, 0.1), cp('puerto', s('isla') + 2, 0.1), cp('calle', s('cima') + 6, 0.1), { ...cp('casa', s('verja') + 5, 0.1), pos: [525.4, 26.5, -450.4], yaw: -120 }, cp('jardin', s('jardin') - 2, 0.1), cp('laberinto', s('laberinto') - 4, 0.1), cp('santuario', s('santuario') + 5, 0.1), cp('tunel', s('tunel') - 3, 0.1), cp('orilla', s('orilla') + 4, 0.1), cp('andenmar', s('andenmar') + 1, 0.1)],
    ambience: [[-1, 'amb_day', 'theme'], [0, 'amb_day', ''], [s('camino'), 'amb_fields', 'fields'], [s('puente') - 6, 'amb_sea', ''], [s('mirador') - 14, 'amb_sea', 'theme'], [L.ROUTE.find((p) => p[0] >= 313 && p[2] < -270)[3], 'amb_sea', ''], [s('isla'), 'amb_dusk', 'dusk'], [s('verja'), 'amb_house', 'house'], [s('jardin'), 'amb_night', 'hunt'], [s('santuario') - 6, 'amb_night', 'shrine'], [s('campana') + 26, 'amb_night', 'hunt'], [s('tunel'), 'amb_tunnel', 'hunt'], [s('orilla'), 'amb_shore', 'sea']].map(([d, bed, music]) => ({ s: r3(d), bed, music })),
    track: L.TRACK.filter((_, i) => i % 2 === 0).map(pt), sea_track: SEATRACK.map(pt).reverse(), mirage_track: L.MIRAGE.map(pt), train: { start_z: L.TRAIN_START, stop_z: L.TRAIN_STOP, floor: 0.95, tunnel: L.TRAIN_TUNNEL }, moon: { az: MOON.az, el: MOON.el, color: MOON.color }, graphs: Object.fromEntries(Object.entries(GRAPHS).map(([k, g]) => [k, { points: g.points.map(pt), edges: g.edges, wander: g.wander }])), cat: CAT.map((c) => ({ p: pt(c.p), until: c.until, ...(c.via ? { via: c.via.map(pt) } : {}), ...(c.to ? { to: pt(c.to) } : {}) })), wildlife: WILDLIFE.map((w) => ({ ...w, p: pt(w.p) })), eaves: zones.flatMap((z) => regions[z].eaves.map((e) => e.map(r3))), flocks: FLOCKS, koi: KOI.map(pt), dragonflies: DRAGONFLIES, fireflies: FIREFLIES, places: PLACES, menu: { eye: [92, 26, 640], look: [14, 9, 430] } };
  writeFileSync(`${A}/world.json`, JSON.stringify(data)); void H; void I4;
  // Vegetación por niveles. Las celdas de un nivel lejano contienen enteras las del cercano: un solo orden sirve para todos. Dentro de la más
  // pequeña van barajadas, para que dibujar menos (calidad baja) ralee por igual.
  const models = [], mix = (i) => ((i * 2654435761) >>> 0) / 4294967296; for (const [m, a] of Object.entries(scatter)) { const lv = levels(m), sizes = [...new Set(lv.map((v) => v.cell))].sort((p, q) => q - p), at = (v, c) => [Math.floor(v[12] / c), Math.floor(v[14] / c)], list = a.map((v, i) => ({ v, k: [...sizes.flatMap((c) => at(v, c)), mix(i)] })).sort((p, q) => { for (let i = 0; i < p.k.length; i++) if (p.k[i] !== q.k[i]) return p.k[i] - q.k[i]; return 0; }), f = new Float32Array(a.length * 12); list.forEach(({ v }, o) => f.set([v[0], v[4], v[8], v[12], v[1], v[5], v[9], v[13], v[2], v[6], v[10], v[14]], o * 12));
    models.push({ model: m, levels: lv.map((v) => { const cells = []; let was = null; list.forEach(({ v: M }, o) => { const k = at(M, v.cell).join(); if (k !== was) { cells.push([o, 0]); was = k; } cells.at(-1)[1]++; }); return { model: v.model, begin: v.begin, end: v.end, shadow: v.shadow, ...(v.lod ? { lod: v.lod } : {}), cells }; }), data: Buffer.from(f.buffer).toString('base64') }); } writeFileSync(`${A}/scatter.json`, JSON.stringify({ models }));
  console.log(`godot: ${Object.keys(MATS).length} materiales, ${zones.length} escenas, ${models.reduce((q, m) => q + m.levels.reduce((n, v) => n + v.cells.length, 0), 0)} celdas de vegetación`);
}
