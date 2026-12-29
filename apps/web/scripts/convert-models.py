"""Convert the game's enemies to web-ready GLB files.

Run with Blender (headless), pointing at the folder that holds the enemies:
  /Applications/Blender.app/Contents/MacOS/Blender -b --python apps/web/scripts/convert-models.py -- <source> apps/web/public/models

Source layout, per enemy (as delivered by the 3D team):
  <source>/<Name>/<Name>.blend   materials wired to <Name>/Textures/*.png
  <source>/<Name>/<Name>.fbx     used when there is no .blend: its materials are
                                 rebuilt from the Unity maps in <Name>/Textures/
A loose <source>/<Name>.fbx is used when there is no folder (textures then
looked up in <source>/Textures/).

Models listed in CLIPS only keep those clips, renamed to the ids the website uses.

Meshes are capped at MAX_TRIANGLES, textures at MAX_TEXTURE px and embedded as WebP. Base color is
wired straight to the shader (the AO multiply node is not exported to glTF).
"""

import glob
import os
import sys

import bpy
import numpy as np

MAX_TEXTURE = 1024
MAX_TRIANGLES = 16000

# Clip in the source file -> id in `Bestiary.anims`. "Death" is required by the click fights.
CLIPS = {
    "Vigile": {
        "Vigile_Attente": "Idle",
        "Vigile_Marche": "Walk",
        "Vigile_Course": "Run",
        "Vigile_Tir": "Attack_Shoot",
        "Vigile_Crosse": "Attack_Butt",
        "Vigile_Rechargement": "Reload",
        "Vigile_Mort": "Death",
    },
    "MainRampante": {
        "Main_Attente": "Idle",
        "Main_Marche": "Walk",
        "Main_Griffe": "Attack_Claw",
        "Main_Gifle": "Attack_Slap",
        "Main_Saut": "Attack_Leap",
        "Main_Destruction": "Death",
    },
    "Echine": {
        "Echine_Attente": "Idle",
        "Echine_Reptation": "Slither",
        "Echine_Morsure": "Attack_Bite",
        "Echine_Coup_Queue": "Attack_Tail",
        "Echine_Roulade": "Roll",
        "Echine_Destruction": "Death",
    },
    "MechaSlicer": {
        "Mecha_Attente": "Idle",
        "Mecha_Marche": "Walk",
        "Mecha_Attaque_Griffes": "Attack_Claw",
        "Mecha_Attaque_Lames": "Attack_Slash",
        "Mecha_Attaque_Missiles": "Attack_Missiles",
        "Mecha_Bug_Redemarrage": "Reboot",
        "Mecha_Mort": "Death",
    },
    "ProtoSkormr": {
        "Boss_Attente": "Idle",
        "Boss_Marche": "Walk",
        "Boss_Coup_Griffe": "Attack_Claw",
        "Boss_Draco_Fouet": "Draco_Whip",
        "Boss_Super_Flare": "Super_Flare",
        "Boss_Mega_Atomnium": "Mega_Atomnium",
        "Boss_Final_Phantasmagoria": "Final_Phantasmagoria",
        "Boss_Etourdi": "Stunned",
        "Boss_Mort": "Death",
    },
}

src_dir, out_dir = sys.argv[sys.argv.index("--") + 1 :][:2]
os.makedirs(out_dir, exist_ok=True)


def load_blend(folder):
    name = os.path.basename(folder)
    bpy.ops.wm.open_mainfile(filepath=os.path.join(folder, f"{name}.blend"))
    return name


def load_fbx(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=path)
    bpy.ops.file.find_missing_files(directory=os.path.join(os.path.dirname(path), "Textures"))
    for action in bpy.data.actions:
        action.name = action.name.split("|")[-1]
    return os.path.splitext(os.path.basename(path))[0]


def keep_clips(name):
    wanted = CLIPS.get(name)
    if not wanted:
        return
    for action in list(bpy.data.actions):
        if action.name in wanted:
            action.name = wanted[action.name]
        else:
            bpy.data.actions.remove(action)
    missing = set(wanted.values()) - {a.name for a in bpy.data.actions}
    if missing:
        raise SystemExit(f"{name}: missing clips {sorted(missing)}")


def drop_low_lods():
    for obj in list(bpy.data.objects):
        if obj.type == "MESH" and "_LOD" in obj.name and not obj.name.endswith("_LOD0"):
            bpy.data.objects.remove(obj)


def limit_triangles():
    for obj in bpy.data.objects:
        if obj.type != "MESH":
            continue
        triangles = sum(len(p.vertices) - 2 for p in obj.data.polygons)
        if triangles > MAX_TRIANGLES:
            decimate = obj.modifiers.new("Decimate", "DECIMATE")
            decimate.ratio = MAX_TRIANGLES / triangles
            # Before the armature, so the skin weights survive.
            bpy.context.view_layer.objects.active = obj
            bpy.ops.object.modifier_move_to_index(modifier=decimate.name, index=0)
            bpy.ops.object.modifier_apply(modifier=decimate.name)


