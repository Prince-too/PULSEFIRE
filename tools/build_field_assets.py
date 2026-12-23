"""Field-quality Pulsefire meshes: human operator, building shell, weapons.

blender --background --python tools/build_field_assets.py
"""
import bpy
import bmesh
import math
import os
import random
from mathutils import Vector

OUT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "client", "public", "models"))
os.makedirs(OUT, exist_ok=True)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0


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


def paint(material, color, variation=0.07, mortar=0):
    size = 128
    img = bpy.data.images.new(material.name + "_albedo", size, size, alpha=False)
    rnd = random.Random(material.name)
    px = [0.0] * (size * size * 4)
    for y in range(size):
        for x in range(size):
            i = (y * size + x) * 4
            n = (rnd.random() - 0.5) * variation
            r, g, b = color
            if mortar and (x % mortar < 2 or y % mortar < 2):
                r, g, b = r * 0.45, g * 0.45, b * 0.48
            px[i] = min(1, max(0, r + n))
            px[i + 1] = min(1, max(0, g + n * 0.9))
            px[i + 2] = min(1, max(0, b + n * 0.8))
            px[i + 3] = 1
    img.pixels.foreach_set(px)
    img.pack()
    nt = material.node_tree
    node = nt.nodes.new("ShaderNodeTexImage")
    node.image = img
    bsdf = nt.nodes.get("Principled BSDF")
    nt.links.new(node.outputs["Color"], bsdf.inputs["Base Color"])
    return material


def finish(obj, material, smooth=True, uv=False):
    if material.name not in [s.name for s in obj.data.materials]:
        obj.data.materials.append(material)
    bpy.context.view_layer.objects.active = obj
    if uv:
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.smart_project(angle_limit=66)
        bpy.ops.object.mode_set(mode="OBJECT")
    if smooth:
        bpy.ops.object.shade_smooth()
    return obj


def box(name, loc, scale, material, bevel=0.0):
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
    return finish(obj, material)


def cyl(name, loc, radius, depth, material, rot=(0, 0, 0), verts=16):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    return finish(obj, material)


def uv_sphere(name, loc, scale, material, seg=24, ring=14):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=ring, radius=1, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    return finish(obj, material)


def boolean_diff(target, cutter):
    mod = target.modifiers.new("Bool", "BOOLEAN")
    mod.operation = "DIFFERENCE"
    mod.object = cutter
    mod.solver = "EXACT"
    bpy.context.view_layer.objects.active = target
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(cutter, do_unlink=True)
    return target


def preview(path, target=(0, 0, 1.05), distance=3.1):
    scene = bpy.context.scene
    for obj in bpy.data.objects:
        if obj.type == "ARMATURE":
            bpy.context.view_layer.objects.active = obj
            bpy.ops.object.mode_set(mode="POSE")
            bpy.ops.pose.select_all(action="SELECT")
            bpy.ops.pose.transforms_clear()
            bpy.ops.object.mode_set(mode="OBJECT")
    scene.frame_set(1)
    for obj in bpy.data.objects:
        if obj.name.startswith("acc_") and obj.name not in ("acc_vest", "acc_pouch.L", "acc_pouch.R", "acc_belt", "acc_emblem"):
            obj.hide_render = True
    world = bpy.data.worlds.new("PreviewWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.16, 0.17, 0.2, 1)
        bg.inputs[1].default_value = 1
    bpy.ops.object.light_add(type="SUN", location=(4, -2, 8))
    bpy.context.active_object.data.energy = 4.5
    bpy.ops.object.light_add(type="AREA", location=(-2, -3, 2))
    bpy.context.active_object.data.energy = 400
    loc = Vector((distance * 0.75, -distance, target[2] + 0.35))
    bpy.ops.object.camera_add(location=loc)
    cam = bpy.context.active_object
    cam.rotation_euler = (Vector(target) - cam.location).to_track_quat("-Z", "Z").to_euler()
    scene.camera = cam
    cam.data.lens = 48
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 640
    scene.render.resolution_y = 800
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print("preview", path)


def export_all(path):
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        export_apply=True,
        export_animations=True,
        export_skins=True,
        export_yup=True,
    )
    print("wrote", path)


def bone(arm, name, head, tail, parent=None):
    b = arm.edit_bones.new(name)
    b.head = Vector(head)
    b.tail = Vector(tail)
    if parent:
        b.parent = parent
    return b


def weight_to(obj, arm_obj, bone_name):
    vg = obj.vertex_groups.new(name=bone_name)
    vg.add(list(range(len(obj.data.vertices))), 1.0, "REPLACE")
    mod = obj.modifiers.new("Armature", "ARMATURE")
    mod.object = arm_obj
    obj.parent = arm_obj


