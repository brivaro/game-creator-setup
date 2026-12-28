"""
Proyecto Marea de Verano (SummerTide) — Phase 3 Modular Kit Generator
Target: Blender 5.3.1 (compatible with Blender 4.2+)
Output: Normalized GLBs (1u = 1m, pivot at base/feet, Y-up via glTF export, applied scale).

Usage (headless from project root):
    blender --background --python tools/blender/build_modular_kit.py -- assets/models/modular_kit
    blender --background --python tools/blender/build_modular_kit.py -- assets/models/modular_kit --only crossing_gate_module,furin_chime

Safety: Generates clean original stylized-PBR geometry with zero real trademarks or kanji.
Run inside a committed Git milestone before replacing graybox nodes.
"""

import os
import sys
import math
import bpy
from mathutils import Vector


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_material(
    name,
    color,
    roughness=0.72,
    metallic=0.0,
    emission=None,
    emission_strength=0.0,
    alpha=1.0,
):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (*color, 1.0)
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
        if emission and "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
            bsdf.inputs["Emission Strength"].default_value = emission_strength
        if alpha < 1.0 and "Alpha" in bsdf.inputs:
            bsdf.inputs["Alpha"].default_value = alpha
            if hasattr(mat, "blend_method"):
                mat.blend_method = "BLEND"
    return mat


def add_box(name, size, loc, mat, bevel=0.025, rot=(0.0, 0.0, 0.0)):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel > 0.0:
        mod = obj.modifiers.new(name="Bevel", type="BEVEL")
        mod.width = bevel
        mod.segments = 2
        bpy.ops.object.modifier_apply(modifier=mod.name)
    obj.data.materials.append(mat)
    return obj


def add_cyl(name, radius, depth, loc, mat, verts=16, rot=(0.0, 0.0, 0.0)):
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=verts, radius=radius, depth=depth, location=loc, rotation=rot
    )
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(mat)
    return obj


def add_cone(name, radius1, radius2, depth, loc, mat, verts=16, rot=(0.0, 0.0, 0.0)):
    bpy.ops.mesh.primitive_cone_add(
        vertices=verts,
        radius1=radius1,
        radius2=radius2,
        depth=depth,
        location=loc,
        rotation=rot,
    )
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(mat)
    return obj


def add_sphere(name, radius, loc, mat, scale=(1.0, 1.0, 1.0), segments=20, rings=12):
    bpy.ops.mesh.primitive_uv_sphere_add(
        segments=segments, ring_count=rings, radius=radius, location=loc
    )
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    return obj


def set_smooth_objects(names):
    name_set = set(names)
    for obj in bpy.data.objects:
        if obj.type == "MESH" and obj.name in name_set:
            for poly in obj.data.polygons:
                poly.use_smooth = True


def join_keep(keep_names=()):
    """Join all mesh objects except named runtime-referenced parts into 1 multi-material mesh.
    Cuts Godot draw calls dramatically while preserving material slots and animated/highlighted nodes."""
    keep_set = set(keep_names)
    to_join = [o for o in bpy.data.objects if o.type == "MESH" and o.name not in keep_set]
    if len(to_join) <= 1:
        return
    bpy.ops.object.select_all(action="DESELECT")
    for o in to_join:
        o.select_set(True)
    bpy.context.view_layer.objects.active = to_join[0]
    bpy.ops.object.join()
    bpy.context.view_layer.objects.active.name = "CombinedMesh"


def export_selected_glb(out_dir, filename, keep_names=()):
    join_keep(keep_names)
    bpy.ops.object.select_all(action="SELECT")
    os.makedirs(out_dir, exist_ok=True)
    filepath = os.path.join(out_dir, filename)
    bpy.ops.export_scene.gltf(
        filepath=filepath,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=True,
    )
    print(f"[SummerTide] Exported {filepath}")


def build_torii(out_dir):
    clear_scene()
    vermilion = make_material("Mat_Torii_Vermilion", (0.76, 0.14, 0.10), roughness=0.48)
    stone = make_material("Mat_Torii_Base", (0.24, 0.24, 0.26), roughness=0.88)
    add_cyl("PillarBaseL", 0.24, 0.35, (-2.0, 0.0, 0.175), stone)
    add_cyl("PillarBaseR", 0.24, 0.35, (2.0, 0.0, 0.175), stone)
    add_cyl("PillarL", 0.18, 4.1, (-2.0, 0.0, 2.2), vermilion)
    add_cyl("PillarR", 0.18, 4.1, (2.0, 0.0, 2.2), vermilion)
    add_box("KasagiTop", (5.9, 0.52, 0.30), (0.0, 0.0, 4.35), vermilion, bevel=0.04)
    add_box("NukiMid", (4.8, 0.26, 0.24), (0.0, 0.0, 3.45), vermilion, bevel=0.025)
    add_box("GakuzukaTablet", (0.48, 0.32, 0.65), (0.0, 0.0, 3.90), stone, bevel=0.02)
    bpy.ops.object.select_all(action="SELECT")
    export_selected_glb(out_dir, "torii_gate.glb")


