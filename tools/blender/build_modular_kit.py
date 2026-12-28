"""
Proyecto Marea de Verano (SummerTide) — Phase 3 Modular Kit Generator
Target: Blender 5.2 LTS (works with Blender 4.2+ as well)
Output: Normalized GLBs (1u = 1m, pivot at base/feet, -Z forward, Y-up, applied scale).

Usage (headless from project root):
    blender --background --python tools/blender/build_modular_kit.py -- assets/models/modular_kit

Safety: Generates clean original stylized-PBR geometry with zero real trademarks.
Run inside a committed Git milestone before replacing graybox nodes.
"""

import os
import sys
import math
import bpy


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_material(name, color, roughness=0.72, metallic=0.0, emission=None, emission_strength=0.0):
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
    return mat


def add_box(name, size, loc, mat, bevel=0.025):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel > 0.0:
        mod = obj.modifiers.new(name="Bevel", type='BEVEL')
        mod.width = bevel
        mod.segments = 2
        bpy.ops.object.modifier_apply(modifier=mod.name)
    obj.data.materials.append(mat)
    return obj


def add_cyl(name, radius, depth, loc, mat, verts=16):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=depth, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(mat)
    return obj


def export_selected_glb(out_dir, filename):
    os.makedirs(out_dir, exist_ok=True)
    filepath = os.path.join(out_dir, filename)
    bpy.ops.export_scene.gltf(
        filepath=filepath,
        export_format='GLB',
        use_selection=True,
        export_yup=True,
        export_apply=True,
    )
    print(f"[SummerTide] Exported {filepath}")


def build_torii(out_dir):
    clear_scene()
    vermilion = make_material("Mat_Torii_Vermilion", (0.76, 0.14, 0.10), roughness=0.48)
    stone = make_material("Mat_Torii_Base", (0.24, 0.24, 0.26), roughness=0.88)
    parts = [
        add_cyl("PillarBaseL", 0.24, 0.35, (-2.0, 0.0, 0.175), stone),
        add_cyl("PillarBaseR", 0.24, 0.35, (2.0, 0.0, 0.175), stone),
        add_cyl("PillarL", 0.18, 4.1, (-2.0, 0.0, 2.2), vermilion),
        add_cyl("PillarR", 0.18, 4.1, (2.0, 0.0, 2.2), vermilion),
        add_box("KasagiTop", (5.9, 0.52, 0.30), (0.0, 0.0, 4.35), vermilion, bevel=0.04),
        add_box("NukiMid", (4.8, 0.26, 0.24), (0.0, 0.0, 3.45), vermilion, bevel=0.025),
        add_box("GakuzukaTablet", (0.48, 0.32, 0.65), (0.0, 0.0, 3.90), stone, bevel=0.02),
    ]
    bpy.ops.object.select_all(action='SELECT')
    export_selected_glb(out_dir, "torii_gate.glb")


def build_stone_lantern(out_dir):
    clear_scene()
    stone = make_material("Mat_Toro_Stone", (0.46, 0.45, 0.42), roughness=0.90)
    glow = make_material("Mat_Toro_Paper", (1.0, 0.84, 0.58), roughness=0.6, emission=(1.0, 0.72, 0.34), emission_strength=2.0)
    add_box("Plinth", (0.68, 0.68, 0.18), (0.0, 0.0, 0.09), stone, bevel=0.03)
    add_cyl("Shaft", 0.17, 0.72, (0.0, 0.0, 0.54), stone, verts=8)
    add_box("Platform", (0.56, 0.56, 0.14), (0.0, 0.0, 0.96), stone, bevel=0.02)
    add_box("Firebox", (0.36, 0.36, 0.34), (0.0, 0.0, 1.20), glow, bevel=0.015)
    add_box("Roof", (0.82, 0.82, 0.18), (0.0, 0.0, 1.46), stone, bevel=0.04)
    add_cyl("Finial", 0.10, 0.18, (0.0, 0.0, 1.62), stone, verts=10)
    bpy.ops.object.select_all(action='SELECT')
    export_selected_glb(out_dir, "stone_lantern_toro.glb")


def build_red_mailbox(out_dir):
    clear_scene()
    red = make_material("Mat_Mailbox_Red", (0.78, 0.12, 0.10), roughness=0.38, metallic=0.35)
    dark = make_material("Mat_Mailbox_Slot", (0.06, 0.06, 0.07), roughness=0.6)
    add_cyl("Base", 0.27, 0.12, (0.0, 0.0, 0.06), dark)
    add_cyl("Body", 0.22, 1.05, (0.0, 0.0, 0.64), red, verts=20)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.22, location=(0.0, 0.0, 1.16))
    bpy.context.active_object.data.materials.append(red)
    add_box("SlotFrame", (0.24, 0.08, 0.08), (0.0, -0.20, 0.96), dark, bevel=0.01)
    bpy.ops.object.select_all(action='SELECT')
    export_selected_glb(out_dir, "japanese_mailbox_red.glb")


def build_vending_machine(out_dir):
    clear_scene()
    cream = make_material("Mat_Vending_Cream", (0.90, 0.89, 0.84), roughness=0.36, metallic=0.15)
    accent = make_material("Mat_Vending_Teal", (0.14, 0.56, 0.62), roughness=0.32, metallic=0.2)
    panel = make_material("Mat_Vending_Glow", (0.96, 0.98, 1.0), roughness=0.25, emission=(0.88, 0.95, 1.0), emission_strength=1.4)
    dark = make_material("Mat_Vending_Tray", (0.08, 0.09, 0.10), roughness=0.55)
    add_box("Cabinet", (1.20, 0.82, 1.98), (0.0, 0.0, 0.99), cream, bevel=0.03)
    add_box("TopStripe", (1.22, 0.84, 0.22), (0.0, 0.0, 1.88), accent, bevel=0.015)
    add_box("DisplayWindow", (1.02, 0.06, 0.72), (0.0, -0.40, 1.32), panel, bevel=0.01)
    add_box("PickupBin", (0.96, 0.10, 0.28), (0.0, -0.39, 0.36), dark, bevel=0.01)
    bpy.ops.object.select_all(action='SELECT')
    export_selected_glb(out_dir, "vending_machine_shiokaze.glb")


def main():
    argv = sys.argv
    out_dir = "assets/models/modular_kit"
    if "--" in argv:
        idx = argv.index("--")
        if idx + 1 < len(argv):
            out_dir = argv[idx + 1]
    build_torii(out_dir)
    build_stone_lantern(out_dir)
    build_red_mailbox(out_dir)
    build_vending_machine(out_dir)


if __name__ == "__main__":
    main()