def delete_verts(obj, predicate):
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    doomed = [v for v in bm.verts if predicate(v.co)]
    bmesh.ops.delete(bm, geom=doomed, context="VERTS")
    bm.to_mesh(obj.data)
    bm.free()
    obj.data.update()


def build_operator():
    reset()
    skin = paint(mat("skin", (0.62, 0.44, 0.34), 0, 0.62), (0.62, 0.44, 0.34), 0.05)
    cloth = paint(mat("cloth", (0.10, 0.11, 0.13), 0.02, 0.78), (0.10, 0.11, 0.13), 0.04)
    glove_m = paint(mat("glove", (0.07, 0.07, 0.08), 0.08, 0.62), (0.07, 0.07, 0.08), 0.03)
    boot_m = paint(mat("boot", (0.035, 0.035, 0.04), 0.18, 0.48), (0.035, 0.035, 0.04), 0.03)
    hair_m = mat("hair", (0.05, 0.04, 0.045), 0.04, 0.72)
    accent = mat("accent", (0.55, 0.22, 0.9), 0.15, 0.4, (0.5, 0.15, 0.95), 1.1)
    eye_w = mat("eye", (0.92, 0.93, 0.95), 0, 0.18)
    pupil = mat("pupil", (0.03, 0.05, 0.08), 0, 0.25)
    lip = mat("lip", (0.42, 0.24, 0.22), 0, 0.5)
    brow_m = mat("brow", (0.08, 0.06, 0.05), 0, 0.7)
    vest_m = paint(mat("vest", (0.07, 0.075, 0.08), 0.22, 0.55), (0.07, 0.075, 0.08), 0.04)
    plate_m = paint(mat("plate", (0.28, 0.32, 0.2), 0.5, 0.38), (0.28, 0.32, 0.2), 0.04)
    mask_m = mat("mask", (0.04, 0.045, 0.05), 0.35, 0.42)
    cape_m = mat("cape", (0.16, 0.06, 0.24), 0.04, 0.68)

    bpy.ops.mesh.primitive_cube_add()
    body = bpy.context.active_object
    body.name = "body"
    bm = bmesh.new()

    def link(nodes):
        vs = []
        for node in nodes:
            vs.append(node if isinstance(node, bmesh.types.BMVert) else bm.verts.new(node))
        for a, b in zip(vs, vs[1:]):
            bm.edges.new((a, b))
        return vs

    spine = link([(0, 0, 0.05), (0, 0, 0.45), (0, 0.01, 0.9), (0, 0.03, 1.22), (0, 0.02, 1.48), (0, 0.02, 1.72)])
    for side in (1, -1):
        link([spine[4], (side * 0.2, 0.02, 1.42), (side * 0.22, 0.03, 1.16), (side * 0.22, 0.04, 0.92)])
        link([spine[2], (side * 0.1, 0, 0.72), (side * 0.11, 0.03, 0.4), (side * 0.12, 0.08, 0.06)])
    bm.to_mesh(body.data)
    bm.free()
    skin_mod = body.modifiers.new("Skin", "SKIN")
    radii = [(0.055, 0.05), (0.08, 0.07), (0.14, 0.11), (0.16, 0.12), (0.07, 0.07), (0.105, 0.11)]
    sv = body.data.skin_vertices[0].data
    sv[0].use_root = True
    for i, radius in enumerate(radii):
        sv[i].radius = radius
    for i in range(len(radii), len(sv)):
        sv[i].radius = (0.042, 0.04)
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.modifier_apply(modifier=skin_mod.name)
    sub = body.modifiers.new("Sub", "SUBSURF")
    sub.levels = 1
    bpy.ops.object.modifier_apply(modifier=sub.name)
    body.data.materials.append(skin)
    bpy.ops.object.shade_smooth()

    cloth_obj = body.copy()
    cloth_obj.data = body.data.copy()
    cloth_obj.name = "suit"
    bpy.context.collection.objects.link(cloth_obj)
    bpy.context.view_layer.objects.active = cloth_obj
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    for v in cloth_obj.data.vertices:
        v.co += v.normal * 0.012
    delete_verts(cloth_obj, lambda co: co.z > 1.50 or co.z < 0.16)
    cloth_obj.data.materials.clear()
    cloth_obj.data.materials.append(cloth)

    bpy.ops.object.armature_add(enter_editmode=True, location=(0, 0, 0))
    arm_obj = bpy.context.active_object
    arm_obj.name = "OperatorArmature"
    arm = arm_obj.data
    arm.edit_bones.remove(arm.edit_bones[0])
    hips = bone(arm, "hips", (0, 0, 0.95), (0, 0, 1.12))
    spine = bone(arm, "spine", (0, 0, 1.12), (0, 0, 1.32), hips)
    chest = bone(arm, "chest", (0, 0, 1.32), (0, 0, 1.50), spine)
    neck = bone(arm, "neck", (0, 0, 1.50), (0, 0, 1.58), chest)
    bone(arm, "head", (0, 0, 1.58), (0, 0, 1.82), neck)
    cl = bone(arm, "clavicle.L", (0.04, 0, 1.46), (0.18, 0, 1.44), chest)
    ul = bone(arm, "upper_arm.L", (0.18, 0.02, 1.42), (0.22, 0.03, 1.16), cl)
    fl = bone(arm, "forearm.L", (0.22, 0.03, 1.16), (0.22, 0.04, 0.92), ul)
    bone(arm, "hand.L", (0.22, 0.04, 0.92), (0.22, 0.08, 0.82), fl)
    cr = bone(arm, "clavicle.R", (-0.04, 0, 1.46), (-0.18, 0, 1.44), chest)
    ur = bone(arm, "upper_arm.R", (-0.18, 0.02, 1.42), (-0.22, 0.03, 1.16), cr)
    fr = bone(arm, "forearm.R", (-0.22, 0.03, 1.16), (-0.22, 0.04, 0.92), ur)
    bone(arm, "hand.R", (-0.22, 0.04, 0.92), (-0.22, 0.08, 0.82), fr)
    tl = bone(arm, "thigh.L", (0.12, 0, 0.92), (0.13, 0.02, 0.50), hips)
    sl = bone(arm, "shin.L", (0.13, 0.02, 0.50), (0.13, 0.04, 0.12), tl)
    bone(arm, "foot.L", (0.13, 0.06, 0.10), (0.13, 0.18, 0.04), sl)
    tr = bone(arm, "thigh.R", (-0.12, 0, 0.92), (-0.13, 0.02, 0.50), hips)
    sr = bone(arm, "shin.R", (-0.13, 0.02, 0.50), (-0.13, 0.04, 0.12), tr)
    bone(arm, "foot.R", (-0.13, 0.06, 0.10), (-0.13, 0.18, 0.04), sr)
    bpy.ops.object.mode_set(mode="OBJECT")

    for obj in (body, cloth_obj):
        bpy.ops.object.select_all(action="DESELECT")
        obj.select_set(True)
        arm_obj.select_set(True)
        bpy.context.view_layer.objects.active = arm_obj
        bpy.ops.object.parent_set(type="ARMATURE_AUTO")

    def gear(name, kind, loc, scale, material, bone_name, rot=(0, 0, 0)):
        if kind == "sphere":
            obj = uv_sphere(name, loc, scale, material, 16, 10)
        elif kind == "cyl":
            obj = cyl(name, loc, scale[0], scale[1], material, rot)
        else:
            obj = box(name, loc, scale, material, 0.008)
            if rot != (0, 0, 0):
                obj.rotation_euler = rot
                bpy.ops.object.transform_apply(rotation=True)
        weight_to(obj, arm_obj, bone_name)
        return obj

    gear("hair", "sphere", (0, -0.015, 1.76), (0.118, 0.12, 0.07), hair_m, "head")
    gear("eye.L", "sphere", (0.038, 0.095, 1.675), (0.016, 0.012, 0.014), eye_w, "head")
    gear("eye.R", "sphere", (-0.038, 0.095, 1.675), (0.016, 0.012, 0.014), eye_w, "head")
    gear("pupil.L", "sphere", (0.038, 0.105, 1.676), (0.007, 0.005, 0.007), pupil, "head")
    gear("pupil.R", "sphere", (-0.038, 0.105, 1.676), (0.007, 0.005, 0.007), pupil, "head")
    gear("brow.L", "box", (0.038, 0.10, 1.71), (0.028, 0.008, 0.008), brow_m, "head")
    gear("brow.R", "box", (-0.038, 0.10, 1.71), (0.028, 0.008, 0.008), brow_m, "head")
    gear("lips", "box", (0, 0.105, 1.60), (0.028, 0.008, 0.008), lip, "head")
    gear("ear.L", "sphere", (0.105, 0.0, 1.66), (0.018, 0.01, 0.028), skin, "head")
    gear("ear.R", "sphere", (-0.105, 0.0, 1.66), (0.018, 0.01, 0.028), skin, "head")

    for side, sx in (("L", 1), ("R", -1)):
        gear(f"glove.{side}", "box", (sx * 0.22, 0.06, 0.90), (0.05, 0.035, 0.06), glove_m, f"hand.{side}")
        for i, ox in enumerate((-0.016, -0.005, 0.006, 0.016)):
            gear(f"finger{i}.{side}", "cyl", (sx * 0.22 + ox, 0.09, 0.86), (0.007, 0.04, 0), glove_m, f"hand.{side}", (math.pi / 2, 0, 0))
        gear(f"thumb.{side}", "cyl", (sx * 0.26, 0.06, 0.92), (0.008, 0.034, 0), glove_m, f"hand.{side}", (0, math.pi / 2, 0))
        gear(f"boot.{side}", "box", (sx * 0.12, 0.09, 0.08), (0.07, 0.14, 0.09), boot_m, f"foot.{side}")
        gear(f"sole.{side}", "box", (sx * 0.12, 0.1, 0.03), (0.075, 0.16, 0.028), boot_m, f"foot.{side}")
        gear(f"knee.{side}", "box", (sx * 0.11, 0.08, 0.48), (0.055, 0.03, 0.07), vest_m, f"shin.{side}")

    gear("acc_vest", "box", (0, 0.11, 1.32), (0.30, 0.05, 0.28), vest_m, "chest")
    gear("acc_pouch.L", "box", (0.09, 0.13, 1.18), (0.07, 0.04, 0.08), vest_m, "spine")
    gear("acc_pouch.R", "box", (-0.09, 0.13, 1.18), (0.07, 0.04, 0.08), vest_m, "spine")
    gear("acc_belt", "box", (0, 0.02, 1.02), (0.28, 0.08, 0.05), vest_m, "hips")
    gear("acc_emblem", "box", (0, 0.145, 1.40), (0.05, 0.012, 0.05), accent, "chest")
    gear("acc_plate", "box", (0, 0.145, 1.34), (0.32, 0.04, 0.24), plate_m, "chest")
    gear("acc_collar", "box", (0, 0.02, 1.50), (0.18, 0.10, 0.045), accent, "chest")
    gear("acc_mask", "box", (0, 0.10, 1.60), (0.11, 0.025, 0.07), mask_m, "head")
    gear("acc_hood", "sphere", (0, -0.02, 1.78), (0.15, 0.15, 0.11), cloth, "head")
    gear("acc_cape", "box", (0, -0.16, 1.15), (0.34, 0.02, 0.62), cape_m, "chest")
    gear("acc_pack", "box", (0, -0.15, 1.34), (0.18, 0.08, 0.26), cloth, "spine")
    gear("acc_visor", "box", (0, 0.11, 1.70), (0.12, 0.015, 0.035), accent, "head")
    gear("acc_medic", "box", (0, -0.18, 1.36), (0.16, 0.02, 0.16), mat("medic", (0.9, 0.9, 0.88), 0, 0.5), "spine")
    gear("acc_stripe", "box", (0.28, 0.05, 1.24), (0.02, 0.02, 0.07), mat("stripe", (0.85, 0.12, 0.14), 0.1, 0.4, (0.8, 0.05, 0.05), 0.6), "upper_arm.L")

    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="POSE")
    pose = arm_obj.pose

    def reset_pose():
        for pb in pose.bones:
            pb.rotation_mode = "XYZ"
            pb.rotation_euler = (0, 0, 0)
            pb.location = (0, 0, 0)

    def key_all(frame):
        bpy.context.scene.frame_set(frame)
        for pb in pose.bones:
            pb.keyframe_insert("rotation_euler", frame=frame)
            pb.keyframe_insert("location", frame=frame)

    def set_rot(name, rot):
        pose.bones[name].rotation_euler = rot

    def arms_ready():
        set_rot("upper_arm.L", (0.35, 0, -0.35))
        set_rot("upper_arm.R", (0.55, 0, 0.45))
        set_rot("forearm.L", (0.4, 0, 0))
        set_rot("forearm.R", (0.7, 0, 0))

    reset_pose()
    for f, bob in ((1, 0.0), (12, 0.035), (24, 0.0)):
        set_rot("spine", (bob, 0, 0))
        arms_ready()
        key_all(f)
    arm_obj.animation_data.action.name = "idle"

    def new_action(name):
        act = bpy.data.actions.new(name)
        arm_obj.animation_data.action = act
        reset_pose()
        return act

    def swing(name, frames, amp_arm=1.0):
        new_action(name)
        for frame, ang in frames:
            set_rot("thigh.L", (ang, 0, 0.04))
            set_rot("thigh.R", (-ang, 0, -0.04))
            set_rot("shin.L", (max(0.0, -ang) * 1.05, 0, 0))
            set_rot("shin.R", (max(0.0, ang) * 1.05, 0, 0))
            set_rot("upper_arm.L", (-ang * 0.55 * amp_arm, 0, -0.35))
            set_rot("upper_arm.R", (ang * 0.45 * amp_arm + 0.5, 0, 0.4))
            set_rot("forearm.R", (0.55, 0, 0))
            set_rot("spine", (0.08, 0, math.sin(ang) * 0.05))
            key_all(frame)

    swing("walk", ((1, 0.55), (8, -0.55), (16, 0.55)))
    swing("run", ((1, 1.0), (6, -1.0), (12, 1.0)), 1.15)

    new_action("crouch")
    pose.bones["hips"].location = (0, 0, -0.34)
    set_rot("thigh.L", (1.05, 0, 0.08))
    set_rot("thigh.R", (1.05, 0, -0.08))
    set_rot("shin.L", (-1.35, 0, 0))
    set_rot("shin.R", (-1.35, 0, 0))
    set_rot("spine", (0.28, 0, 0))
    arms_ready()
    key_all(1)
    key_all(12)

    new_action("jump")
    pose.bones["hips"].location = (0, 0, 0.05)
    set_rot("thigh.L", (-0.45, 0, 0.05))
    set_rot("thigh.R", (0.35, 0, -0.05))
    set_rot("shin.L", (0.7, 0, 0))
    set_rot("shin.R", (0.4, 0, 0))
    set_rot("upper_arm.L", (-0.8, 0, -0.2))
    set_rot("upper_arm.R", (-0.5, 0, 0.3))
    set_rot("spine", (-0.12, 0, 0))
    key_all(1)
    key_all(8)

    new_action("reload")
    set_rot("spine", (0.35, 0.15, 0))
    set_rot("upper_arm.R", (0.9, 0, 0.2))
    set_rot("forearm.R", (1.2, 0, 0))
    set_rot("upper_arm.L", (0.6, 0, -0.5))
    set_rot("forearm.L", (0.8, 0, 0))
    key_all(1)
    key_all(10)

    new_action("shoot")
    arms_ready()
    set_rot("upper_arm.R", (0.85, 0, 0.35))
    set_rot("spine", (-0.08, 0, 0))
    key_all(1)
    set_rot("upper_arm.R", (0.55, 0, 0.45))
    set_rot("spine", (0.0, 0, 0))
    key_all(6)

    new_action("death")
    pose.bones["hips"].location = (0, 0.2, -0.82)
    set_rot("hips", (1.45, 0, 0.2))
    set_rot("spine", (0.2, 0, 0))
    set_rot("upper_arm.L", (0.4, 0, -1.1))
    set_rot("upper_arm.R", (0.2, 0, 0.9))
    set_rot("thigh.L", (0.3, 0, 0.1))
    set_rot("thigh.R", (-0.2, 0, -0.1))
    key_all(1)
    key_all(16)

    for act in list(bpy.data.actions):
        track = arm_obj.animation_data.nla_tracks.new()
        track.name = act.name
        strip = track.strips.new(act.name, 1, act)
        strip.name = act.name
        track.mute = act.name != "idle"
    bpy.ops.object.mode_set(mode="OBJECT")
    preview("/tmp/operator_preview.png")
    export_all(os.path.join(OUT, "operator.glb"))