def build_stone_lantern(out_dir):
    clear_scene()
    stone = make_material("Mat_Toro_Stone", (0.46, 0.45, 0.42), roughness=0.90)
    glow = make_material(
        "Mat_Toro_Paper",
        (1.0, 0.84, 0.58),
        roughness=0.6,
        emission=(1.0, 0.72, 0.34),
        emission_strength=2.0,
    )
    add_box("Plinth", (0.68, 0.68, 0.18), (0.0, 0.0, 0.09), stone, bevel=0.03)
    add_cyl("Shaft", 0.17, 0.72, (0.0, 0.0, 0.54), stone, verts=8)
    add_box("Platform", (0.56, 0.56, 0.14), (0.0, 0.0, 0.96), stone, bevel=0.02)
    add_box("Firebox", (0.36, 0.36, 0.34), (0.0, 0.0, 1.20), glow, bevel=0.015)
    add_box("Roof", (0.82, 0.82, 0.18), (0.0, 0.0, 1.46), stone, bevel=0.04)
    add_cyl("Finial", 0.10, 0.18, (0.0, 0.0, 1.62), stone, verts=10)
    bpy.ops.object.select_all(action="SELECT")
    export_selected_glb(out_dir, "stone_lantern_toro.glb", keep_names=("Firebox",))


def build_red_mailbox(out_dir):
    clear_scene()
    red = make_material("Mat_Mailbox_Red", (0.78, 0.12, 0.10), roughness=0.38, metallic=0.35)
    dark = make_material("Mat_Mailbox_Slot", (0.06, 0.06, 0.07), roughness=0.6)
    add_cyl("Base", 0.27, 0.12, (0.0, 0.0, 0.06), dark)
    add_cyl("Body", 0.22, 1.05, (0.0, 0.0, 0.64), red, verts=28)
    add_sphere("DomeCap", 0.22, (0.0, 0.0, 1.16), red, segments=28, rings=16)
    add_box("SlotFrame", (0.24, 0.08, 0.08), (0.0, -0.20, 0.96), dark, bevel=0.01)
    set_smooth_objects(("Body", "DomeCap"))
    bpy.ops.object.select_all(action="SELECT")
    export_selected_glb(out_dir, "japanese_mailbox_red.glb")


def build_vending_machine(out_dir):
    clear_scene()
    cream = make_material("Mat_Vending_Cream", (0.90, 0.89, 0.84), roughness=0.36, metallic=0.15)
    accent = make_material("Mat_Vending_Teal", (0.14, 0.56, 0.62), roughness=0.32, metallic=0.2)
    panel = make_material(
        "Mat_Vending_Glow",
        (0.96, 0.98, 1.0),
        roughness=0.25,
        emission=(0.88, 0.95, 1.0),
        emission_strength=1.4,
    )
    dark = make_material("Mat_Vending_Tray", (0.08, 0.09, 0.10), roughness=0.55)
    add_box("Cabinet", (1.20, 0.82, 1.98), (0.0, 0.0, 0.99), cream, bevel=0.03)
    add_box("TopStripe", (1.22, 0.84, 0.22), (0.0, 0.0, 1.88), accent, bevel=0.015)
    add_box("BottomStripe", (1.21, 0.83, 0.42), (0.0, 0.0, 0.21), accent, bevel=0.015)
    add_box("DisplayWindow", (1.02, 0.06, 0.78), (0.0, -0.40, 1.32), panel, bevel=0.01)
    # 3 rows of stylized drink cans (zero real brands/logos)
    can_colors = [
        (0.86, 0.22, 0.20),
        (0.16, 0.62, 0.74),
        (0.94, 0.72, 0.16),
        (0.24, 0.66, 0.34),
        (0.22, 0.32, 0.74),
    ]
    can_mats = [make_material(f"Mat_Can_{i}", col, roughness=0.28, metallic=0.35) for i, col in enumerate(can_colors)]
    for row_i, rz in enumerate((1.56, 1.32, 1.08)):
        add_box(f"Shelf_{row_i}", (0.98, 0.05, 0.02), (0.0, -0.42, rz - 0.085), dark, bevel=0.0)
        for col_i in range(6):
            cx = -0.375 + col_i * 0.15
            add_cyl(f"Can_{row_i}_{col_i}", 0.036, 0.12, (cx, -0.435, rz - 0.015), can_mats[(row_i * 2 + col_i) % len(can_mats)], verts=10)
    # Control strip (coin slot & glowing button box)
    add_box("CoinPanel", (0.24, 0.04, 0.18), (0.34, -0.425, 0.78), dark, bevel=0.006)
    add_box("AdPanel", (0.56, 0.04, 0.20), (-0.18, -0.425, 0.76), panel, bevel=0.008)
    add_box("PickupBin", (0.96, 0.10, 0.28), (0.0, -0.39, 0.36), dark, bevel=0.01)
    bpy.ops.object.select_all(action="SELECT")
    export_selected_glb(out_dir, "vending_machine_shiokaze.glb", keep_names=("Cabinet",))


