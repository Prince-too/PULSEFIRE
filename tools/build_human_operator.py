"""Human-proportion operator and a detailed Apex-9, built in Blender.

blender --background --python tools/build_human_operator.py
"""
import bpy
import math
import os
from mathutils import Vector

OUT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "client", "public", "models"))
os.makedirs(OUT, exist_ok=True)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def mat(name, color, metallic=0.0, rough=0.55, emit=None, strength=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = rough
    if emit:
        bsdf.inputs["Emission Color"].default_value = (*emit, 1)
        bsdf.inputs["Emission Strength"].default_value = strength
    return m


def finish(obj, material, smooth=True):
    obj.data.materials.append(material)
    if smooth:
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.shade_smooth()
    return obj


def sphere(name, loc, scale, material):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=16, radius=1, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    return finish(obj, material)


def capsule(name, loc, radius, length, material, axis="Z"):
    rot = (0, 0, 0) if axis == "Z" else ((math.pi / 2, 0, 0) if axis == "Y" else (0, math.pi / 2, 0))
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=radius, depth=max(0.02, length - radius * 2), location=loc, rotation=rot)
    body = bpy.context.active_object
    body.name = name
    end = length / 2 - radius * 0.15
    caps = []
    for sign in (-1, 1):
        offset = {"Z": (0, 0, sign * end), "Y": (0, sign * end, 0), "X": (sign * end, 0, 0)}[axis]
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=radius, location=(loc[0] + offset[0], loc[1] + offset[1], loc[2] + offset[2]))
        caps.append(bpy.context.active_object)
    bpy.ops.object.select_all(action="DESELECT")
    body.select_set(True)
    for c in caps:
        c.select_set(True)
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.join()
    obj = bpy.context.active_object
    obj.name = name
    return finish(obj, material)


def bone(arm, name, head, tail, parent=None):
    b = arm.edit_bones.new(name)
    b.head = Vector(head)
    b.tail = Vector(tail)
    if parent:
        b.parent = parent
    return b