def build_block():
    reset()
    concrete = paint(mat("concrete", (0.42, 0.45, 0.48), 0.02, 0.86), (0.42, 0.45, 0.48), 0.08, mortar=32)
    dark = mat("frame", (0.08, 0.09, 0.1), 0.25, 0.5)
    glass = mat("glass", (0.45, 0.62, 0.75), 0.15, 0.08, (0.35, 0.55, 0.7), 0.35)
    floor_m = paint(mat("floor", (0.22, 0.23, 0.25), 0.05, 0.8), (0.22, 0.23, 0.25), 0.05, mortar=28)
    trim = mat("trim", (0.75, 0.32, 0.08), 0.1, 0.45, (0.8, 0.25, 0.05), 0.25)
    # Footprint 6.4 x 5.2, height 6.6, origin on the ground, door faces +Y.
    wall = box("shell", (0, 0, 3.3), (6.4, 5.2, 6.6), concrete, 0.02)
    void = box("void", (0, 0, 3.15), (5.7, 4.5, 6.0), concrete, 0)
    boolean_diff(wall, void)
    for x in (-1.6, 1.6):
        cutter = box(f"wincut_{x}", (x, 2.55, 3.5), (1.15, 0.5, 1.35), concrete, 0)
        boolean_diff(wall, cutter)
        box(f"frame_{x}", (x, 2.42, 3.5), (1.28, 0.06, 1.5), dark, 0.004)
        box(f"glass_{x}", (x, 2.48, 3.5), (1.05, 0.02, 1.2), glass, 0)
    door_cut = box("doorcut", (0, 2.55, 1.35), (1.35, 0.55, 2.5), concrete, 0)
    boolean_diff(wall, door_cut)
    box("door_frame", (0, 2.38, 1.4), (1.5, 0.08, 2.7), dark, 0.006)
    box("door_leaf", (-0.55, 2.25, 1.15), (0.08, 0.9, 2.2), dark, 0.004)
    box("floor", (0, 0, 0.06), (5.5, 4.3, 0.12), floor_m, 0)
    box("parapet", (0, 0, 6.55), (6.6, 5.4, 0.22), trim, 0.004)
    box("lintel", (0, 2.35, 2.7), (1.7, 0.12, 0.12), trim, 0)
    box("crate_in", (-1.4, -0.6, 0.45), (0.7, 0.7, 0.8), dark, 0.01)
    finish(wall, concrete, smooth=False, uv=True)
    preview("/tmp/block_preview.png", location=(8, -10, 4.2), rotation=(math.radians(72), 0, math.radians(38)))
    export_all(os.path.join(OUT, "block.glb"))