def build_crossing_gate(out_dir):
    clear_scene()
    yellow = make_material("Mat_Crossing_Yellow", (0.92, 0.72, 0.12), roughness=0.45, metallic=0.2)
    black = make_material("Mat_Crossing_Black", (0.09, 0.09, 0.10), roughness=0.55, metallic=0.3)
    steel = make_material("Mat_Crossing_Steel", (0.42, 0.44, 0.46), roughness=0.42, metallic=0.7)
    red_lamp = make_material(
        "Mat_Crossing_Lamp",
        (0.95, 0.14, 0.12),
        roughness=0.25,
        emission=(1.0, 0.16, 0.12),
        emission_strength=2.5,
    )
    add_box("BasePlinth", (0.48, 0.48, 0.22), (0.0, 0.0, 0.11), steel, bevel=0.02)
    # Striped mast segments (alternating yellow / black)
    for i in range(8):
        z = 0.22 + (i + 0.5) * 0.38
        mat = yellow if i % 2 == 0 else black
        add_cyl(f"MastSeg_{i}", 0.07, 0.38, (0.0, 0.0, z), mat, verts=12)
    # Crossbuck X blades
    add_box("CrossBladeA", (1.28, 0.04, 0.14), (0.0, -0.09, 2.86), yellow, bevel=0.008, rot=(0.0, math.radians(38), 0.0))
    add_box("CrossBladeB", (1.28, 0.04, 0.14), (0.0, -0.10, 2.86), black, bevel=0.008, rot=(0.0, math.radians(-38), 0.0))
    # Twin warning lamp hoods (dynamic bulbs live in Godot CrossingGate)
    for sx in (-0.28, 0.28):
        add_cyl(f"LampRim_{sx}", 0.14, 0.12, (sx, -0.11, 2.15), black, verts=16, rot=(math.pi / 2.0, 0.0, 0.0))
    add_box("LampBar", (0.64, 0.06, 0.08), (0.0, -0.08, 2.15), black, bevel=0.01)
    # Motor housing (animated yellow/black striped barrier arm is built on BarPivot in Godot)
    add_box("MotorBox", (0.34, 0.26, 0.42), (0.0, 0.0, 1.05), yellow, bevel=0.02)
    bpy.ops.object.select_all(action="SELECT")
    export_selected_glb(out_dir, "crossing_gate_module.glb")


def build_convex_mirror(out_dir):
    clear_scene()
    pole = make_material("Mat_Mirror_Pole", (0.52, 0.54, 0.56), roughness=0.45, metallic=0.75)
    orange = make_material("Mat_Mirror_Rim", (0.90, 0.34, 0.08), roughness=0.40, metallic=0.15)
    glass = make_material("Mat_Mirror_Glass", (0.86, 0.91, 0.94), roughness=0.06, metallic=0.96)
    add_cyl("Pole", 0.055, 2.65, (0.0, 0.0, 1.325), pole, verts=16)
    add_box("Bracket", (0.08, 0.22, 0.14), (0.0, -0.10, 2.38), pole, bevel=0.01)
    add_cyl("Housing", 0.42, 0.10, (0.0, -0.22, 2.40), orange, verts=36, rot=(math.pi / 2.0, 0.0, 0.0))
    add_sphere("ConvexFace", 0.37, (0.0, -0.23, 2.40), glass, scale=(1.0, 0.28, 1.0), segments=48, rings=24)
    add_box("TopVisor", (0.56, 0.24, 0.04), (0.0, -0.28, 2.81), orange, bevel=0.008, rot=(math.radians(10), 0.0, 0.0))
    set_smooth_objects(("Pole", "Housing", "ConvexFace"))
    bpy.ops.object.select_all(action="SELECT")
    export_selected_glb(out_dir, "convex_mirror_corner.glb", keep_names=("ConvexFace",))


