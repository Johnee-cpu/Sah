import bpy
import bmesh
import math
import os
from mathutils import Vector

OUT_DIR = "/home/antigravity/Johnee-cpu/Sah/client/public/assets/blender"
PIECES_DIR = os.path.join(OUT_DIR, "pieces")
BOARDS_DIR = os.path.join(OUT_DIR, "boards")
WOODS_DIR = os.path.join(OUT_DIR, "woods")

for d in (PIECES_DIR, BOARDS_DIR, WOODS_DIR):
    os.makedirs(d, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def setup_cycles(samples=48, res_x=256, res_y=256, transparent=True):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_denoising = False
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.03
    scene.cycles.max_bounces = 6
    scene.cycles.diffuse_bounces = 3
    scene.cycles.glossy_bounces = 3
    scene.cycles.transmission_bounces = 2
    scene.cycles.transparent_max_bounces = 4
    scene.render.resolution_x = res_x
    scene.render.resolution_y = res_y
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = transparent
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA" if transparent else "RGB"
    scene.view_settings.view_transform = "AgX" if "AgX" in [i.identifier for i in scene.view_settings.bl_rna.properties["view_transform"].enum_items] else "Filmic"
    try:
        scene.view_settings.look = "Medium High Contrast"
    except Exception:
        pass


def make_studio_lighting():
    # World ambient
    world = bpy.data.worlds.new("StudioWorld")
    bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.08, 0.06, 0.045, 1.0)
        bg.inputs[1].default_value = 0.65

    def add_area_light(name, loc, rot_deg, energy, size, color):
        ld = bpy.data.lights.new(name=name, type="AREA")
        ld.energy = energy
        ld.size = size
        ld.color = color
        obj = bpy.data.objects.new(name, ld)
        bpy.context.scene.collection.objects.link(obj)
        obj.location = loc
        obj.rotation_euler = tuple(math.radians(a) for a in rot_deg)
        return obj

    # Warm overhead key light (top-left front) for glossy lacquer highlights
    add_area_light("KeyLight", (-2.6, -2.4, 4.4), (36, 0, -42), 260, 2.2, (1.0, 0.94, 0.84))
    # Soft fill light (right side)
    add_area_light("FillLight", (3.2, -1.6, 2.8), (52, 0, 58), 110, 3.0, (0.88, 0.92, 1.0))
    # Warm brass rim light (back-top) to separate dark ebony/walnut pieces
    add_area_light("RimLight", (0.6, 3.2, 3.4), (128, 0, 12), 210, 2.6, (1.0, 0.86, 0.64))
    # Crisp specular accent light
    add_area_light("SpecLight", (-1.1, -1.8, 5.2), (20, 0, -24), 95, 0.7, (1.0, 0.98, 0.92))


def make_piece_material(name, color_a, color_b, roughness=0.16, coat=0.85, metallic=0.0, wood_grain=True):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
        bsdf.inputs["Coat Roughness"].default_value = 0.06
    elif "Clearcoat" in bsdf.inputs:
        bsdf.inputs["Clearcoat"].default_value = coat
        bsdf.inputs["Clearcoat Roughness"].default_value = 0.06

    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.65

    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (10.0, 10.0, 1.4)
    nt.links.new(tex_coord.outputs["Object"], mapping.inputs["Vector"])

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 9.0 if wood_grain else 16.0
    noise.inputs["Detail"].default_value = 6.0
    noise.inputs["Distortion"].default_value = 0.8 if wood_grain else 0.25
    nt.links.new(mapping.outputs["Vector"], noise.inputs["Vector"])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.30
    ramp.color_ramp.elements[0].color = (*color_a, 1.0)
    ramp.color_ramp.elements[1].position = 0.72
    ramp.color_ramp.elements[1].color = (*color_b, 1.0)
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.02 if wood_grain else 0.008
    bump.inputs["Distance"].default_value = 0.008
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    return mat


