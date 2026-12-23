"""Build Pulsefire glTF assets in Blender from the tactical reference sheets.

Run: blender --background --python tools/build_pulsefire_assets.py
"""
import bpy
import math
import os
from mathutils import Vector

OUT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "client", "public", "models"))
os.makedirs(OUT, exist_ok=True)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0


def mat(name, color, metallic=0.0, rough=0.55, emit=None, emit_strength=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = rough
    if emit:
        bsdf.inputs["Emission Color"].default_value = (*emit, 1)
        bsdf.inputs["Emission Strength"].default_value = emit_strength
    return m


def box(name, loc, scale, material, bevel=0.012):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    if bevel > 0:
        mod = obj.modifiers.new("Bevel", "BEVEL")
        mod.width = bevel
        mod.segments = 2
        mod.limit_method = "ANGLE"
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier=mod.name)
    obj.data.materials.append(material)
    return obj


def cyl(name, loc, radius, depth, material, rot=(math.pi / 2, 0, 0), verts=16):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(material)
    return obj


def export(path, selection=None):
    if selection:
        bpy.ops.object.select_all(action="DESELECT")
        for obj in selection:
            obj.select_set(True)
        bpy.context.view_layer.objects.active = selection[0]
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        use_selection=bool(selection),
        export_apply=True,
        export_animations=True,
        export_skins=True,
        export_yup=True,
    )
    print("wrote", path)


METAL = None
POLY = None
RED = None


def ensure_weapon_mats():
    global METAL, POLY, RED
    METAL = mat("metal", (0.55, 0.57, 0.6), 0.92, 0.28)
    POLY = mat("polymer", (0.07, 0.07, 0.08), 0.05, 0.72)
    RED = mat("optic", (0.85, 0.08, 0.1), 0.2, 0.35, (1, 0.05, 0.08), 4.0)


def build_apex9():
    reset()
    ensure_weapon_mats()
    parts = []
    # Barrel points along Blender +Y so glTF export aims it down -Z.
    parts.append(box("slide", (0, 0.02, 0.028), (0.028, 0.18, 0.032), METAL, 0.004))
    for i, y in enumerate((-0.02, -0.008, 0.004)):
        parts.append(box(f"serr_{i}", (0.015, y, 0.03), (0.002, 0.008, 0.02), POLY, 0.001))
    parts.append(box("frame", (0, 0.0, 0.008), (0.026, 0.15, 0.02), POLY, 0.003))
    parts.append(cyl("barrel", (0, 0.12, 0.02), 0.006, 0.05, METAL, (math.pi / 2, 0, 0)))
    parts.append(cyl("muzzle", (0, 0.15, 0.02), 0.008, 0.012, POLY, (math.pi / 2, 0, 0)))
    parts.append(box("sight", (0, -0.02, 0.052), (0.018, 0.028, 0.016), RED, 0.002))
    parts.append(box("sight_glass", (0, -0.02, 0.06), (0.012, 0.01, 0.004), RED, 0.0))
    parts.append(box("grip", (0, -0.045, -0.02), (0.026, 0.04, 0.07), POLY, 0.004))
    parts.append(box("mag", (0, -0.03, -0.055), (0.02, 0.028, 0.05), POLY, 0.002))
    parts.append(box("light", (0, 0.07, -0.004), (0.014, 0.04, 0.016), POLY, 0.002))
    parts.append(box("light_lens", (0, 0.092, -0.004), (0.008, 0.006, 0.008), RED, 0.0))
    parts.append(cyl("trigger", (0, 0.01, -0.004), 0.004, 0.012, METAL, (0, math.pi / 2, 0), 8))
    export(os.path.join(OUT, "apex9.glb"), parts)