def build_furin_chime(out_dir):
    clear_scene()
    wood = make_material("Mat_Furin_Wood", (0.34, 0.22, 0.14), roughness=0.78)
    glass = make_material("Mat_Furin_Glass", (0.52, 0.84, 0.96), roughness=0.12, metallic=0.05, alpha=0.55)
    string_mat = make_material("Mat_Furin_String", (0.82, 0.22, 0.18), roughness=0.85)
    paper = make_material("Mat_Furin_Paper", (0.95, 0.93, 0.86), roughness=0.90)
    # Pivot rests at base of the vertical wooden hanger stand (optional modular prop)
    add_box("TopBeam", (0.36, 0.04, 0.04), (0.0, 0.0, 0.72), wood, bevel=0.005)
    add_cyl("UpperCord", 0.004, 0.12, (0.0, 0.0, 0.64), string_mat, verts=8)
    add_sphere("GlassDome", 0.068, (0.0, 0.0, 0.54), glass, scale=(1.0, 1.0, 0.92), segments=28, rings=16)
    add_cyl("LowerCord", 0.003, 0.18, (0.0, 0.0, 0.40), string_mat, verts=8)
    add_box("TanzakuSlip", (0.065, 0.005, 0.28), (0.0, 0.0, 0.17), paper, bevel=0.0)
    set_smooth_objects(("GlassDome",))
    bpy.ops.object.select_all(action="SELECT")
    export_selected_glb(out_dir, "furin_chime.glb", keep_names=("GlassDome",))


def build_station_bench(out_dir):
    clear_scene()
    wood = make_material("Mat_Bench_Wood", (0.48, 0.34, 0.22), roughness=0.82)
    iron = make_material("Mat_Bench_Iron", (0.18, 0.20, 0.22), roughness=0.48, metallic=0.72)
    # Iron side & center frames
    for x in (-0.82, 0.0, 0.82):
        add_box(f"LegFront_{x}", (0.05, 0.05, 0.44), (x, -0.22, 0.22), iron, bevel=0.006)
        add_box(f"LegBack_{x}", (0.05, 0.05, 0.82), (x, 0.22, 0.41), iron, bevel=0.006)
        add_box(f"SeatRail_{x}", (0.05, 0.52, 0.05), (x, 0.0, 0.42), iron, bevel=0.006)
    for x in (-0.82, 0.82):
        add_box(f"Armrest_{x}", (0.06, 0.48, 0.04), (x, 0.0, 0.62), iron, bevel=0.008)
    # Wooden seat slats
    for i, y in enumerate((-0.18, -0.06, 0.06, 0.18)):
        add_box(f"SeatSlat_{i}", (1.84, 0.095, 0.036), (0.0, y, 0.455), wood, bevel=0.006)
    # Wooden backrest slats
    for i, z in enumerate((0.64, 0.78)):
        add_box(f"BackSlat_{i}", (1.84, 0.036, 0.105), (0.0, 0.185, z), wood, bevel=0.006)
    bpy.ops.object.select_all(action="SELECT")
    export_selected_glb(out_dir, "station_bench_wood.glb")


def build_jizo_statue(out_dir):
    clear_scene()
    stone = make_material("Mat_Jizo_Stone", (0.44, 0.45, 0.41), roughness=0.92)
    moss_base = make_material("Mat_Jizo_MossBase", (0.28, 0.34, 0.24), roughness=0.95)
    bib_red = make_material("Mat_Jizo_Bib", (0.72, 0.12, 0.10), roughness=0.88)
    add_box("StonePlinth", (0.52, 0.46, 0.18), (0.0, 0.0, 0.09), moss_base, bevel=0.03)
    add_cyl("RobeBody", 0.14, 0.42, (0.0, 0.0, 0.39), stone, verts=14)
    add_sphere("Head", 0.115, (0.0, 0.0, 0.68), stone, scale=(0.95, 0.95, 1.05), segments=18, rings=12)
    # Plain vermilion cloth bib draped across the front
    add_cone("RedBib", 0.15, 0.09, 0.18, (0.0, -0.05, 0.49), bib_red, verts=12, rot=(math.radians(14), 0.0, 0.0))
    add_box("BibCap", (0.20, 0.06, 0.05), (0.0, -0.06, 0.58), bib_red, bevel=0.015)
    bpy.ops.object.select_all(action="SELECT")
    export_selected_glb(out_dir, "jizo_statue_alcove.glb")


def build_coastal_tetrapod(out_dir):
    clear_scene()
    concrete = make_material("Mat_Tetrapod_Concrete", (0.58, 0.57, 0.54), roughness=0.92)
    # True 109.47-deg tetrahedral symmetry via exact quaternion rotation from +Z.
    # All 3 lower legs touch z=0.0 symmetrically; 1 leg points straight up (+Z).
    leg_len = 0.92
    r_base = 0.31
    r_tip = 0.19
    alpha = math.acos(-1.0 / 3.0)  # ~109.471 deg from +Z
    # Hub height so bottom tip rim sits flush on z=0
    hub_z = leg_len * (-math.cos(alpha)) + r_tip * math.sin(alpha)
    hub = add_sphere("CenterHub", 0.35, (0.0, 0.0, hub_z), concrete, segments=20, rings=12)
    up_axis = Vector((0.0, 0.0, 1.0))

    dirs = [up_axis]
    for i in range(3):
        phi = i * (2.0 * math.pi / 3.0)
        dirs.append(Vector((math.sin(alpha) * math.cos(phi), math.sin(alpha) * math.sin(phi), math.cos(alpha))))

    for i, d in enumerate(dirs):
        rot_q = up_axis.rotation_difference(d)
        leg_center = Vector((0.0, 0.0, hub_z)) + d * (leg_len * 0.5)
        cone = add_cone(
            f"Leg_{i}",
            r_base,
            r_tip,
            leg_len,
            tuple(leg_center),
            concrete,
            verts=16,
            rot=tuple(rot_q.to_euler()),
        )
        # Soft rounded end cap to avoid sharp flat-disk cutoffs
        cap_center = Vector((0.0, 0.0, hub_z)) + d * leg_len
        cap = add_sphere(f"LegCap_{i}", r_tip, tuple(cap_center), concrete, scale=(1.0, 1.0, 0.32), segments=16, rings=8)
        cap.rotation_euler = rot_q.to_euler()

    for obj in bpy.data.objects:
        if obj.type == "MESH":
            for poly in obj.data.polygons:
                poly.use_smooth = True

    bpy.ops.object.select_all(action="SELECT")
    export_selected_glb(out_dir, "coastal_tetrapod.glb")


