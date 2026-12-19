import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector


def arguments():
    if "--" not in sys.argv:
        raise RuntimeError("Expected input and output paths after --")
    values = sys.argv[sys.argv.index("--") + 1 :]
    if len(values) != 2:
        raise RuntimeError("Expected exactly two paths")
    return Path(values[0]), Path(values[1])


def main():
    source, output = arguments()
    bpy.ops.import_scene.gltf(filepath=str(source))

    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE_NEXT"
    scene.render.resolution_x = 1280
    scene.render.resolution_y = 720
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.film_transparent = False
    scene.render.filepath = str(output)
    scene.world.color = (0.025, 0.02, 0.04)

    objects = [obj for obj in scene.objects if obj.type == "MESH"]
    if not objects:
        raise RuntimeError("The GLB contains no mesh objects")

    corners = [obj.matrix_world @ Vector(corner) for obj in objects for corner in obj.bound_box]
    minimum = Vector((min(v.x for v in corners), min(v.y for v in corners), min(v.z for v in corners)))
    maximum = Vector((max(v.x for v in corners), max(v.y for v in corners), max(v.z for v in corners)))
    center = (minimum + maximum) * 0.5
    radius = max((maximum - minimum).length * 0.5, 1.0)

    camera_data = bpy.data.cameras.new("XELVYQ_RenderCamera")
    camera = bpy.data.objects.new("XELVYQ_RenderCamera", camera_data)
    scene.collection.objects.link(camera)
    camera.location = center + Vector((radius * 2.4, -radius * 3.2, radius * 2.0))
    direction = center - camera.location
    camera.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    camera_data.lens = 50
    scene.camera = camera

    def area_light(name, offset, power, size):
        data = bpy.data.lights.new(name, type="AREA")
        data.energy = power
        data.shape = "DISK"
        data.size = size
        light = bpy.data.objects.new(name, data)
        scene.collection.objects.link(light)
        light.location = center + Vector(offset) * radius
        light.rotation_euler = (center - light.location).to_track_quat("-Z", "Y").to_euler()

    area_light("XELVYQ_Key", (2.5, -3.0, 4.0), 1800, radius * 2.0)
    area_light("XELVYQ_Fill", (-3.0, -1.0, 1.5), 900, radius * 2.5)
    area_light("XELVYQ_Rim", (0.5, 3.0, 2.5), 1400, radius * 1.5)

    scene.render.image_settings.color_mode = "RGBA"
    scene.view_settings.view_transform = "AgX"
    bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    main()
