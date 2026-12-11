"""Convert the game's enemies to web-ready GLB files.

Run with Blender (headless), pointing at the folder that holds the enemies:
  /Applications/Blender.app/Contents/MacOS/Blender -b --python apps/web/scripts/convert-models.py -- <source> apps/web/public/models

Source layout, per enemy (as delivered by the 3D team):
  <source>/<Name>/<Name>.blend   materials wired to <Name>/Textures/*.png
A loose <source>/<Name>.fbx is used when there is no folder (textures then
looked up in <source>/Textures/).

Textures are capped at MAX_TEXTURE px and embedded as WebP. Base color is
wired straight to the shader (the AO multiply node is not exported to glTF).
"""

import os
import sys

import bpy

MAX_TEXTURE = 1024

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
    elif entry.lower().endswith(".fbx"):
        name = load_fbx(path)
    else:
        continue
    prepare_materials()
    shrink_images()
    export(name)