def build_bay(path, door=False, width=4.0, height=3.05):
    reset()
    concrete = paint(mat("concrete", (0.40, 0.43, 0.47), 0.02, 0.84), (0.40, 0.43, 0.47), 0.07, mortar=24)
    dark = mat("frame", (0.07, 0.08, 0.09), 0.3, 0.48)
    glass = mat("glass", (0.5, 0.68, 0.8), 0.1, 0.06, (0.4, 0.6, 0.75), 0.4)
    # Centered panel. Width X, thickness Y, height Z. Front is +Y.
    panel = box("panel", (0, 0, 0), (width, 0.38, height), concrete, 0.015)
    if door:
        cutter = box("cut", (0, 0, -height * 0.18), (1.15, 0.6, height * 0.62), concrete, 0)
        boolean_diff(panel, cutter)
        box("jamb", (0, 0.16, -height * 0.12), (1.32, 0.06, height * 0.7), dark, 0.004)
        box("leaf", (-0.42, 0.05, -height * 0.2), (0.06, 0.7, height * 0.55), dark, 0.004)
    else:
        cutter = box("cut", (0, 0, 0.15), (1.35, 0.6, 1.25), concrete, 0)
        boolean_diff(panel, cutter)
        box("frame", (0, 0.16, 0.15), (1.5, 0.05, 1.4), dark, 0.003)
        box("glass", (0, 0.18, 0.15), (1.22, 0.02, 1.12), glass, 0)
        box("sill", (0, 0.22, -0.5), (1.55, 0.12, 0.08), dark, 0.002)
    box("cornice", (0, 0.02, height * 0.5 - 0.06), (width + 0.08, 0.46, 0.1), dark, 0.002)
    finish(panel, concrete, smooth=False, uv=True)
    export_all(path)


