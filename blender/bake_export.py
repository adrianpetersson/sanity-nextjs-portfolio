"""Bakes the island's lighting and exports it for the site.

Run in Blender after build_island.py:
    exec(open("<repo>/blender/bake_export.py").read())
or call the steps one at a time (bake_terrain(), bake_rocks(), bake_vertex(),
export()) when iterating.

Baked light is stored at 1 / BAKE_SCALE so sunlit sand above 1.0 survives 8-bit
textures and vertex colours; the site multiplies it back (lib/island/scene.ts).
"""

import contextlib
import io
import os
import time

import bpy
import numpy as np

REPO = "/Users/Home/code-01/sanity-nextjs-portfolio"
OUT_DIR = os.path.join(REPO, "public", "island")
BAKE_SCALE = 2.0
SAMPLES = 96

scene = bpy.context.scene


def setup():
    scene.render.engine = "CYCLES"
    scene.cycles.device = "GPU"
    scene.cycles.samples = SAMPLES
    bake = scene.render.bake
    bake.use_pass_direct = True
    bake.use_pass_indirect = True
    bake.use_pass_diffuse = True
    bake.use_pass_glossy = False
    bake.use_pass_transmission = False
    bake.use_pass_emit = False
    bake.margin = 8
    preview = bpy.data.collections.get("Preview")
    if preview:
        preview.hide_render = True


def select_only(objs):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]


def linear_to_srgb(c):
    c = np.clip(c, 0, 1)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * np.power(c, 1 / 2.4) - 0.055)


def scaled_byte_image(src, name):
    """Copies a float bake into an 8-bit sRGB image at 1 / BAKE_SCALE.
    (Byte images take .pixels as stored values, so encode to sRGB here.)"""
    w, h = src.size
    px = np.empty(w * h * 4, dtype=np.float32)
    src.pixels.foreach_get(px)
    px = px.reshape(-1, 4)
    px[:, :3] /= BAKE_SCALE
    px[:, 3] = 1
    over = float((px[:, :3] > 1).mean())
    dst = bpy.data.images.get(name) or bpy.data.images.new(name, w, h, alpha=False)
    dst.scale(w, h)
    px[:, :3] = linear_to_srgb(px[:, :3])
    dst.pixels.foreach_set(px.ravel())
    dst.file_format = "JPEG"
    return dst, over


def bake_image(objs, material, size, name):
    setup()
    src = bpy.data.images.new(name + "_float", size, size, alpha=False, float_buffer=True)
    nt = material.node_tree
    node = nt.nodes.get("BakeTarget") or nt.nodes.new("ShaderNodeTexImage")
    node.name = "BakeTarget"
    node.image = src
    nt.nodes.active = node
    scene.render.bake.target = "IMAGE_TEXTURES"
    select_only(objs)
    t = time.time()
    bpy.ops.object.bake(type="COMBINED")
    dst, over = scaled_byte_image(src, name)
    bpy.data.images.remove(src)
    node.image = dst
    return {"image": name, "seconds": round(time.time() - t, 1), "clipped": round(over, 4)}


def bake_terrain(size=4096):
    terrain = bpy.data.objects["Terrain"]
    return bake_image([terrain], terrain.data.materials[0], size, "TerrainBake")


def bake_rocks(size=1024):
    rocks = bpy.data.objects["Rocks"]
    select_only([rocks])
    with bpy.context.temp_override(active_object=rocks, object=rocks, selected_objects=[rocks]):
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0.01)
        bpy.ops.object.mode_set(mode="OBJECT")
    return bake_image([rocks], rocks.data.materials[0], size, "RocksBake")


def bake_vertex():
    setup()
    objs = [o for o in bpy.data.collections["Bake_Vertex"].objects if o.type == "MESH"]
    for o in objs:
        attrs = o.data.color_attributes
        if "baked" in attrs:
            attrs.remove(attrs["baked"])
        attrs.active_color = attrs.new("baked", "FLOAT_COLOR", "CORNER")
    scene.render.bake.target = "VERTEX_COLORS"
    select_only(objs)
    t = time.time()
    bpy.ops.object.bake(type="COMBINED")
    over = 0.0
    total = 0
    for o in objs:
        data = o.data.color_attributes["baked"].data
        px = np.empty(len(data) * 4, dtype=np.float32)
        data.foreach_get("color", px)
        px = px.reshape(-1, 4)
        px[:, :3] /= BAKE_SCALE
        over += float((px[:, :3] > 1).sum())
        total += px.shape[0] * 3
        px[:, 3] = 1
        data.foreach_set("color", np.clip(px, 0, 1).ravel())
    return {"objects": len(objs), "seconds": round(time.time() - t, 1), "clipped": round(over / max(total, 1), 4)}


def export_materials():
    """Swaps in glTF-friendly materials: the baked texture as base colour, or
    plain white so the baked vertex colours carry everything."""
    for obj_name, image_name in (("Terrain", "TerrainBake"), ("Rocks", "RocksBake")):
        mat = bpy.data.materials.get(obj_name + "_Export") or bpy.data.materials.new(obj_name + "_Export")
        nt = mat.node_tree
        bsdf = nt.nodes["Principled BSDF"]
        tex = nt.nodes.get("Baked") or nt.nodes.new("ShaderNodeTexImage")
        tex.name = "Baked"
        tex.image = bpy.data.images[image_name]
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
        bpy.data.objects[obj_name].data.materials[0] = mat
    plain = bpy.data.materials.get("Foliage_Export") or bpy.data.materials.new("Foliage_Export")
    for o in bpy.data.collections["Bake_Vertex"].objects:
        o.data.color_attributes.active_color = o.data.color_attributes["baked"]
        o.data.materials[0] = plain


def export():
    os.makedirs(OUT_DIR, exist_ok=True)
    export_materials()
    objs = [o for c in ("Bake_Terrain", "Bake_Props", "Bake_Vertex") for o in bpy.data.collections[c].objects]
    select_only(objs)
    path = os.path.join(OUT_DIR, "island.glb")
    with contextlib.redirect_stdout(io.StringIO()):
        _export_gltf(path)
    return {"path": path, "mb": round(os.path.getsize(path) / 1e6, 2)}


def _export_gltf(path):
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_normals=False,
        export_vertex_color="ACTIVE",
        export_all_vertex_colors=False,
        export_image_format="JPEG",
        export_jpeg_quality=88,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=7,
        export_draco_position_quantization=14,
        export_draco_color_quantization=8,
        export_draco_texcoord_quantization=12,
        export_cameras=False,
        export_lights=False,
        export_materials="EXPORT",
    )


def run_all():
    return {
        "terrain": bake_terrain(),
        "rocks": bake_rocks(),
        "vertex": bake_vertex(),
        "export": export(),
    }


if __name__ == "__main__":
    result = run_all()