def build_operator():
    reset()
    skin = mat("skin", (0.62, 0.42, 0.32), 0, 0.55)
    cloth = mat("cloth", (0.11, 0.11, 0.13), 0.02, 0.72)
    glove = mat("glove", (0.08, 0.08, 0.09), 0.08, 0.62)
    boot = mat("boot", (0.04, 0.04, 0.05), 0.2, 0.48)
    hair = mat("hair", (0.04, 0.03, 0.03), 0.05, 0.75)
    accent = mat("accent", (0.55, 0.2, 0.9), 0.15, 0.4, (0.5, 0.15, 0.95), 1.2)
    eye_w = mat("eye", (0.9, 0.9, 0.92), 0, 0.2)
    pupil = mat("pupil", (0.02, 0.02, 0.025), 0, 0.3)

    parts = []
    # Face points along Blender +Y (glTF -Z).
    parts.append(sphere("head", (0, 0, 1.62), (0.11, 0.12, 0.125), skin))
    parts.append(sphere("hair", (0, -0.02, 1.72), (0.115, 0.12, 0.07), hair))
    parts.append(sphere("eye.L", (0.038, 0.095, 1.64), (0.018, 0.012, 0.014), eye_w))
    parts.append(sphere("eye.R", (-0.038, 0.095, 1.64), (0.018, 0.012, 0.014), eye_w))
    parts.append(sphere("pupil.L", (0.038, 0.108, 1.64), (0.008, 0.006, 0.008), pupil))
    parts.append(sphere("pupil.R", (-0.038, 0.108, 1.64), (0.008, 0.006, 0.008), pupil))
    parts.append(sphere("nose", (0, 0.12, 1.58), (0.016, 0.02, 0.018), skin))
    parts.append(sphere("ear.L", (0.11, 0.0, 1.6), (0.02, 0.012, 0.03), skin))
    parts.append(sphere("ear.R", (-0.11, 0.0, 1.6), (0.02, 0.012, 0.03), skin))
    parts.append(capsule("neck", (0, 0, 1.46), 0.045, 0.1, skin))
    parts.append(sphere("chest", (0, 0, 1.32), (0.26, 0.15, 0.2), cloth))
    parts.append(sphere("abdomen", (0, 0, 1.1), (0.18, 0.12, 0.14), cloth))
    parts.append(sphere("pelvis", (0, 0, 0.94), (0.18, 0.13, 0.1), cloth))
    parts.append(capsule("upper_arm.L", (0.26, 0, 1.26), 0.055, 0.28, cloth))
    parts.append(capsule("upper_arm.R", (-0.28, 0, 1.26), 0.058, 0.28, cloth))
    parts.append(capsule("forearm.L", (0.24, 0, 1.0), 0.04, 0.26, cloth))
    parts.append(capsule("forearm.R", (-0.24, 0, 1.0), 0.04, 0.26, cloth))
    parts.append(sphere("hand.L", (0.24, 0.02, 0.84), (0.04, 0.025, 0.045), glove))
    parts.append(sphere("hand.R", (-0.24, 0.02, 0.84), (0.04, 0.025, 0.045), glove))
    for side, sx in (("L", 1), ("R", -1)):
        for i, ox in enumerate((-0.02, -0.007, 0.007, 0.02)):
            parts.append(capsule(f"finger{i}.{side}", (sx * 0.24 + ox, 0.045, 0.8), 0.008, 0.055, glove, "Y"))
        parts.append(capsule(f"thumb.{side}", (sx * 0.28, 0.03, 0.83), 0.009, 0.04, glove, "X"))
    parts.append(capsule("thigh.L", (0.1, 0, 0.7), 0.085, 0.42, cloth))
    parts.append(capsule("thigh.R", (-0.1, 0, 0.7), 0.085, 0.42, cloth))
    parts.append(capsule("shin.L", (0.09, 0, 0.32), 0.052, 0.4, cloth))
    parts.append(capsule("shin.R", (-0.09, 0, 0.32), 0.052, 0.4, cloth))
    parts.append(capsule("foot.L", (0.09, 0.05, 0.06), 0.045, 0.22, boot, "Y"))
    parts.append(capsule("foot.R", (-0.09, 0.05, 0.06), 0.045, 0.22, boot, "Y"))

    bpy.ops.object.select_all(action="DESELECT")
    for obj in parts:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    body = bpy.context.active_object
    body.name = "body"
    sub = body.modifiers.new("Subsurf", "SUBSURF")
    sub.levels = 1
    bpy.ops.object.modifier_apply(modifier=sub.name)

    bpy.ops.object.armature_add(enter_editmode=True, location=(0, 0, 0))
    arm_obj = bpy.context.active_object
    arm_obj.name = "OperatorArmature"
    arm = arm_obj.data
    arm.edit_bones.remove(arm.edit_bones[0])
    hips = bone(arm, "hips", (0, 0, 0.95), (0, 0, 1.1))
    spine = bone(arm, "spine", (0, 0, 1.1), (0, 0, 1.32), hips)
    chest = bone(arm, "chest", (0, 0, 1.32), (0, 0, 1.5), spine)
    neck = bone(arm, "neck", (0, 0, 1.5), (0, 0, 1.58), chest)
    bone(arm, "head", (0, 0, 1.58), (0, 0, 1.78), neck)
    cl = bone(arm, "clavicle.L", (0.02, 0, 1.45), (0.2, 0, 1.45), chest)
    ul = bone(arm, "upper_arm.L", (0.24, 0, 1.4), (0.24, 0, 1.12), cl)
    fl = bone(arm, "forearm.L", (0.24, 0, 1.12), (0.24, 0, 0.88), ul)
    bone(arm, "hand.L", (0.24, 0, 0.88), (0.24, 0.04, 0.78), fl)
    cr = bone(arm, "clavicle.R", (-0.02, 0, 1.45), (-0.2, 0, 1.45), chest)
    ur = bone(arm, "upper_arm.R", (-0.24, 0, 1.4), (-0.24, 0, 1.12), cr)
    fr = bone(arm, "forearm.R", (-0.24, 0, 1.12), (-0.24, 0, 0.88), ur)
    bone(arm, "hand.R", (-0.24, 0, 0.88), (-0.24, 0.04, 0.78), fr)
    tl = bone(arm, "thigh.L", (0.09, 0, 0.92), (0.09, 0, 0.5), hips)
    sl = bone(arm, "shin.L", (0.09, 0, 0.5), (0.09, 0, 0.1), tl)
    bone(arm, "foot.L", (0.09, 0, 0.1), (0.09, 0.12, 0.02), sl)
    tr = bone(arm, "thigh.R", (-0.09, 0, 0.92), (-0.09, 0, 0.5), hips)
    sr = bone(arm, "shin.R", (-0.09, 0, 0.5), (-0.09, 0, 0.1), tr)
    bone(arm, "foot.R", (-0.09, 0, 0.1), (-0.09, 0.12, 0.02), sr)
    bpy.ops.object.mode_set(mode="OBJECT")

    bpy.ops.object.select_all(action="DESELECT")
    body.select_set(True)
    arm_obj.select_set(True)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.parent_set(type="ARMATURE_AUTO")

    def accessory(name, kind, loc, scale, material, bone_name):
        if kind == "sphere":
            obj = sphere(name, loc, scale, material)
        else:
            bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
            obj = bpy.context.active_object
            obj.name = name
            obj.scale = scale
            bpy.ops.object.transform_apply(scale=True)
            finish(obj, material, smooth=False)
        vg = obj.vertex_groups.new(name=bone_name)
        vg.add(list(range(len(obj.data.vertices))), 1.0, "REPLACE")
        mod = obj.modifiers.new("Armature", "ARMATURE")
        mod.object = arm_obj
        obj.parent = arm_obj
        return obj

    accessory("acc_mask", "sphere", (0, 0.1, 1.56), (0.09, 0.035, 0.055), mat("mask", (0.05, 0.05, 0.06), 0.3, 0.45), "head")
    accessory("acc_collar", "sphere", (0, 0.02, 1.5), (0.12, 0.08, 0.03), accent, "chest")
    accessory("acc_emblem", "box", (0, 0.13, 1.38), (0.05, 0.015, 0.05), accent, "chest")
    accessory("acc_vest", "box", (0, 0.1, 1.28), (0.28, 0.06, 0.22), mat("vest", (0.07, 0.07, 0.08), 0.2, 0.55), "chest")
    accessory("acc_plate", "box", (0, 0.12, 1.32), (0.32, 0.08, 0.2), mat("plate", (0.28, 0.32, 0.2), 0.45, 0.4), "chest")
    accessory("acc_hood", "sphere", (0, -0.02, 1.74), (0.14, 0.14, 0.1), cloth, "head")
    accessory("acc_cape", "box", (0, -0.14, 1.2), (0.32, 0.02, 0.55), mat("cape", (0.15, 0.06, 0.22), 0.05, 0.7), "chest")
    accessory("acc_pack", "box", (0, -0.14, 1.32), (0.18, 0.08, 0.26), cloth, "spine")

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

    for f, bob in ((1, 0.0), (12, 0.04), (24, 0.0)):
        set_rot("spine", (bob, 0, 0))
        set_rot("upper_arm.L", (0.2, 0, -0.25))
        set_rot("upper_arm.R", (0.45, 0, 0.25))
        key_all(f)
    arm_obj.animation_data.action.name = "idle"

    def swing(name, frames):
        act = bpy.data.actions.new(name)
        arm_obj.animation_data.action = act
        for frame, ang in frames:
            set_rot("thigh.L", (ang, 0, 0))
            set_rot("thigh.R", (-ang, 0, 0))
            set_rot("shin.L", (max(0.0, -ang) * 0.9, 0, 0))
            set_rot("shin.R", (max(0.0, ang) * 0.9, 0, 0))
            set_rot("upper_arm.L", (-ang * 0.6, 0, -0.3))
            set_rot("upper_arm.R", (ang * 0.6 + 0.5, 0, 0.3))
            set_rot("forearm.R", (0.4, 0, 0))
            key_all(frame)

    swing("walk", ((1, 0.55), (8, -0.55), (16, 0.55)))
    swing("run", ((1, 0.95), (6, -0.95), (12, 0.95)))
    act = bpy.data.actions.new("crouch")
    arm_obj.animation_data.action = act
    pose.bones["hips"].location = (0, 0, -0.32)
    set_rot("thigh.L", (0.9, 0, 0.08))
    set_rot("thigh.R", (0.9, 0, -0.08))
    set_rot("shin.L", (-1.2, 0, 0))
    set_rot("shin.R", (-1.2, 0, 0))
    set_rot("spine", (0.3, 0, 0))
    key_all(1)
    key_all(12)
    act = bpy.data.actions.new("death")
    arm_obj.animation_data.action = act
    pose.bones["hips"].location = (0, 0.15, -0.8)
    set_rot("hips", (1.35, 0, 0.15))
    set_rot("upper_arm.L", (0.5, 0, -1.0))
    set_rot("upper_arm.R", (0.3, 0, 0.8))
    key_all(1)
    key_all(16)

    for act in list(bpy.data.actions):
        track = arm_obj.animation_data.nla_tracks.new()
        track.name = act.name
        track.strips.new(act.name, 1, act)
        track.mute = act.name != "idle"
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(OUT, "operator.glb"),
        export_format="GLB",
        export_apply=True,
        export_animations=True,
        export_skins=True,
        export_yup=True,
    )
    print("operator ok")


