"""Render a transparent thumbnail of every model, for the compact bestiary.

Run with Blender (headless) after convert-models.py:
  /Applications/Blender.app/Contents/MacOS/Blender -b --python apps/web/scripts/render-thumbnails.py -- apps/web/public/models apps/web/public/models/thumbs [Name ...]
"""

import math
import os
import sys

import bpy
from mathutils import Vector

WIDTH, HEIGHT = 560, 420
# Same `yaw` as in src/lib/bestiary.ts and src/lib/bosses.ts.
YAW = {"Vigile": math.pi, "Echine": math.pi, "ProtoSkormr": -0.8}
TURN = 0.45

src_dir, out_dir, *only = sys.argv[sys.argv.index("--") + 1 :]
os.makedirs(out_dir, exist_ok=True)


def add_light(kind, location, energy, color, size=4):
    data = bpy.data.lights.new("Light", kind)
    data.energy, data.color = energy, color
    if kind == "AREA":
        data.size = size
    light = bpy.data.objects.new("Light", data)
    light.location = location
    light.rotation_euler = (-Vector(location)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(light)


def mesh_points():
    graph = bpy.context.evaluated_depsgraph_get()
    for obj in bpy.context.scene.objects:
        # The glTF importer adds a hidden icosphere as the bones' custom shape.
        if obj.type == "MESH" and obj.visible_get() and obj.find_armature():
            evaluated = obj.evaluated_get(graph)
            for vertex in evaluated.data.vertices:
                yield evaluated.matrix_world @ vertex.co


def render(name):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(src_dir, f"{name}.glb"))
    scene = bpy.context.scene
    idle = next(a for a in bpy.data.actions if a.name.startswith("Idle"))
    for obj in scene.objects:
        if obj.type == "ARMATURE":
            data = obj.animation_data_create()
            for track in data.nla_tracks:
                track.mute = True
            data.action = idle
            if idle.slots:
                data.action_slot = idle.slots[0]
    scene.frame_set(int(idle.frame_range[0]))

    points = list(mesh_points())
    low = Vector([min(p[i] for p in points) for i in range(3)])
    high = Vector([max(p[i] for p in points) for i in range(3)])
    center = (low + high) / 2

    # Orbiting the camera is the same as turning the model the other way.
    angle = -(YAW.get(name, 0) + TURN)
    direction = Vector((math.sin(angle), -math.cos(angle), 0.28)).normalized()
    rotation = (-direction).to_track_quat("-Z", "Y")
    camera_data = bpy.data.cameras.new("Camera")
    camera_data.type = "ORTHO"
    local = [rotation.inverted() @ (p - center) for p in points]
    xs, ys = [p.x for p in local], [p.y for p in local]
    camera_data.ortho_scale = max(max(xs) - min(xs), (max(ys) - min(ys)) * WIDTH / HEIGHT) * 1.12
    radius = (high - low).length
    camera_data.clip_end = radius * 10
    camera = bpy.data.objects.new("Camera", camera_data)
    camera.rotation_euler = rotation.to_euler()
    camera.location = center + rotation @ Vector(((max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2, radius * 3))
    scene.collection.objects.link(camera)
    scene.camera = camera

    side = Vector((-direction.y, direction.x, 0)).normalized()
    up = Vector((0, 0, 1))
    add_light("SUN", tuple(direction + side * 0.6 + up), 4, (1, 1, 1))
    add_light("SUN", tuple(-direction - side + up * 0.4), 3, (0.8, 0.15, 0.17))
    world = bpy.data.worlds.new("World")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.75, 0.82, 0.9, 1)
    world.node_tree.nodes["Background"].inputs[1].default_value = 0.9
    scene.world = world

    engines = scene.render.bl_rna.properties["engine"].enum_items.keys()
    scene.render.engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in engines else "BLENDER_EEVEE"
    scene.view_settings.view_transform = "Standard"
    scene.render.resolution_x, scene.render.resolution_y = WIDTH, HEIGHT
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.quality = 85
    scene.render.filepath = os.path.join(out_dir, f"{name}.webp")
    bpy.ops.render.render(write_still=True)
    print(f"THUMBNAIL {name}")


for file in sorted(os.listdir(src_dir)):
    name, extension = os.path.splitext(file)
    if extension == ".glb" and (not only or name in only):
        render(name)