def build_weapons():
    def pistol(path):
        reset()
        metal = paint(mat("metal", (0.62, 0.64, 0.67), 0.92, 0.22), (0.62, 0.64, 0.67), 0.04)
        poly = paint(mat("polymer", (0.07, 0.07, 0.075), 0.05, 0.62), (0.07, 0.07, 0.075), 0.03)
        optic = mat("optic", (0.9, 0.08, 0.08), 0.2, 0.25, (1, 0.05, 0.04), 3.5)
        slide = box("slide", (0, 0.01, 0.034), (0.028, 0.175, 0.026), metal, 0.0015)
        port = box("port", (0.0, -0.01, 0.048), (0.04, 0.045, 0.012), metal, 0)
        boolean_diff(slide, port)
        for i, y in enumerate((-0.045, -0.032, -0.019)):
            box(f"serr_{i}", (0.0145, y, 0.038), (0.002, 0.007, 0.016), poly, 0.0)
        box("frame", (0, -0.005, 0.012), (0.026, 0.13, 0.02), poly, 0.002)
        cyl("barrel", (0, 0.11, 0.03), 0.006, 0.06, metal, (math.pi / 2, 0, 0), 20)
        cyl("bushing", (0, 0.138, 0.03), 0.009, 0.012, metal, (math.pi / 2, 0, 0), 20)
        box("front_sight", (0, 0.07, 0.05), (0.004, 0.004, 0.012), metal, 0)
        box("rear_sight", (0, -0.055, 0.05), (0.014, 0.008, 0.012), metal, 0)
        bpy.ops.mesh.primitive_torus_add(major_radius=0.016, minor_radius=0.0028, location=(0, 0.012, -0.002), rotation=(math.pi / 2, 0, 0))
        guard = bpy.context.active_object
        guard.name = "guard"
        guard.scale = (0.85, 0.55, 1)
        bpy.ops.object.transform_apply(scale=True)
        finish(guard, poly)
        cyl("trigger", (0, 0.012, -0.002), 0.0035, 0.02, metal, (0, math.pi / 2, 0), 10)
        grip = box("grip", (0, -0.038, -0.03), (0.026, 0.034, 0.078), poly, 0.002)
        grip.rotation_euler = (0.18, 0, 0)
        bpy.context.view_layer.objects.active = grip
        bpy.ops.object.transform_apply(rotation=True)
        for i in range(6):
            box(f"ridge_{i}", (0.0135, -0.04, -0.055 + i * 0.012), (0.0012, 0.026, 0.004), metal, 0)
        box("mag", (0, -0.03, -0.062), (0.02, 0.022, 0.05), poly, 0.001)
        box("base", (0, -0.03, -0.09), (0.023, 0.028, 0.01), metal, 0.001)
        box("rds", (0, -0.02, 0.052), (0.018, 0.032, 0.014), poly, 0.001)
        box("lens", (0, -0.02, 0.06), (0.012, 0.016, 0.004), optic, 0)
        box("wml", (0, 0.05, -0.004), (0.014, 0.04, 0.016), poly, 0.001)
        box("wml_lens", (0, 0.072, -0.004), (0.008, 0.004, 0.008), optic, 0)
        export_all(path)

    def long_gun(path, accent_rgb, length=0.7):
        reset()
        metal = paint(mat("metal", (0.55, 0.57, 0.6), 0.9, 0.28), (0.55, 0.57, 0.6), 0.035)
        poly = paint(mat("polymer", (0.08, 0.08, 0.09), 0.08, 0.6), (0.08, 0.08, 0.09), 0.03)
        accent = mat("accent", accent_rgb, 0.35, 0.35, accent_rgb, 1.4)
        box("receiver", (0, 0.02, 0.02), (0.048, length * 0.48, 0.06), poly, 0.003)
        box("handguard", (0, length * 0.32, 0.028), (0.046, length * 0.36, 0.048), metal, 0.002)
        for i, y in enumerate((0.18, 0.24, 0.30)):
            box(f"slot_{i}", (0.024, y, 0.028), (0.004, 0.04, 0.03), poly, 0)
        cyl("barrel", (0, length * 0.48, 0.03), 0.009, length * 0.42, metal, (math.pi / 2, 0, 0), 16)
        cyl("brake", (0, length * 0.68, 0.03), 0.014, 0.04, metal, (math.pi / 2, 0, 0), 12)
        box("stock", (0, -length * 0.28, 0.03), (0.04, length * 0.28, 0.07), poly, 0.003)
        box("pad", (0, -length * 0.42, 0.03), (0.042, 0.02, 0.08), mat("pad", (0.15, 0.1, 0.08), 0, 0.8), 0.001)
        box("grip", (0, -0.02, -0.035), (0.026, 0.034, 0.09), poly, 0.002)
        box("mag", (0, 0.06, -0.06), (0.03, 0.04, 0.12), poly, 0.002)
        box("rail", (0, 0.08, 0.058), (0.02, length * 0.4, 0.01), metal, 0.001)
        box("optic", (0, 0.0, 0.08), (0.034, 0.09, 0.04), poly, 0.002)
        box("optic_glass", (0, 0.0, 0.102), (0.024, 0.02, 0.008), accent, 0)
        box("stripe", (0.026, 0.12, 0.03), (0.003, length * 0.25, 0.01), accent, 0)
        export_all(path)

    pistol(os.path.join(OUT, "apex9.glb"))
    long_gun(os.path.join(OUT, "pulse_carbine.glb"), (0.95, 0.55, 0.12), 0.72)
    long_gun(os.path.join(OUT, "valkyrie.glb"), (0.62, 0.28, 0.95), 0.74)
    long_gun(os.path.join(OUT, "breach12.glb"), (0.95, 0.42, 0.12), 0.6)
    long_gun(os.path.join(OUT, "spectre.glb"), (0.9, 0.18, 0.4), 0.92)
    long_gun(os.path.join(OUT, "titan.glb"), (0.15, 0.75, 0.4), 0.68)

    reset()
    glove = paint(mat("glove", (0.08, 0.08, 0.085), 0.06, 0.6), (0.08, 0.08, 0.085), 0.03)
    sleeve = paint(mat("cloth", (0.12, 0.13, 0.15), 0.02, 0.7), (0.12, 0.13, 0.15), 0.04)
    skin = mat("skin", (0.62, 0.44, 0.34), 0, 0.55)
    # Right arm reaching the pistol grip. Barrel is +Y, grip around y=-0.04, z=-0.03.
    cyl("forearm", (0.02, -0.12, -0.08), 0.028, 0.22, sleeve, (0.9, 0.2, 0.4), 12)
    box("palm", (0.0, -0.04, -0.03), (0.04, 0.03, 0.045), glove, 0.002)
    for i, z in enumerate((-0.012, 0.0, 0.012)):
        cyl(f"finger_{i}", (0.012, -0.02, z - 0.02), 0.007, 0.045, glove, (0.4, 0, 0.2), 8)
    cyl("thumb", (-0.02, -0.03, -0.01), 0.008, 0.04, glove, (0.2, 1.2, 0), 8)
    box("cuff", (0.03, -0.16, -0.1), (0.04, 0.03, 0.03), mat("accent", (0.55, 0.3, 0.1), 0.3, 0.4, (0.6, 0.3, 0.05), 0.4), 0.001)
    export_all(os.path.join(OUT, "fp_arms.glb"))