def find_map(folder, *suffixes):
    for suffix in suffixes:
        found = glob.glob(os.path.join(folder, f"*_{suffix}.png"))
        if found:
            return bpy.data.images.load(found[0])
    return None


def to_orm(image):
    """Unity packs metallic in R and smoothness in A; glTF wants roughness in G and metallic in B."""
    image.colorspace_settings.name = "Non-Color"
    image.alpha_mode = "CHANNEL_PACKED"
    width, height = image.size
    pixels = np.empty(width * height * 4, dtype=np.float32)
    image.pixels.foreach_get(pixels)
    source = pixels.reshape(-1, 4)
    packed = np.ones_like(source)
    packed[:, 1] = 1 - source[:, 3]
    packed[:, 2] = source[:, 0]
    orm = bpy.data.images.new("ORM", width, height, alpha=False, is_data=True)
    orm.pixels.foreach_set(packed.ravel())
    if max(width, height) > MAX_TEXTURE:
        orm.scale(MAX_TEXTURE, MAX_TEXTURE)
    orm.pack()
    return orm


def rebuild_materials(folder):
    """One material per model, wired from its Unity texture set."""
    base = find_map(folder, "AlbedoTransparency", "BaseColor")
    emission = find_map(folder, "Emission")
    normal = find_map(folder, "Normal")
    metallic = find_map(folder, "MetallicSmoothness")
    for material in bpy.data.materials:
        material.use_nodes = True
        nodes, links = material.node_tree.nodes, material.node_tree.links
        nodes.clear()
        output = nodes.new("ShaderNodeOutputMaterial")
        bsdf = nodes.new("ShaderNodeBsdfPrincipled")
        links.new(bsdf.outputs["BSDF"], output.inputs["Surface"])

        def texture(image, data=False):
            node = nodes.new("ShaderNodeTexImage")
            node.image = image
            if data:
                image.colorspace_settings.name = "Non-Color"
            return node.outputs["Color"]

        if base:
            links.new(texture(base), bsdf.inputs["Base Color"])
        if emission:
            links.new(texture(emission), bsdf.inputs["Emission Color"])
            bsdf.inputs["Emission Strength"].default_value = 1
        if normal:
            normal_map = nodes.new("ShaderNodeNormalMap")
            links.new(texture(normal, data=True), normal_map.inputs["Color"])
            links.new(normal_map.outputs["Normal"], bsdf.inputs["Normal"])
        if metallic:
            split = nodes.new("ShaderNodeSeparateColor")
            links.new(texture(to_orm(metallic), data=True), split.inputs["Color"])
            links.new(split.outputs["Green"], bsdf.inputs["Roughness"])
            links.new(split.outputs["Blue"], bsdf.inputs["Metallic"])


def prepare_materials():
    for material in bpy.data.materials:
        if not material.use_nodes:
            continue
        nodes, links = material.node_tree.nodes, material.node_tree.links
        bsdf = next((n for n in nodes if n.type == "BSDF_PRINCIPLED"), None)
        base = next((n for n in nodes if n.type == "TEX_IMAGE" and n.image and "BaseColor" in n.image.name), None)
        if bsdf and base:
            links.new(base.outputs["Color"], bsdf.inputs["Base Color"])


def shrink_images():
    for image in bpy.data.images:
        if image.source != "FILE":
            continue
        image.reload()
        width, height = image.size
        if max(width, height) > MAX_TEXTURE:
            ratio = MAX_TEXTURE / max(width, height)
            image.scale(int(width * ratio), int(height * ratio))


def export(name):
    missing = [i.name for i in bpy.data.images if i.source == "FILE" and not i.has_data]
    out = os.path.join(out_dir, f"{name}.glb")
    bpy.ops.export_scene.gltf(
        filepath=out,
        export_format="GLB",
        export_animations=True,
        export_animation_mode="ACTIONS",
        export_image_format="WEBP",
        export_cameras=False,
        export_lights=False,
    )
    print(f"CONVERTED {name} -> {out} (missing textures: {', '.join(missing) or 'none'})")


for entry in sorted(os.listdir(src_dir)):
    path = os.path.join(src_dir, entry)
    if os.path.isdir(path) and os.path.exists(os.path.join(path, f"{entry}.blend")):
        name = load_blend(path)
        prepare_materials()
    elif os.path.exists(os.path.join(path, f"{entry}.fbx")):
        name = load_fbx(os.path.join(path, f"{entry}.fbx"))
        rebuild_materials(os.path.join(path, "Textures"))
    elif entry.lower().endswith(".fbx"):
        name = load_fbx(path)
        prepare_materials()
    else:
        continue
    drop_low_lods()
    limit_triangles()
    keep_clips(name)
    shrink_images()
    export(name)