def build_utility_pole(out_dir):
    clear_scene()
    concrete = make_material("Mat_Pole_Concrete", (0.54, 0.53, 0.50), roughness=0.88)
    steel = make_material("Mat_Pole_Steel", (0.28, 0.30, 0.32), roughness=0.50, metallic=0.65)
    ceramic = make_material("Mat_Pole_Ceramic", (0.86, 0.87, 0.84), roughness=0.22)
    speaker = make_material("Mat_Pole_Speaker", (0.76, 0.77, 0.74), roughness=0.44, metallic=0.25)
    add_cone("MainPole", 0.16, 0.095, 7.2, (0.0, 0.0, 3.6), concrete, verts=14)
    # Upper & lower steel crossarms
    for z, w in ((6.65, 1.95), (5.85, 1.65)):
        add_box(f"CrossArm_{z}", (w, 0.08, 0.08), (0.0, -0.06, z), steel, bevel=0.008)
        for ix in (-w * 0.42, 0.0, w * 0.42):
            add_cyl(f"Insulator_{z}_{ix}", 0.045, 0.14, (ix, -0.06, z + 0.11), ceramic, verts=10)
    # Cylindrical transformer drum
    add_cyl("Transformer", 0.22, 0.68, (0.28, 0.08, 4.95), steel, verts=16)
    # Municipal speaker horns (Bosai Musen)
    for sx, rot_z in ((-0.26, math.radians(-28)), (0.26, math.radians(28))):
        add_cone(
            f"SpeakerHorn_{sx}",
            0.05,
            0.18,
            0.34,
            (sx, -0.18, 4.25),
            speaker,
            verts=14,
            rot=(math.pi / 2.0, 0.0, rot_z),
        )
    bpy.ops.object.select_all(action="SELECT")
    export_selected_glb(out_dir, "utility_pole_rural.glb")


def build_shrine_wall(out_dir):
    clear_scene()
    stone = make_material("Mat_Wall_Stone", (0.38, 0.39, 0.35), roughness=0.94)
    stucco = make_material("Mat_Wall_Stucco", (0.82, 0.79, 0.72), roughness=0.88)
    tile = make_material("Mat_Wall_Kawara", (0.19, 0.21, 0.24), roughness=0.58, metallic=0.1)
    add_box("StoneBase", (2.0, 0.44, 0.56), (0.0, 0.0, 0.28), stone, bevel=0.025)
    add_box("StuccoBody", (2.0, 0.34, 0.92), (0.0, 0.0, 1.02), stucco, bevel=0.015)
    add_box("TileCapL", (2.08, 0.32, 0.10), (0.0, -0.12, 1.54), tile, bevel=0.015, rot=(math.radians(20), 0.0, 0.0))
    add_box("TileCapR", (2.08, 0.32, 0.10), (0.0, 0.12, 1.54), tile, bevel=0.015, rot=(math.radians(-20), 0.0, 0.0))
    add_cyl("RidgeTile", 0.075, 2.08, (0.0, 0.0, 1.62), tile, verts=12, rot=(0.0, math.pi / 2.0, 0.0))
    bpy.ops.object.select_all(action="SELECT")
    export_selected_glb(out_dir, "shrine_wall_module.glb")