def build_long_gun(filename, accent, length=0.62, optic=True, twin=False):
    reset()
    ensure_weapon_mats()
    accent_mat = mat("accent", accent, 0.4, 0.35, accent, 1.2)
    parts = []
    parts.append(box("receiver", (0, 0.05, 0.02), (0.045, length * 0.55, 0.055), POLY, 0.004))
    parts.append(box("handguard", (0, 0.22, 0.028), (0.04, length * 0.4, 0.04), METAL, 0.003))
    parts.append(cyl("barrel", (0, 0.28, 0.03), 0.008, length * 0.45, METAL))
    if twin:
        parts.append(cyl("barrel_r", (0.012, 0.26, 0.02), 0.007, length * 0.4, METAL))
        parts.append(cyl("barrel_l", (-0.012, 0.26, 0.02), 0.007, length * 0.4, METAL))
    parts.append(box("stock", (0, -0.16, 0.03), (0.035, 0.16, 0.07), POLY, 0.004))
    parts.append(box("grip", (0, -0.02, -0.03), (0.024, 0.03, 0.08), POLY, 0.003))
    parts.append(box("mag", (0, 0.04, -0.05), (0.028, 0.04, 0.1), POLY, 0.002))
    parts.append(box("rail", (0, 0.08, 0.055), (0.02, length * 0.35, 0.01), METAL, 0.001))
    if optic:
        parts.append(box("optic", (0, 0.02, 0.075), (0.03, 0.07, 0.03), POLY, 0.002))
        parts.append(box("optic_glass", (0, 0.02, 0.09), (0.02, 0.01, 0.008), accent_mat, 0.0))
    parts.append(box("stripe", (0.024, 0.1, 0.03), (0.003, length * 0.3, 0.008), accent_mat, 0.0))
    export(os.path.join(OUT, filename), parts)


def build_grenades():
    specs = {
        "frag.glb": ((0.16, 0.05, 0.05), False),
        "flash.glb": ((0.75, 0.45, 0.08), True),
        "smoke.glb": ((0.45, 0.2, 0.75), True),
    }
    for filename, (color, canister) in specs.items():
        reset()
        body_m = mat("body", (0.25, 0.25, 0.27), 0.6, 0.4)
        band_m = mat("band", color, 0.2, 0.45, color, 0.4)
        parts = []
        if canister:
            parts.append(cyl("can", (0, 0, 0.06), 0.04, 0.12, body_m, (0, 0, 0)))
            parts.append(cyl("band", (0, 0, 0.06), 0.042, 0.03, band_m, (0, 0, 0)))
        else:
            bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=0.055, location=(0, 0, 0.055))
            obj = bpy.context.active_object
            obj.name = "frag_body"
            obj.data.materials.append(body_m)
            parts.append(obj)
            parts.append(cyl("stripe", (0, 0, 0.055), 0.058, 0.012, band_m, (0, 0, 0)))
        parts.append(box("spoon", (0, 0.01, 0.12), (0.012, 0.02, 0.03), METAL if False else mat("spoon", (0.7, 0.7, 0.72), 0.8, 0.3), 0.001))
        export(os.path.join(OUT, filename), parts)


def build_charge():
    reset()
    body = mat("case", (0.12, 0.11, 0.1), 0.45, 0.4)
    lamp = mat("lamp", (0.9, 0.25, 0.05), 0.2, 0.3, (1, 0.2, 0.02), 3)
    parts = [
        box("case", (0, 0, 0.12), (0.42, 0.32, 0.22), body, 0.01),
        box("lamp", (0, 0.16, 0.16), (0.16, 0.02, 0.05), lamp, 0.001),
        box("handle", (0, 0, 0.26), (0.16, 0.04, 0.03), mat("steel", (0.6, 0.6, 0.62), 0.85, 0.3), 0.002),
    ]
    export(os.path.join(OUT, "charge.glb"), parts)