def build_apex():
    reset()
    metal = mat("metal", (0.62, 0.64, 0.66), 0.94, 0.22)
    poly = mat("polymer", (0.06, 0.06, 0.065), 0.04, 0.68)
    optic = mat("optic", (0.8, 0.05, 0.06), 0.2, 0.3, (1, 0.02, 0.04), 6)

    def box(name, loc, scale, material):
        bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
        obj = bpy.context.active_object
        obj.name = name
        obj.scale = scale
        bpy.ops.object.transform_apply(scale=True)
        bev = obj.modifiers.new("Bevel", "BEVEL")
        bev.width = 0.0015
        bev.segments = 2
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier=bev.name)
        obj.data.materials.append(material)
        return obj

    # Barrel along +Y.
    box("slide", (0, 0.01, 0.034), (0.026, 0.17, 0.024), metal)
    for i, y in enumerate((-0.04, -0.028, -0.016)):
        box(f"serr_{i}", (0.0135, y, 0.036), (0.001, 0.006, 0.016), poly)
    box("frame", (0, -0.01, 0.012), (0.024, 0.12, 0.018), poly)
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.0055, depth=0.055, location=(0, 0.105, 0.03), rotation=(math.pi / 2, 0, 0))
    barrel = bpy.context.active_object
    barrel.data.materials.append(metal)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.014, minor_radius=0.0025, location=(0, 0.015, 0.0), rotation=(math.pi / 2, 0, 0))
    guard = bpy.context.active_object
    guard.scale = (1, 0.65, 1)
    bpy.ops.object.transform_apply(scale=True)
    guard.data.materials.append(poly)
    box("grip", (0, -0.04, -0.028), (0.024, 0.032, 0.072), poly)
    for i in range(5):
        box(f"grip_ridge_{i}", (0.012, -0.04, -0.05 + i * 0.012), (0.001, 0.028, 0.004), metal)
    box("mag", (0, -0.028, -0.055), (0.02, 0.024, 0.045), poly)
    box("baseplate", (0, -0.028, -0.08), (0.022, 0.028, 0.008), metal)
    box("rds", (0, -0.015, 0.052), (0.016, 0.028, 0.012), poly)
    box("lens", (0, -0.015, 0.06), (0.01, 0.012, 0.004), optic)
    box("wml", (0, 0.055, 0.0), (0.012, 0.035, 0.014), poly)
    box("wml_lens", (0, 0.074, 0.0), (0.006, 0.004, 0.006), optic)
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, "apex9.glb"), export_format="GLB", export_apply=True, export_yup=True)
    print("apex ok")


if __name__ == "__main__":
    build_operator()
    build_apex()