def build_chochin_lantern(out_dir):
    clear_scene()
    wood = make_material("Mat_Chochin_Wood", (0.14, 0.09, 0.06), roughness=0.72)
    rib = make_material("Mat_Chochin_Rib", (0.24, 0.15, 0.09), roughness=0.80)
    paper = make_material(
        "Mat_Chochin_Paper",
        (0.98, 0.86, 0.64),
        roughness=0.68,
        emission=(1.0, 0.68, 0.28),
        emission_strength=1.1,
    )
    add_cyl("RimBottom", 0.062, 0.022, (0.0, 0.0, 0.011), wood, verts=24)
    add_sphere("PaperBody", 0.072, (0.0, 0.0, 0.105), paper, scale=(1.0, 1.0, 1.28), segments=32, rings=16)
    for rz in (0.055, 0.088, 0.122, 0.155):
        r_rib = 0.0735 if 0.08 < rz < 0.13 else 0.066
        add_cyl(f"Rib_{rz}", r_rib, 0.008, (0.0, 0.0, rz), rib, verts=28)
    add_cyl("RimTop", 0.062, 0.022, (0.0, 0.0, 0.198), wood, verts=24)
    add_cyl("BailHandle", 0.006, 0.09, (0.0, 0.0, 0.245), wood, verts=10)
    set_smooth_objects(("PaperBody", "RimBottom", "RimTop"))
    bpy.ops.object.select_all(action="SELECT")
    export_selected_glb(out_dir, "chochin_lantern.glb", keep_names=("PaperBody",))


def build_anomaly_silhouette(out_dir):
    clear_scene()
    body = make_material("Mat_Anomaly_Void", (0.03, 0.04, 0.06), roughness=0.88, metallic=0.1)
    rim = make_material(
        "Mat_Anomaly_Core",
        (0.10, 0.34, 0.36),
        roughness=0.65,
        emission=(0.14, 0.68, 0.68),
        emission_strength=0.45,
    )
    # Tall, slender, slightly hunched faceless figure (~2.35m) matching mood_08/env_05
    add_cyl("LegL", 0.075, 1.05, (-0.11, 0.0, 0.525), body, verts=12)
    add_cyl("LegR", 0.075, 1.05, (0.11, 0.0, 0.525), body, verts=12)
    add_cone("Torso", 0.15, 0.25, 0.92, (0.0, -0.02, 1.44), body, verts=14, rot=(math.radians(6), 0.0, 0.0))
    add_sphere("Shoulders", 0.23, (0.0, -0.04, 1.84), body, scale=(1.18, 0.68, 0.58), segments=16, rings=10)
    # Elongated hanging arms
    add_cyl("ArmL", 0.045, 1.05, (-0.28, -0.04, 1.32), body, verts=10, rot=(math.radians(8), math.radians(-4), 0.0))
    add_cyl("ArmR", 0.045, 1.05, (0.28, -0.04, 1.32), body, verts=10, rot=(math.radians(8), math.radians(4), 0.0))
    # Neck + smooth elongated faceless head
    add_cyl("Neck", 0.055, 0.18, (0.0, -0.08, 1.98), body, verts=12, rot=(math.radians(14), 0.0, 0.0))
    add_sphere("Head", 0.145, (0.0, -0.11, 2.20), body, scale=(0.82, 0.92, 1.25), segments=18, rings=12)
    # Subtle inner cold cyan collar wisp for non-color-only silhouette cue in darkness
    add_cyl("RimWisp", 0.11, 0.06, (0.0, -0.09, 2.02), rim, verts=16)
    set_smooth_objects(("Torso", "Shoulders", "Neck", "Head", "LegL", "LegR", "ArmL", "ArmR"))
    bpy.ops.object.select_all(action="SELECT")
    export_selected_glb(out_dir, "anomaly_silhouette.glb")


def build_kawara_house(out_dir):
    clear_scene()
    stone = make_material("Mat_House_Stone", (0.36, 0.36, 0.34), roughness=0.92)
    wood = make_material("Mat_House_Wood", (0.24, 0.16, 0.11), roughness=0.84)
    stucco = make_material("Mat_House_Stucco", (0.84, 0.80, 0.72), roughness=0.88)
    tile = make_material("Mat_House_Kawara", (0.17, 0.20, 0.24), roughness=0.58, metallic=0.12)
    shoji = make_material(
        "Mat_House_ShojiGlow",
        (1.0, 0.86, 0.62),
        roughness=0.72,
        emission=(1.0, 0.68, 0.32),
        emission_strength=0.95,
    )
    # 5.6m wide x 4.4m deep x 5.2m tall traditional 2-story coastal machiya facade
    add_box("Plinth", (5.6, 4.4, 0.45), (0.0, 0.0, 0.225), stone, bevel=0.02)
    add_box("GroundFloor", (5.4, 4.2, 2.35), (0.0, 0.0, 1.62), wood, bevel=0.02)
    # Lower awning over sliding door/window
    add_box("Awning", (5.8, 1.25, 0.12), (0.0, -2.35, 2.65), tile, bevel=0.015, rot=(math.radians(16), 0.0, 0.0))
    # Glowing shoji window & door lattice hint facing -Y (front)
    add_box("DoorGlow", (1.65, 0.08, 1.75), (-1.1, -2.08, 1.32), shoji, bevel=0.01)
    add_box("WindowGlow", (1.75, 0.08, 1.05), (1.35, -2.08, 1.65), shoji, bevel=0.01)
    # Second floor stucco wall + warm upper window
    add_box("UpperFloor", (5.4, 4.2, 2.05), (0.0, 0.0, 3.82), stucco, bevel=0.02)
    add_box("UpperWindow", (1.9, 0.08, 0.95), (0.0, -2.08, 3.85), shoji, bevel=0.01)
    for mx in (-0.48, 0.0, 0.48):
        add_box(f"Mullion_{mx}", (0.05, 0.11, 0.95), (mx, -2.10, 3.85), wood, bevel=0.0)
    # Gabled kawara roof + ridge cap
    add_box("RoofL", (6.1, 3.1, 0.18), (0.0, -1.25, 5.25), tile, bevel=0.02, rot=(math.radians(24), 0.0, 0.0))
    add_box("RoofR", (6.1, 3.1, 0.18), (0.0, 1.25, 5.25), tile, bevel=0.02, rot=(math.radians(-24), 0.0, 0.0))
    add_cyl("Ridge", 0.12, 6.2, (0.0, 0.0, 5.88), tile, verts=12, rot=(0.0, math.pi / 2.0, 0.0))
    export_selected_glb(out_dir, "kawara_house_module.glb")