def build_throwables():
    def grenade(path, band_color):
        reset()
        body = paint(mat("body", (0.16, 0.16, 0.17), 0.55, 0.38), (0.16, 0.16, 0.17), 0.04)
        band = mat("band", band_color, 0.2, 0.4, band_color, 0.35)
        spoon_m = mat("spoon", (0.7, 0.72, 0.74), 0.85, 0.28)
        cyl("can", (0, 0, 0.06), 0.038, 0.11, body, (0, 0, 0), 20)
        cyl("band", (0, 0, 0.07), 0.041, 0.028, band, (0, 0, 0), 20)
        box("spoon", (0, 0.02, 0.12), (0.012, 0.018, 0.045), spoon_m, 0.001)
        cyl("pin", (0.02, 0.015, 0.125), 0.004, 0.02, spoon_m, (0, math.pi / 2, 0), 8)
        bpy.ops.mesh.primitive_torus_add(major_radius=0.012, minor_radius=0.002, location=(0.028, 0.01, 0.125), rotation=(0, math.pi / 2, 0))
        ring = bpy.context.active_object
        ring.name = "ring"
        finish(ring, spoon_m)
        export_all(path)

    grenade(os.path.join(OUT, "frag.glb"), (0.75, 0.08, 0.08))
    grenade(os.path.join(OUT, "flash.glb"), (0.9, 0.55, 0.08))
    grenade(os.path.join(OUT, "smoke.glb"), (0.45, 0.25, 0.85))
    reset()
    case = paint(mat("case", (0.14, 0.12, 0.1), 0.4, 0.45), (0.14, 0.12, 0.1), 0.04)
    lamp = mat("lamp", (1, 0.35, 0.05), 0.2, 0.3, (1, 0.25, 0.02), 2.5)
    box("case", (0, 0, 0.12), (0.46, 0.34, 0.22), case, 0.008)
    box("lid", (0, 0, 0.24), (0.42, 0.3, 0.04), mat("lid", (0.2, 0.18, 0.16), 0.5, 0.4), 0.004)
    box("lamp", (0, 0.16, 0.16), (0.18, 0.02, 0.06), lamp, 0.001)
    box("handle", (0, 0, 0.28), (0.18, 0.05, 0.03), mat("steel", (0.6, 0.62, 0.64), 0.8, 0.3), 0.002)
    export_all(os.path.join(OUT, "charge.glb"))


if __name__ == "__main__":
    only = os.environ.get("ONLY", "")
    if only in ("", "operator"):
        build_operator()
    if only not in ("", "operator"):
        pass
    if only == "operator":
        raise SystemExit(0)
    build_block()
    build_bay(os.path.join(OUT, "bay.glb"), door=False)
    build_bay(os.path.join(OUT, "door.glb"), door=True)
    build_weapons()
    build_throwables()
    print("FIELD ASSETS OK")
