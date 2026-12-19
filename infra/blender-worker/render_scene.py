"""Blender-side scene builder. Input is validated JSON, never executable code."""
import json
import math
import sys

import bpy


def arguments():
    values = sys.argv[sys.argv.index("--") + 1:]
    return values


def create_material(data):
    material = bpy.data.materials.new(name=data["name"][:48])
    material.diffuse_color = tuple(data["color"])
    material.use_nodes = True
    principled = material.node_tree.nodes.get("Principled BSDF")
    if principled:
        principled.inputs["Base Color"].default_value = tuple(data["color"])
        principled.inputs["Metallic"].default_value = data["metallic"]
        principled.inputs["Roughness"].default_value = data["roughness"]
    return material


def add_object(item):
    kind = item["type"]
    location = item["location"]
    if kind == "cube":
        bpy.ops.mesh.primitive_cube_add(size=2, location=location)
    elif kind == "sphere":
        bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, location=location)
    elif kind == "cylinder":
        bpy.ops.mesh.primitive_cylinder_add(vertices=48, location=location)
    elif kind == "cone":
        bpy.ops.mesh.primitive_cone_add(vertices=48, location=location)
    elif kind == "torus":
        bpy.ops.mesh.primitive_torus_add(major_segments=48, minor_segments=12, location=location)
    elif kind == "plane":
        bpy.ops.mesh.primitive_plane_add(size=2, location=location)
    else:
        raise ValueError("Unsupported primitive")

    obj = bpy.context.object
    obj.name = item["name"][:48]
    obj.rotation_euler = tuple(math.radians(v) for v in item["rotation"])
    obj.scale = tuple(item["scale"])
    obj.data.materials.append(create_material(item["material"]))
    return obj


def main():
    scene_file, png_file, glb_file, width, height, samples, output_format = arguments()
    data = json.load(open(scene_file, encoding="utf-8"))

    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)

    for item in data["objects"]:
        add_object(item)

    # Predictable studio camera and lighting; users can refine these in the editor.
    bpy.ops.object.camera_add(location=(7, -9, 6))
    camera = bpy.context.object
    camera.name = "XELVYQ Studio Camera"
    direction = -camera.location
    camera.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    camera.data.lens = 50
    bpy.context.scene.camera = camera

    for name, location, energy, size in (
        ("Key", (4, -4, 7), 1400, 5),
        ("Fill", (-5, -2, 3), 850, 4),
        ("Rim", (1, 5, 5), 1100, 3),
    ):
        bpy.ops.object.light_add(type="AREA", location=location)
        light = bpy.context.object
        light.name = "XELVYQ " + name
        light.data.energy = energy
        light.data.shape = "DISK"
        light.data.size = size
        light.rotation_euler = (-light.location).to_track_quat("-Z", "Y").to_euler()

    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE_NEXT"
    scene.render.resolution_x = int(width)
    scene.render.resolution_y = int(height)
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = png_file
    scene.render.film_transparent = False
    scene.world.color = (0.035, 0.035, 0.045)
    scene.view_settings.view_transform = "Standard"
    scene.render.image_settings.color_mode = "RGBA"
    scene.eevee.taa_render_samples = int(samples)

    if output_format in ("png", "both"):
        bpy.ops.render.render(write_still=True)
    if output_format in ("glb", "both"):
        bpy.ops.object.select_all(action="SELECT")
        bpy.ops.export_scene.gltf(filepath=glb_file, export_format="GLB", use_selection=False)


if __name__ == "__main__":
    main()