def build_map_modules():
    reset()
    concrete = mat("concrete", (0.45, 0.48, 0.52), 0.02, 0.82)
    dark = mat("frame", (0.12, 0.14, 0.16), 0.3, 0.45)
    glass = mat("glass", (0.05, 0.08, 0.12), 0.6, 0.15, (0.3, 0.55, 0.8), 0.6)
    accent = mat("hazard", (0.85, 0.35, 0.08), 0.1, 0.5, (0.9, 0.3, 0.05), 0.3)
    # Window wall module, 4m x 3m x 0.45m, pivot at center.
    parts = []
    parts.append(box("panel", (0, 0, 0), (4, 0.4, 3), concrete, 0.02))
    for i, x in enumerate((-1.2, 0, 1.2)):
        parts.append(box(f"win_{i}", (x, 0.22, 0.35), (0.7, 0.05, 0.9), glass, 0.0))
        parts.append(box(f"frame_{i}", (x, 0.18, 0.35), (0.82, 0.04, 1.05), dark, 0.004))
    parts.append(box("door", (0, 0.22, -0.7), (1.1, 0.06, 1.8), dark, 0.006))
    parts.append(box("cap", (0, 0, 1.55), (4.1, 0.46, 0.12), accent, 0.004))
    export(os.path.join(OUT, "facade.glb"), parts)

    reset()
    concrete = mat("concrete", (0.42, 0.44, 0.46), 0.05, 0.8)
    parts = [box("barrier", (0, 0, 0.45), (2.2, 0.55, 0.9), concrete, 0.03)]
    parts.append(box("stripe", (0, 0.28, 0.55), (1.6, 0.02, 0.12), mat("stripe", (0.9, 0.7, 0.1), 0.1, 0.4), 0.0))
    export(os.path.join(OUT, "barrier.glb"), parts)

    reset()
    steel = mat("container", (0.25, 0.28, 0.32), 0.55, 0.45)
    parts = [box("box", (0, 0, 1.3), (2.4, 6.0, 2.5), steel, 0.02)]
    for i, y in enumerate((-2, -0.6, 0.8, 2.2)):
        parts.append(box(f"rib_{i}", (1.22, y, 1.3), (0.04, 0.08, 2.3), mat("rib", (0.15, 0.16, 0.18), 0.7, 0.4), 0.0))
    export(os.path.join(OUT, "container.glb"), parts)

    reset()
    parts = [box("crate", (0, 0, 0.55), (1.2, 1.2, 1.1), mat("wood", (0.28, 0.22, 0.16), 0.05, 0.7), 0.015)]
    parts.append(box("lip", (0, 0, 1.12), (1.28, 1.28, 0.08), mat("edge", (0.1, 0.1, 0.11), 0.6, 0.4), 0.004))
    export(os.path.join(OUT, "crate.glb"), parts)

    reset()
    parts = []
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=3.2, location=(0, 0, 6))
    dome = bpy.context.active_object
    dome.name = "radome"
    dome.scale = (1, 1, 0.55)
    bpy.ops.object.transform_apply(scale=True)
    dome.data.materials.append(mat("radome", (0.75, 0.78, 0.8), 0.15, 0.4))
    parts.append(dome)
    parts.append(cyl("stem", (0, 0, 2.2), 1.4, 4.4, mat("stem", (0.35, 0.38, 0.42), 0.2, 0.6), (0, 0, 0)))
    export(os.path.join(OUT, "radome.glb"), parts)


def bone(arm, name, head, tail, parent=None):
    b = arm.edit_bones.new(name)
    b.head = Vector(head)
    b.tail = Vector(tail)
    if parent:
        b.parent = parent
    return b


def skinned(obj, arm_obj, bone_name):
    vg = obj.vertex_groups.new(name=bone_name)
    vg.add(list(range(len(obj.data.vertices))), 1.0, "REPLACE")
    mod = obj.modifiers.new("Armature", "ARMATURE")
    mod.object = arm_obj
    obj.parent = arm_obj