def build_cedar_tree(out_dir):
    clear_scene()
    bark = make_material("Mat_Cedar_Bark", (0.18, 0.12, 0.09), roughness=0.94)
    leaf_dark = make_material("Mat_Cedar_LeafDark", (0.06, 0.15, 0.09), roughness=0.88)
    leaf_mid = make_material("Mat_Cedar_LeafMid", (0.09, 0.21, 0.12), roughness=0.86)
    # Tall Japanese cedar (sugi, ~11.5m) with layered tiered boughs
    add_cone("Trunk", 0.52, 0.22, 8.8, (0.0, 0.0, 4.4), bark, verts=12)
    tiers = [
        (4.8, 2.75, 2.4, leaf_dark),
        (6.4, 2.35, 2.3, leaf_mid),
        (8.0, 1.90, 2.2, leaf_dark),
        (9.5, 1.42, 2.1, leaf_mid),
        (10.8, 0.90, 1.9, leaf_dark),
    ]
    for idx, (tz, rad, h, mat) in enumerate(tiers):
        add_cone(f"Tier_{idx}", rad, 0.18, h, (0.0, 0.0, tz), mat, verts=10)
    export_selected_glb(out_dir, "cedar_tree_stylized.glb")


def build_mamachari_bike(out_dir):
    clear_scene()
    frame_mat = make_material("Mat_Bike_Frame", (0.24, 0.42, 0.48), roughness=0.38, metallic=0.35)
    tire_mat = make_material("Mat_Bike_Tire", (0.08, 0.08, 0.09), roughness=0.88)
    metal_mat = make_material("Mat_Bike_Metal", (0.68, 0.70, 0.72), roughness=0.32, metallic=0.82)
    basket_mat = make_material("Mat_Bike_Basket", (0.32, 0.34, 0.36), roughness=0.52, metallic=0.65)
    seat_mat = make_material("Mat_Bike_Seat", (0.22, 0.14, 0.10), roughness=0.78)

    # Side-view along X, wheels resting flush on z=0 (wheel radius 0.33m)
    wheel_r = 0.33
    for wx in (-0.54, 0.54):
        add_cyl(f"Tire_{wx}", wheel_r, 0.045, (wx, 0.0, wheel_r), tire_mat, verts=20, rot=(math.pi / 2.0, 0.0, 0.0))
        add_cyl(f"Hub_{wx}", 0.04, 0.075, (wx, 0.0, wheel_r), metal_mat, verts=10, rot=(math.pi / 2.0, 0.0, 0.0))
        add_cyl(f"Rim_{wx}", 0.25, 0.02, (wx, 0.0, wheel_r), metal_mat, verts=18, rot=(math.pi / 2.0, 0.0, 0.0))
    # Frame tubes (low step-through mamachari silhouette)
    add_cyl("SeatTube", 0.022, 0.62, (-0.12, 0.0, 0.60), frame_mat, verts=10, rot=(0.0, math.radians(-16), 0.0))
    add_cyl("DownTube", 0.022, 0.64, (0.14, 0.0, 0.52), frame_mat, verts=10, rot=(0.0, math.radians(52), 0.0))
    add_cyl("Fork", 0.020, 0.68, (0.44, 0.0, 0.64), frame_mat, verts=10, rot=(0.0, math.radians(-16), 0.0))
    add_cyl("StayRear", 0.016, 0.54, (-0.33, 0.0, 0.36), frame_mat, verts=8, rot=(0.0, math.radians(80), 0.0))
    # Saddle, handlebars, front basket, rear rack
    add_box("Saddle", (0.24, 0.16, 0.06), (-0.21, 0.0, 0.90), seat_mat, bevel=0.018)
    add_cyl("Handlebar", 0.018, 0.54, (0.36, 0.0, 1.02), metal_mat, verts=10, rot=(math.pi / 2.0, 0.0, 0.0))
    add_box("Basket", (0.24, 0.34, 0.24), (0.50, 0.0, 0.88), basket_mat, bevel=0.015)
    add_box("RearRack", (0.38, 0.16, 0.03), (-0.48, 0.0, 0.70), metal_mat, bevel=0.008)
    export_selected_glb(out_dir, "mamachari_bike.glb")