def create_lathe_mesh(name, profile, segments=48):
    """profile: list of (radius, z) tuples from bottom to top."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    rings = []
    for r, z in profile:
        if r < 1e-4:
            v = bm.verts.new((0.0, 0.0, z))
            rings.append([v])
        else:
            ring = []
            for i in range(segments):
                ang = 2.0 * math.pi * i / segments
                ring.append(bm.verts.new((r * math.cos(ang), r * math.sin(ang), z)))
            rings.append(ring)

    # Bottom cap
    if len(rings[0]) > 1:
        bm.faces.new(list(reversed(rings[0])))

    for r_idx in range(len(rings) - 1):
        a = rings[r_idx]
        b = rings[r_idx + 1]
        if len(a) == 1 and len(b) > 1:
            for i in range(segments):
                ni = (i + 1) % segments
                bm.faces.new((a[0], b[i], b[ni]))
        elif len(a) > 1 and len(b) == 1:
            for i in range(segments):
                ni = (i + 1) % segments
                bm.faces.new((a[i], a[ni], b[0]))
        elif len(a) > 1 and len(b) > 1:
            for i in range(segments):
                ni = (i + 1) % segments
                bm.faces.new((a[i], a[ni], b[ni], b[i]))

    if len(rings[-1]) > 1:
        bm.faces.new(rings[-1])

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    for p in mesh.polygons:
        p.use_smooth = True
    return obj


def add_subsurf(obj, levels=2):
    mod = obj.modifiers.new("Subsurf", "SUBSURF")
    mod.levels = levels
    mod.render_levels = levels


def join_objects(objs, name):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    res = bpy.context.view_layer.objects.active
    res.name = name
    for p in res.data.polygons:
        p.use_smooth = True
    return res


def build_pawn():
    profile = [
        (0.46, 0.00), (0.48, 0.05), (0.45, 0.12), (0.37, 0.20),
        (0.39, 0.25), (0.31, 0.31), (0.24, 0.44), (0.18, 0.68),
        (0.15, 0.88), (0.27, 0.94), (0.27, 1.00), (0.17, 1.05),
        (0.24, 1.15), (0.29, 1.28), (0.26, 1.41), (0.18, 1.50),
        (0.08, 1.55), (0.00, 1.57),
    ]
    obj = create_lathe_mesh("Pawn", profile)
    add_subsurf(obj, 1)
    return obj


def build_rook():
    profile = [
        (0.52, 0.00), (0.54, 0.06), (0.50, 0.14), (0.42, 0.23),
        (0.44, 0.29), (0.35, 0.36), (0.30, 0.52), (0.26, 0.95),
        (0.25, 1.18), (0.33, 1.25), (0.39, 1.33), (0.39, 1.52),
        (0.28, 1.52), (0.28, 1.38), (0.00, 1.38),
    ]
    base = create_lathe_mesh("RookBase", profile)
    parts = [base]
    # 6 battlements (merlons)
    for i in range(6):
        ang = math.radians(i * 60 + 15)
        bpy.ops.mesh.primitive_cube_add(size=1.0)
        m = bpy.context.active_object
        m.scale = (0.13, 0.16, 0.20)
        m.location = (0.33 * math.cos(ang), 0.33 * math.sin(ang), 1.59)
        m.rotation_euler = (0, 0, ang)
        bev = m.modifiers.new("Bevel", "BEVEL")
        bev.width = 0.025
        bev.segments = 2
        bpy.ops.object.modifier_apply(modifier="Bevel")
        parts.append(m)
    return join_objects(parts, "Rook")


def build_bishop():
    profile = [
        (0.52, 0.00), (0.54, 0.06), (0.50, 0.14), (0.41, 0.23),
        (0.43, 0.29), (0.33, 0.36), (0.26, 0.56), (0.20, 0.96),
        (0.18, 1.15), (0.31, 1.22), (0.31, 1.29), (0.20, 1.35),
        (0.29, 1.48), (0.32, 1.66), (0.26, 1.85), (0.14, 1.98),
        (0.06, 2.04), (0.10, 2.11), (0.09, 2.18), (0.00, 2.22),
    ]
    obj = create_lathe_mesh("Bishop", profile)
    # Carve diagonal mitre slot using boolean
    bpy.ops.mesh.primitive_cube_add(size=1.0)
    cutter = bpy.context.active_object
    cutter.scale = (0.45, 0.06, 0.32)
    cutter.location = (0.14, 0.0, 1.74)
    cutter.rotation_euler = (0, math.radians(-38), 0)
    bool_mod = obj.modifiers.new("Slot", "BOOLEAN")
    bool_mod.operation = "DIFFERENCE"
    bool_mod.object = cutter
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier="Slot")
    bpy.data.objects.remove(cutter, do_unlink=True)
    return obj


def build_knight():
    # Turned Staunton pedestal
    profile = [
        (0.52, 0.00), (0.54, 0.06), (0.50, 0.14), (0.42, 0.23),
        (0.44, 0.29), (0.35, 0.36), (0.33, 0.48), (0.00, 0.48),
    ]
    base = create_lathe_mesh("KnightBase", profile)
    parts = [base]

    # Sculpted 3D horse neck, chest, head, snout, mane & ears using smooth metaball-like sculpted primitives
    blobs = [
        # Chest & lower neck
        ((0.02, 0.0, 0.66), (0.29, 0.24, 0.28), (0, 8, 0)),
        ((0.06, 0.0, 0.94), (0.26, 0.21, 0.30), (0, 14, 0)),
        ((0.05, 0.0, 1.24), (0.24, 0.19, 0.28), (0, 6, 0)),
        # Head crown & cheek
        ((-0.02, 0.0, 1.50), (0.26, 0.18, 0.22), (0, -18, 0)),
        # Muzzle & snout facing left (-X)
        ((-0.24, 0.0, 1.42), (0.24, 0.13, 0.15), (0, -28, 0)),
        ((-0.38, 0.0, 1.32), (0.14, 0.10, 0.11), (0, -30, 0)),
        # Arched mane along back (+X)
        ((0.20, 0.0, 1.38), (0.12, 0.10, 0.24), (0, -14, 0)),
        ((0.24, 0.0, 1.08), (0.11, 0.09, 0.26), (0, 4, 0)),
        ((0.21, 0.0, 0.78), (0.11, 0.09, 0.22), (0, 16, 0)),
    ]
    for loc, sc, rot in blobs:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, radius=1.0, location=loc)
        s = bpy.context.active_object
        s.scale = sc
        s.rotation_euler = tuple(math.radians(a) for a in rot)
        parts.append(s)

    # Two sculpted ears
    for y_off in (-0.09, 0.09):
        bpy.ops.mesh.primitive_cone_add(vertices=16, radius1=0.07, radius2=0.015, depth=0.24, location=(0.04, y_off, 1.74))
        ear = bpy.context.active_object
        ear.rotation_euler = (math.radians(y_off * 120), math.radians(-12), 0)
        parts.append(ear)

    knight = join_objects(parts, "Knight")
    # Remesh slightly so neck/head/snout blend into one cohesive carved piece!
    rm = knight.modifiers.new("Remesh", "REMESH")
    rm.mode = "VOXEL"
    rm.voxel_size = 0.028
    rm.use_smooth_shade = True
    bpy.context.view_layer.objects.active = knight
    bpy.ops.object.modifier_apply(modifier="Remesh")
    sm = knight.modifiers.new("Smooth", "SMOOTH")
    sm.factor = 0.5
    sm.iterations = 4
    bpy.ops.object.modifier_apply(modifier="Smooth")
    return knight


def build_queen():
    profile = [
        (0.56, 0.00), (0.58, 0.06), (0.54, 0.15), (0.44, 0.25),
        (0.46, 0.31), (0.35, 0.39), (0.28, 0.62), (0.22, 1.12),
        (0.20, 1.38), (0.35, 1.46), (0.35, 1.54), (0.24, 1.60),
        (0.32, 1.76), (0.40, 1.98), (0.32, 2.02), (0.25, 1.92),
        (0.18, 2.08), (0.09, 2.18), (0.11, 2.26), (0.00, 2.32),
    ]
    base = create_lathe_mesh("QueenBase", profile)
    parts = [base]
    # 8 crown pearls around the coronet
    for i in range(8):
        ang = math.radians(i * 45)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=12, radius=0.065, location=(0.37 * math.cos(ang), 0.37 * math.sin(ang), 2.06))
        parts.append(bpy.context.active_object)
    return join_objects(parts, "Queen")


def build_king():
    profile = [
        (0.58, 0.00), (0.60, 0.07), (0.56, 0.16), (0.46, 0.26),
        (0.48, 0.33), (0.37, 0.41), (0.30, 0.66), (0.24, 1.22),
        (0.22, 1.48), (0.38, 1.56), (0.38, 1.65), (0.25, 1.72),
        (0.36, 1.92), (0.38, 2.08), (0.28, 2.18), (0.12, 2.24),
        (0.00, 2.26),
    ]
    base = create_lathe_mesh("KingBase", profile)
    parts = [base]
    # Cross finial
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.0, 2.46))
    vbar = bpy.context.active_object
    vbar.scale = (0.11, 0.095, 0.38)
    bev1 = vbar.modifiers.new("Bevel", "BEVEL")
    bev1.width = 0.02
    bev1.segments = 2
    bpy.ops.object.modifier_apply(modifier="Bevel")
    parts.append(vbar)

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.0, 2.50))
    hbar = bpy.context.active_object
    hbar.scale = (0.32, 0.082, 0.11)
    bev2 = hbar.modifiers.new("Bevel", "BEVEL")
    bev2.width = 0.02
    bev2.segments = 2
    bpy.ops.object.modifier_apply(modifier="Bevel")
    parts.append(hbar)
    return join_objects(parts, "King")


def build_minimal_disc(height_scale=1.0, ring_count=1):
    profile = [
        (0.56, 0.00), (0.58, 0.06), (0.58, 0.24 * height_scale),
        (0.52, 0.30 * height_scale), (0.44, 0.30 * height_scale),
        (0.42, 0.26 * height_scale), (0.00, 0.26 * height_scale),
    ]
    obj = create_lathe_mesh("MinimalDisc", profile)
    add_subsurf(obj, 1)
    return obj


def setup_piece_camera():
    cam_data = bpy.data.cameras.new("PieceCam")
    cam_data.lens = 68
    cam_obj = bpy.data.objects.new("PieceCam", cam_data)
    bpy.context.scene.collection.objects.link(cam_obj)
    # Studio elevated front-top angle (~26 deg tilt) showing 3D volume, collars, and base
    cam_obj.location = (0.0, -5.2, 2.75)
    direction = Vector((0.0, 0.0, 1.05)) - cam_obj.location
    cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cam_obj
    return cam_obj


def add_shadow_catcher():
    bpy.ops.mesh.primitive_plane_add(size=8.0, location=(0.0, 0.0, 0.0))
    plane = bpy.context.active_object
    plane.name = "ShadowCatcher"
    plane.is_shadow_catcher = True
    return plane


def render_all_piece_sets():
    clear_scene()
    setup_cycles(samples=32, res_x=256, res_y=256, transparent=True)
    make_studio_lighting()
    cam = setup_piece_camera()

    # Build the 6 Staunton 3D meshes once
    meshes = {
        "p": build_pawn(),
        "r": build_rook(),
        "n": build_knight(),
        "b": build_bishop(),
        "q": build_queen(),
        "k": build_king(),
    }
    for o in meshes.values():
        o.hide_render = True
        o.hide_viewport = True

    # Piece set material specs: (white_a, white_b, w_rough, w_coat, w_metal, black_a, black_b, b_rough, b_coat, b_metal, grain)
    PIECE_SETS = {
        "staunton": (
            (0.92, 0.80, 0.56), (0.76, 0.60, 0.36), 0.16, 0.90, 0.0,
            (0.14, 0.06, 0.03), (0.05, 0.02, 0.01), 0.14, 0.95, 0.0, True
        ),
        "ivory-ebony": (
            (0.98, 0.93, 0.80), (0.86, 0.77, 0.60), 0.11, 1.00, 0.0,
            (0.05, 0.04, 0.035), (0.015, 0.012, 0.01), 0.10, 1.00, 0.05, False
        ),
        "merida": (
            (0.98, 0.96, 0.90), (0.88, 0.84, 0.75), 0.14, 0.85, 0.0,
            (0.04, 0.05, 0.07), (0.012, 0.015, 0.022), 0.14, 0.90, 0.05, False
        ),
        "modern": (
            (0.90, 0.85, 0.76), (0.72, 0.66, 0.56), 0.22, 0.70, 0.35,
            (0.14, 0.16, 0.20), (0.06, 0.07, 0.10), 0.20, 0.80, 0.45, False
        ),
        "classic": (
            (0.95, 0.86, 0.70), (0.82, 0.69, 0.50), 0.15, 0.90, 0.0,
            (0.28, 0.05, 0.035), (0.11, 0.018, 0.012), 0.13, 0.95, 0.0, True
        ),
    }

    # Camera framing targets per piece height so every piece fills the square nicely
    cam_targets = {
        "p": (0.78, 5.0, 2.4),
        "r": (0.86, 5.2, 2.5),
        "n": (0.94, 5.3, 2.6),
        "b": (1.06, 5.6, 2.75),
        "q": (1.14, 5.8, 2.85),
        "k": (1.26, 6.1, 3.0),
    }

    for set_id, spec in PIECE_SETS.items():
        set_dir = os.path.join(PIECES_DIR, set_id)
        os.makedirs(set_dir, exist_ok=True)
        w_mat = make_piece_material(f"{set_id}_w", spec[0], spec[1], spec[2], spec[3], spec[4], spec[10])
        b_mat = make_piece_material(f"{set_id}_b", spec[5], spec[6], spec[7], spec[8], spec[9], spec[10])

        for ptype, obj in meshes.items():
            tz, cy, cz = cam_targets[ptype]
            cam.location = (0.0, -cy, cz)
            cam.rotation_euler = (Vector((0.0, 0.0, tz)) - cam.location).to_track_quat("-Z", "Y").to_euler()
            obj.hide_render = False
            obj.hide_viewport = False

            for color_code, mat in (("w", w_mat), ("b", b_mat)):
                obj.data.materials.clear()
                obj.data.materials.append(mat)
                out_path = os.path.join(set_dir, f"{color_code}{ptype}.png")
                bpy.context.scene.render.filepath = out_path
                bpy.ops.render.render(write_still=True)

            obj.hide_render = True
            obj.hide_viewport = True


def make_wood_plane_material(name, col_light, col_dark, scale_x=14.0, scale_y=2.2, roughness=0.28, coat=0.55):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    bsdf.inputs["Roughness"].default_value = roughness
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
        bsdf.inputs["Coat Roughness"].default_value = 0.14
    elif "Clearcoat" in bsdf.inputs:
        bsdf.inputs["Clearcoat"].default_value = coat
        bsdf.inputs["Clearcoat Roughness"].default_value = 0.14

    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (scale_x, scale_y, 1.0)
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])

    wave = nt.nodes.new("ShaderNodeTexWave")
    wave.wave_type = "BANDS"
    wave.bands_direction = "X"
    wave.wave_profile = "SIN"
    wave.inputs["Scale"].default_value = 2.6
    wave.inputs["Distortion"].default_value = 7.5
    wave.inputs["Detail"].default_value = 6.0
    wave.inputs["Detail Scale"].default_value = 1.8
    nt.links.new(mp.outputs["Vector"], wave.inputs["Vector"])

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 24.0
    noise.inputs["Detail"].default_value = 10.0
    noise.inputs["Roughness"].default_value = 0.65
    nt.links.new(mp.outputs["Vector"], noise.inputs["Vector"])

    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "FLOAT"
    mix.inputs["Factor"].default_value = 0.32
    nt.links.new(wave.outputs["Fac"], mix.inputs["A"])
    nt.links.new(noise.outputs["Fac"], mix.inputs["B"])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.18
    ramp.color_ramp.elements[0].color = (*col_dark, 1.0)
    ramp.color_ramp.elements[1].position = 0.84
    ramp.color_ramp.elements[1].color = (*col_light, 1.0)
    nt.links.new(mix.outputs["Result"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.08
    bump.inputs["Distance"].default_value = 0.012
    nt.links.new(mix.outputs["Result"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    return mat


def render_boards_and_woods():
    # 1) Render 5 Wood Theme Backdrops (organic vertical woodgrain with warm studio lighting)
    WOOD_THEMES = {
        "walnut": ((0.16, 0.085, 0.045), (0.055, 0.025, 0.012)),
        "oak": ((0.40, 0.23, 0.09), (0.19, 0.10, 0.035)),
        "maple": ((0.76, 0.62, 0.44), (0.56, 0.42, 0.26)),
        "ebony": ((0.065, 0.058, 0.052), (0.018, 0.016, 0.015)),
        "mahogany": ((0.27, 0.065, 0.045), (0.11, 0.022, 0.015)),
    }

    clear_scene()
    setup_cycles(samples=16, res_x=768, res_y=768, transparent=False)

    world = bpy.data.worlds.new("WoodWorld")
    bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.14, 0.11, 0.085, 1.0)
        bg.inputs[1].default_value = 0.75

    # Angled warm studio key light (prevents overhead mirror glare on flat wood)
    ld = bpy.data.lights.new("WoodSpot", type="AREA")
    ld.energy = 850
    ld.size = 5.5
    ld.color = (1.0, 0.94, 0.84)
    lobj = bpy.data.objects.new("WoodSpot", ld)
    bpy.context.scene.collection.objects.link(lobj)
    lobj.location = (-5.5, 4.5, 8.0)
    lobj.rotation_euler = (Vector((0, 0, 0)) - lobj.location).to_track_quat("-Z", "Y").to_euler()

    cam_data = bpy.data.cameras.new("OrthoCam")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = 8.0
    cam_obj = bpy.data.objects.new("OrthoCam", cam_data)
    bpy.context.scene.collection.objects.link(cam_obj)
    cam_obj.location = (0.0, 0.0, 10.0)
    bpy.context.scene.camera = cam_obj

    bpy.ops.mesh.primitive_plane_add(size=8.2, location=(0.0, 0.0, 0.0))
    plane = bpy.context.active_object

    for wid, (c_light, c_dark) in WOOD_THEMES.items():
        mat = make_wood_plane_material(f"wood_bg_{wid}", c_light, c_dark, scale_x=4.5, scale_y=0.75, roughness=0.45, coat=0.22)
        plane.data.materials.clear()
        plane.data.materials.append(mat)
        bpy.context.scene.render.filepath = os.path.join(WOODS_DIR, f"{wid}.png")
        bpy.ops.render.render(write_still=True)

    # 2) Render 8 complete 8x8 3D beveled woodgrain chessboards
    bpy.data.objects.remove(plane, do_unlink=True)

    # Create 64 individual beveled 3D squares with alternating grain orientation
    light_squares = []
    dark_squares = []
    sq_size = 1.0
    gap = 0.012
    for r in range(8):
        for f in range(8):
            x = (f - 3.5) * sq_size
            y = (r - 3.5) * sq_size
            bpy.ops.mesh.primitive_cube_add(size=1.0, location=(x, y, 0.0))
            sq = bpy.context.active_object
            sq.scale = (sq_size - gap, sq_size - gap, 0.08)
            bev = sq.modifiers.new("Bevel", "BEVEL")
            bev.width = 0.015
            bev.segments = 2
            bpy.ops.object.modifier_apply(modifier="Bevel")
            # Rotate dark squares 90 degrees so woodgrain crosses naturally like inlaid marquetry
            if (r + f) % 2 == 1:
                sq.rotation_euler = (0, 0, math.radians(90))
                dark_squares.append(sq)
            else:
                light_squares.append(sq)

    # Dark recessed backing underneath grout seams
    bpy.ops.mesh.primitive_plane_add(size=8.2, location=(0.0, 0.0, -0.045))
    backing = bpy.context.active_object
    bmat = bpy.data.materials.new("GroutMat")
    bmat.use_nodes = True
    bmat.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.04, 0.025, 0.015, 1.0)
    backing.data.materials.append(bmat)

    # Add a subtle specular raking light for beveled square sheen
    ld2 = bpy.data.lights.new("BoardRake", type="AREA")
    ld2.energy = 260
    ld2.size = 4.0
    ld2.color = (1.0, 0.96, 0.88)
    lobj2 = bpy.data.objects.new("BoardRake", ld2)
    bpy.context.scene.collection.objects.link(lobj2)
    lobj2.location = (-3.5, 3.5, 5.5)
    lobj2.rotation_euler = (Vector((0, 0, 0)) - lobj2.location).to_track_quat("-Z", "Y").to_euler()

    # Board palette specs: (light_a, light_b, dark_a, dark_b)
    BOARD_PALETTES = {
        "walnut": ((0.90, 0.80, 0.64), (0.74, 0.61, 0.43), (0.36, 0.19, 0.09), (0.20, 0.095, 0.04)),
        "oak": ((0.95, 0.88, 0.75), (0.82, 0.71, 0.54), (0.56, 0.34, 0.14), (0.36, 0.19, 0.07)),
        "maple": ((0.97, 0.92, 0.83), (0.88, 0.80, 0.67), (0.64, 0.44, 0.24), (0.45, 0.28, 0.13)),
        "ebony": ((0.90, 0.84, 0.72), (0.76, 0.68, 0.54), (0.14, 0.125, 0.115), (0.06, 0.052, 0.048)),
        "mahogany": ((0.93, 0.85, 0.72), (0.80, 0.69, 0.54), (0.38, 0.09, 0.06), (0.20, 0.038, 0.025)),
        "emerald": ((0.91, 0.89, 0.80), (0.80, 0.77, 0.66), (0.14, 0.34, 0.22), (0.07, 0.20, 0.12)),
        "slate": ((0.84, 0.87, 0.90), (0.70, 0.74, 0.79), (0.20, 0.25, 0.33), (0.10, 0.14, 0.20)),
        "ice": ((0.90, 0.95, 0.98), (0.78, 0.86, 0.92), (0.26, 0.44, 0.58), (0.15, 0.29, 0.42)),
    }

    cam_data.ortho_scale = 8.0
    for pid, (la, lb, da, db) in BOARD_PALETTES.items():
        l_mat = make_wood_plane_material(f"sq_l_{pid}", la, lb, scale_x=3.5, scale_y=0.7, roughness=0.26, coat=0.65)
        d_mat = make_wood_plane_material(f"sq_d_{pid}", da, db, scale_x=3.5, scale_y=0.7, roughness=0.24, coat=0.72)
        for s in light_squares:
            s.data.materials.clear()
            s.data.materials.append(l_mat)
        for s in dark_squares:
            s.data.materials.clear()
            s.data.materials.append(d_mat)
        bpy.context.scene.render.filepath = os.path.join(BOARDS_DIR, f"{pid}.png")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    print("[Blender] Rendering 3D chess piece sets...")
    render_all_piece_sets()
    print("[Blender] Rendering 3D wood backdrops and 8x8 boards...")
    render_boards_and_woods()
    print("[Blender] All assets rendered successfully!")
