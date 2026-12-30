import bpy
import math
import os
from mathutils import Vector

OUT_DIR = "/home/antigravity/Johnee-cpu/Sah/client/public/assets/blender/velvet"
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def setup_cycles(samples=24, res_x=480, res_y=1200):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_denoising = False
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.025
    scene.cycles.max_bounces = 4
    scene.cycles.diffuse_bounces = 2
    scene.cycles.glossy_bounces = 2
    scene.render.resolution_x = res_x
    scene.render.resolution_y = res_y
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = False
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.view_settings.view_transform = (
        "AgX"
        if "AgX" in [i.identifier for i in scene.view_settings.bl_rna.properties["view_transform"].enum_items]
        else "Filmic"
    )
    try:
        scene.view_settings.look = "Medium Contrast"
    except Exception:
        pass


def make_velvet_material(name, base_dark, base_mid, sheen_tint):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    # Authentic Blender 4.0 microfiber velvet sheen + matte plush roughness
    bsdf.inputs["Roughness"].default_value = 0.86
    if "Sheen Weight" in bsdf.inputs:
        bsdf.inputs["Sheen Weight"].default_value = 1.0
        bsdf.inputs["Sheen Roughness"].default_value = 0.34
        if "Sheen Tint" in bsdf.inputs:
            bsdf.inputs["Sheen Tint"].default_value = (*sheen_tint, 1.0)
    elif "Sheen" in bsdf.inputs:
        bsdf.inputs["Sheen"].default_value = 1.0
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.18

    tc = nt.nodes.new("ShaderNodeTexCoord")

    # 1) Broad organic brushed-velvet nap clouds (characteristic light/dark plush shading)
    nap_noise = nt.nodes.new("ShaderNodeTexNoise")
    nap_noise.inputs["Scale"].default_value = 2.6
    nap_noise.inputs["Detail"].default_value = 6.0
    nap_noise.inputs["Roughness"].default_value = 0.58
    nap_noise.inputs["Distortion"].default_value = 0.75
    nt.links.new(tc.outputs["Object"], nap_noise.inputs["Vector"])

    # 2) Fine woven velvet micro-pile grain
    mp_fine = nt.nodes.new("ShaderNodeMapping")
    mp_fine.inputs["Scale"].default_value = (1.0, 1.35, 1.0)
    nt.links.new(tc.outputs["Object"], mp_fine.inputs["Vector"])

    pile_noise = nt.nodes.new("ShaderNodeTexNoise")
    pile_noise.inputs["Scale"].default_value = 190.0
    pile_noise.inputs["Detail"].default_value = 12.0
    pile_noise.inputs["Roughness"].default_value = 0.75
    nt.links.new(mp_fine.outputs["Vector"], pile_noise.inputs["Vector"])

    # Blend broad plush nap + fine velvet fiber
    mix_tex = nt.nodes.new("ShaderNodeMix")
    mix_tex.data_type = "FLOAT"
    mix_tex.inputs["Factor"].default_value = 0.28
    nt.links.new(nap_noise.outputs["Fac"], mix_tex.inputs["A"])
    nt.links.new(pile_noise.outputs["Fac"], mix_tex.inputs["B"])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.22
    ramp.color_ramp.elements[0].color = (*base_dark, 1.0)
    ramp.color_ramp.elements[1].position = 0.80
    ramp.color_ramp.elements[1].color = (*base_mid, 1.0)
    nt.links.new(mix_tex.outputs["Result"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

    # Micro-pile + soft brushed nap normal bump so grazing studio lights create plush glow
    bump_fine = nt.nodes.new("ShaderNodeBump")
    bump_fine.inputs["Strength"].default_value = 0.22
    bump_fine.inputs["Distance"].default_value = 0.008
    nt.links.new(pile_noise.outputs["Fac"], bump_fine.inputs["Height"])

    bump_nap = nt.nodes.new("ShaderNodeBump")
    bump_nap.inputs["Strength"].default_value = 0.14
    bump_nap.inputs["Distance"].default_value = 0.04
    nt.links.new(nap_noise.outputs["Fac"], bump_nap.inputs["Height"])
    nt.links.new(bump_fine.outputs["Normal"], bump_nap.inputs["Normal"])
    nt.links.new(bump_nap.outputs["Normal"], bsdf.inputs["Normal"])

    return mat


def render_velvet_sidebars():
    clear_scene()
    setup_cycles(samples=24, res_x=480, res_y=1200)

    world = bpy.data.worlds.new("VelvetWorld")
    bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.04, 0.03, 0.025, 1.0)
        bg.inputs[1].default_value = 0.35

    # Camera framing a tall 2:5 velvet drape panel
    cam_data = bpy.data.cameras.new("VelvetCam")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = 10.0
    cam_obj = bpy.data.objects.new("VelvetCam", cam_data)
    bpy.context.scene.collection.objects.link(cam_obj)
    cam_obj.location = (0.0, 0.0, 8.0)
    bpy.context.scene.camera = cam_obj

    # Gently undulating subdivided velvet panel so Sheen catches a subtle soft glow
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=24, y_subdivisions=60, size=10.4, location=(0.0, 0.0, 0.0))
    panel = bpy.context.active_object
    panel.scale = (0.46, 1.02, 1.0)
    bpy.ops.object.transform_apply(scale=True)
    for v in panel.data.vertices:
        # Ultra-subtle luxury upholstered cushion curve (slightly raised center, softly tucked edges)
        nx = v.co.x / 2.2
        ny = v.co.y / 5.2
        v.co.z = 0.14 * math.exp(-(nx * nx * 0.9 + ny * ny * 0.45)) + 0.015 * math.sin(v.co.y * 1.1 + v.co.x * 0.7)
    for p in panel.data.polygons:
        p.use_smooth = True

    def add_light(name, loc, target, energy, size, color):
        ld = bpy.data.lights.new(name, type="AREA")
        ld.energy = energy
        ld.size = size
        ld.color = color
        obj = bpy.data.objects.new(name, ld)
        bpy.context.scene.collection.objects.link(obj)
        obj.location = loc
        obj.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()

    # Soft warm golden-amber glow centered around the upper/mid menu area
    add_light("VelvetGlowCenter", (0.2, 1.2, 4.6), (0.0, 0.8, 0.0), 340, 4.2, (1.0, 0.88, 0.68))
    # Subtle brass edge graze along the right menu divider so the velvet glows softly near the border
    add_light("VelvetRightRim", (4.4, 0.0, 2.2), (0.0, 0.0, 0.0), 210, 5.5, (1.0, 0.84, 0.56))
    # Soft bottom warm fill so the footer stays rich rather than pure black
    add_light("VelvetLowFill", (-2.0, -3.5, 4.8), (0.0, -2.5, 0.0), 115, 4.5, (0.98, 0.86, 0.70))

    # Theme-matched plush velvet palettes: (base_dark, base_mid, sheen_tint)
    VELVET_THEMES = {
        "walnut":   ((0.032, 0.014, 0.008), (0.095, 0.044, 0.022), (0.95, 0.76, 0.48)),
        "oak":      ((0.095, 0.048, 0.016), (0.23, 0.125, 0.045),  (1.00, 0.84, 0.56)),
        "maple":    ((0.46, 0.35, 0.23),    (0.66, 0.54, 0.38),    (1.00, 0.94, 0.82)),
        "ebony":    ((0.012, 0.011, 0.012), (0.048, 0.045, 0.044), (0.88, 0.78, 0.58)),
        "mahogany": ((0.065, 0.010, 0.012), (0.185, 0.032, 0.028), (1.00, 0.72, 0.56)),
    }

    for tid, (c_dark, c_mid, c_sheen) in VELVET_THEMES.items():
        mat = make_velvet_material(f"velvet_{tid}", c_dark, c_mid, c_sheen)
        panel.data.materials.clear()
        panel.data.materials.append(mat)
        bpy.context.scene.render.filepath = os.path.join(OUT_DIR, f"{tid}.png")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    print("[Blender] Rendering plush velvet sidebar textures...")
    render_velvet_sidebars()
    print("[Blender] Done!")