def build_noren_curtain(out_dir):
    clear_scene()
    indigo = make_material("Mat_Noren_Indigo", (0.14, 0.20, 0.38), roughness=0.92)
    hem = make_material("Mat_Noren_Hem", (0.86, 0.82, 0.74), roughness=0.90)
    bamboo = make_material("Mat_Noren_Bamboo", (0.44, 0.32, 0.18), roughness=0.72)
    # 3-panel split doorway curtain (~1.6m wide, pivot at bottom edge offset so mounted at y=1.35)
    add_cyl("Rod", 0.022, 1.78, (0.0, 0.0, 0.86), bamboo, verts=12, rot=(0.0, math.pi / 2.0, 0.0))
    for i, px in enumerate((-0.52, 0.0, 0.52)):
        add_box(f"Panel_{i}", (0.46, 0.025, 0.82), (px, 0.0, 0.44), indigo, bevel=0.004)
        add_box(f"Band_{i}", (0.32, 0.032, 0.09), (px, 0.0, 0.16), hem, bevel=0.002)
    export_selected_glb(out_dir, "noren_curtain.glb")


def build_higanbana_cluster(out_dir):
    clear_scene()
    stem = make_material("Mat_Higanbana_Stem", (0.16, 0.32, 0.14), roughness=0.82)
    petal = make_material(
        "Mat_Higanbana_Red",
        (0.84, 0.10, 0.12),
        roughness=0.58,
        emission=(0.35, 0.03, 0.03),
        emission_strength=0.25,
    )
    # 5 crimson spider-lily stems fanning slightly for stair edges (env_03)
    specs = [
        (0.0, 0.0, 0.52, 0.0),
        (-0.18, 0.08, 0.44, 0.18),
        (0.17, -0.06, 0.47, -0.15),
        (-0.08, -0.16, 0.38, 0.12),
        (0.12, 0.16, 0.41, -0.20),
    ]
    for i, (x, y, h, tilt) in enumerate(specs):
        add_cyl(f"Stem_{i}", 0.010, h, (x, y, h * 0.5), stem, verts=6, rot=(tilt * 0.6, tilt, 0.0))
        top_z = h
        for p_i in range(5):
            ang = p_i * (2.0 * math.pi / 5.0) + i * 0.5
            px = x + math.cos(ang) * 0.065
            py = y + math.sin(ang) * 0.065
            add_box(f"Petal_{i}_{p_i}", (0.11, 0.018, 0.025), (px, py, top_z + 0.02), petal, bevel=0.0, rot=(0.0, math.radians(-22), ang))
    export_selected_glb(out_dir, "higanbana_cluster.glb")


BUILDERS = {
    "torii_gate": build_torii,
    "stone_lantern_toro": build_stone_lantern,
    "japanese_mailbox_red": build_red_mailbox,
    "vending_machine_shiokaze": build_vending_machine,
    "crossing_gate_module": build_crossing_gate,
    "convex_mirror_corner": build_convex_mirror,
    "furin_chime": build_furin_chime,
    "station_bench_wood": build_station_bench,
    "jizo_statue_alcove": build_jizo_statue,
    "coastal_tetrapod": build_coastal_tetrapod,
    "utility_pole_rural": build_utility_pole,
    "shrine_wall_module": build_shrine_wall,
    "chochin_lantern": build_chochin_lantern,
    "anomaly_silhouette": build_anomaly_silhouette,
    "kawara_house_module": build_kawara_house,
    "cedar_tree_stylized": build_cedar_tree,
    "mamachari_bike": build_mamachari_bike,
    "noren_curtain": build_noren_curtain,
    "higanbana_cluster": build_higanbana_cluster,
}


def main():
    argv = sys.argv
    out_dir = "assets/models/modular_kit"
    only_names = None
    if "--" in argv:
        args = argv[argv.index("--") + 1 :]
        if args and not args[0].startswith("--"):
            out_dir = args[0]
            args = args[1:]
        i = 0
        while i < len(args):
            if args[i] == "--only" and i + 1 < len(args):
                only_names = {n.strip() for n in args[i + 1].split(",") if n.strip()}
                i += 2
            else:
                i += 1

    targets = [k for k in BUILDERS if only_names is None or k in only_names]
    print(f"[SummerTide] Building {len(targets)} modular kit GLBs -> {out_dir}")
    for name in targets:
        BUILDERS[name](out_dir)
    print("[SummerTide] Modular kit generation complete.")


if __name__ == "__main__":
    main()