def build_operator():
    reset()
    cloth = mat("cloth", (0.09, 0.09, 0.11), 0.05, 0.7)
    skin_m = mat("skin", (0.45, 0.3, 0.22), 0.0, 0.6)
    glove = mat("glove", (0.1, 0.1, 0.11), 0.1, 0.65)
    boot = mat("boot", (0.05, 0.05, 0.06), 0.15, 0.55)
    accent = mat("accent", (0.55, 0.2, 0.85), 0.2, 0.4, (0.45, 0.15, 0.9), 0.8)
    hair = mat("hair", (0.05, 0.04, 0.04), 0.05, 0.8)

    bpy.ops.object.armature_add(enter_editmode=True, location=(0, 0, 0))
    arm_obj = bpy.context.active_object
    arm_obj.name = "OperatorArmature"
    arm = arm_obj.data
    arm.edit_bones.remove(arm.edit_bones[0])
    hips = bone(arm, "hips", (0, 0, 0.98), (0, 0, 1.12))
    spine = bone(arm, "spine", (0, 0, 1.12), (0, 0, 1.38), hips)
    chest = bone(arm, "chest", (0, 0, 1.38), (0, 0, 1.55), spine)
    neck = bone(arm, "neck", (0, 0, 1.55), (0, 0, 1.64), chest)
    head = bone(arm, "head", (0, 0, 1.64), (0, 0, 1.82), neck)
    cl = bone(arm, "clavicle.L", (0.04, 0, 1.48), (0.18, 0, 1.48), chest)
    ul = bone(arm, "upper_arm.L", (0.18, 0, 1.46), (0.18, 0, 1.18), cl)
    fl = bone(arm, "forearm.L", (0.18, 0, 1.18), (0.18, 0, 0.94), ul)
    hl = bone(arm, "hand.L", (0.18, 0, 0.94), (0.18, 0, 0.84), fl)
    cr = bone(arm, "clavicle.R", (-0.04, 0, 1.48), (-0.18, 0, 1.48), chest)
    ur = bone(arm, "upper_arm.R", (-0.18, 0, 1.46), (-0.18, 0, 1.18), cr)
    fr = bone(arm, "forearm.R", (-0.18, 0, 1.18), (-0.18, 0, 0.94), ur)
    hr = bone(arm, "hand.R", (-0.18, 0, 0.94), (-0.18, 0, 0.84), fr)
    tl = bone(arm, "thigh.L", (0.1, 0, 0.96), (0.1, 0, 0.52), hips)
    sl = bone(arm, "shin.L", (0.1, 0, 0.52), (0.1, 0, 0.12), tl)
    foot_l = bone(arm, "foot.L", (0.1, 0, 0.12), (0.1, 0.08, 0.02), sl)
    tr = bone(arm, "thigh.R", (-0.1, 0, 0.96), (-0.1, 0, 0.52), hips)
    sr = bone(arm, "shin.R", (-0.1, 0, 0.52), (-0.1, 0, 0.12), tr)
    foot_r = bone(arm, "foot.R", (-0.1, 0, 0.12), (-0.1, 0.08, 0.02), sr)
    bpy.ops.object.mode_set(mode="OBJECT")

    parts = {
        "hips": ((0, 0, 0.98), (0.32, 0.2, 0.16), cloth),
        "spine": ((0, 0, 1.24), (0.34, 0.2, 0.28), cloth),
        "chest": ((0, 0, 1.46), (0.4, 0.22, 0.22), cloth),
        "neck": ((0, 0, 1.59), (0.1, 0.1, 0.08), skin_m),
        "head": ((0, 0, 1.72), (0.16, 0.18, 0.2), skin_m),
        "upper_arm.L": ((0.2, 0, 1.32), (0.09, 0.09, 0.26), cloth),
        "forearm.L": ((0.2, 0, 1.05), (0.08, 0.08, 0.24), cloth),
        "hand.L": ((0.2, 0, 0.88), (0.08, 0.06, 0.1), glove),
        "upper_arm.R": ((-0.2, 0, 1.32), (0.09, 0.09, 0.26), cloth),
        "forearm.R": ((-0.2, 0, 1.05), (0.08, 0.08, 0.24), cloth),
        "hand.R": ((-0.2, 0, 0.88), (0.08, 0.06, 0.1), glove),
        "thigh.L": ((0.1, 0, 0.74), (0.12, 0.12, 0.4), cloth),
        "shin.L": ((0.1, 0, 0.32), (0.1, 0.1, 0.36), cloth),
        "foot.L": ((0.1, 0.04, 0.06), (0.1, 0.2, 0.08), boot),
        "thigh.R": ((-0.1, 0, 0.74), (0.12, 0.12, 0.4), cloth),
        "shin.R": ((-0.1, 0, 0.32), (0.1, 0.1, 0.36), cloth),
        "foot.R": ((-0.1, 0.04, 0.06), (0.1, 0.2, 0.08), boot),
    }
    # Map mesh to controlling bone. Hips/spine/chest use those bones.
    bone_for = {
        "hips": "hips",
        "spine": "spine",
        "chest": "chest",
        "neck": "neck",
        "head": "head",
    }
    for name, (loc, scale, material) in parts.items():
        obj = box(name, loc, scale, material, 0.01)
        bname = bone_for.get(name, name)
        skinned(obj, arm_obj, bname)

    hair_obj = box("hair", (0, 0, 1.84), (0.17, 0.18, 0.08), hair, 0.006)
    skinned(hair_obj, arm_obj, "head")
    mask = box("acc_mask", (0, 0.06, 1.66), (0.15, 0.04, 0.08), mat("mask", (0.05, 0.05, 0.06), 0.4, 0.4), 0.004)
    skinned(mask, arm_obj, "head")
    collar = box("acc_collar", (0, 0, 1.56), (0.28, 0.16, 0.06), accent, 0.004)
    skinned(collar, arm_obj, "chest")
    vest = box("acc_vest", (0, 0.08, 1.4), (0.28, 0.04, 0.22), mat("vest", (0.08, 0.08, 0.09), 0.2, 0.55), 0.004)
    skinned(vest, arm_obj, "chest")
    emblem = box("acc_emblem", (0, 0.12, 1.48), (0.06, 0.01, 0.05), accent, 0.0)
    skinned(emblem, arm_obj, "chest")
    plate = box("acc_plate", (0, 0.1, 1.42), (0.32, 0.06, 0.18), mat("plate", (0.25, 0.28, 0.18), 0.35, 0.45), 0.006)
    skinned(plate, arm_obj, "chest")
    hood = box("acc_hood", (0, -0.02, 1.78), (0.22, 0.22, 0.16), cloth, 0.008)
    skinned(hood, arm_obj, "head")
    cape = box("acc_cape", (0, -0.14, 1.25), (0.28, 0.03, 0.55), mat("cape", (0.12, 0.05, 0.2), 0.05, 0.75), 0.006)
    skinned(cape, arm_obj, "chest")
    pack = box("acc_pack", (0, -0.14, 1.4), (0.22, 0.08, 0.28), cloth, 0.006)
    skinned(pack, arm_obj, "spine")

    # Pose animations on the armature.
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="POSE")
    pose = arm_obj.pose

    def key_all(frame):
        bpy.context.scene.frame_set(frame)
        for pb in pose.bones:
            pb.rotation_mode = "XYZ"
            pb.keyframe_insert("rotation_euler", frame=frame)
            pb.keyframe_insert("location", frame=frame)

    def set_rot(name, rot):
        pose.bones[name].rotation_euler = rot

    # idle
    for f, lift in ((1, 0.0), (12, 0.03), (24, 0.0)):
        set_rot("spine", (lift, 0, 0))
        set_rot("upper_arm.L", (0.15, 0, -0.15))
        set_rot("upper_arm.R", (0.35, 0, 0.15))
        key_all(f)

    action = arm_obj.animation_data.action
    action.name = "idle"

    def new_action(name):
        act = bpy.data.actions.new(name)
        arm_obj.animation_data.action = act
        return act

    def swing(name, frames):
        new_action(name)
        for frame, ang in frames:
            set_rot("thigh.L", (ang, 0, 0))
            set_rot("thigh.R", (-ang, 0, 0))
            set_rot("shin.L", (max(0, -ang) * 0.8, 0, 0))
            set_rot("shin.R", (max(0, ang) * 0.8, 0, 0))
            set_rot("upper_arm.L", (-ang * 0.7, 0, -0.2))
            set_rot("upper_arm.R", (ang * 0.7 + 0.4, 0, 0.2))
            set_rot("spine", (0.08, 0, 0))
            key_all(frame)

    swing("walk", ((1, 0.5), (8, -0.5), (16, 0.5)))
    swing("run", ((1, 0.9), (6, -0.9), (12, 0.9)))

    new_action("crouch")
    pose.bones["hips"].location = (0, 0, -0.35)
    set_rot("thigh.L", (0.8, 0, 0.1))
    set_rot("thigh.R", (0.8, 0, -0.1))
    set_rot("shin.L", (-1.1, 0, 0))
    set_rot("shin.R", (-1.1, 0, 0))
    set_rot("spine", (0.25, 0, 0))
    key_all(1)
    key_all(16)

    new_action("death")
    pose.bones["hips"].location = (0, 0.2, -0.85)
    set_rot("hips", (1.4, 0, 0.2))
    set_rot("spine", (0.3, 0, 0))
    set_rot("upper_arm.L", (0.4, 0, -0.8))
    set_rot("upper_arm.R", (0.2, 0, 0.6))
    key_all(1)
    key_all(18)

    # Keep idle as the default action so exporters include all actions.
    # Blender 4 exports all actions if they are pushed to the NLA.
    if arm_obj.animation_data.nla_tracks:
        pass
    for act in bpy.data.actions:
        track = arm_obj.animation_data.nla_tracks.new()
        track.name = act.name
        track.strips.new(act.name, 1, act)
        track.mute = act.name != "idle"

    bpy.ops.object.mode_set(mode="OBJECT")
    export(os.path.join(OUT, "operator.glb"))


if __name__ == "__main__":
    build_apex9()
    build_long_gun("pulse_carbine.glb", (0.95, 0.55, 0.1), 0.7)
    build_long_gun("valkyrie.glb", (0.65, 0.3, 0.95), 0.72)
    build_long_gun("breach12.glb", (0.95, 0.4, 0.1), 0.62, optic=False, twin=True)
    build_long_gun("spectre.glb", (0.9, 0.15, 0.35), 0.9)
    build_long_gun("titan.glb", (0.1, 0.75, 0.45), 0.66, optic=False)
    build_grenades()
    build_charge()
    build_map_modules()
    build_operator()
    print("ASSET BUILD OK", OUT)
