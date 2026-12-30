import bpy, json, sys, math, os, time
from mathutils import Vector
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
shot, glb_dir, out, scale = argv[0], argv[1], argv[2], float(argv[3]) if len(argv) > 3 else 0.5
samples = int(argv[4]) if len(argv) > 4 else 48
bpy.ops.wm.read_factory_settings(use_empty=True)
meta = json.load(open(f'{glb_dir}/{shot}.json'))
bpy.ops.import_scene.gltf(filepath=f'{glb_dir}/{shot}.glb')
sc = bpy.context.scene
cams = [o for o in sc.objects if o.type == 'CAMERA']; sc.camera = cams[-1]
cam = sc.camera.data; cam.sensor_fit = 'VERTICAL'; cam.angle_y = math.radians(meta['cam']['fov'])
sc.render.resolution_x, sc.render.resolution_y = int(1080 * scale), int(1920 * scale)
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = samples; sc.cycles.use_denoising = True
sc.cycles.max_bounces = 6; sc.cycles.diffuse_bounces = 3; sc.cycles.glossy_bounces = 3; sc.cycles.transmission_bounces = 4; sc.cycles.volume_bounces = 1
sc.cycles.use_adaptive_sampling = True; sc.cycles.caustics_reflective = False; sc.cycles.caustics_refractive = False; sc.cycles.blur_glossy = 1.0
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = P.get('look', 'AgX - Punchy') if False else 'AgX - Punchy'
sc.render.threads_mode = 'AUTO'
# per-shot setup
P = json.load(open(os.path.join(os.path.dirname(__file__), 'shots.json'))).get(shot, {})
for o in sc.objects:
    if o.type == 'LIGHT':
        L = o.data; k = P.get('light_' + L.type.lower(), P.get('light', 500.0 if L.type != 'SUN' else 900.0)); L.energy *= k
        if L.type in ('POINT', 'SPOT'): L.shadow_soft_size = P.get('soft', 0.05)
        if L.type == 'SUN': L.angle = math.radians(P.get('sun_angle', 1.5))
w = bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True; nt = w.node_tree; bg = nt.nodes['Background']
bg.inputs[0].default_value = (*P.get('world', [0.02, 0.025, 0.035]), 1); bg.inputs[1].default_value = P.get('world_str', 1.0)
if P.get('sky'):
    sk = nt.nodes.new('ShaderNodeTexSky'); sk.sky_type = 'MULTIPLE_SCATTERING' if hasattr(sk, 'sky_type') else sk.sky_type
    try: sk.sky_type = P['sky'].get('type', sk.sky_type)
    except Exception: pass
    sk.sun_elevation = math.radians(P['sky']['elev']); sk.sun_rotation = math.radians(P['sky']['rot']); sk.altitude = 0
    nt.links.new(sk.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = P['sky'].get('str', 0.3)
if P.get('fog'):
    F = P['fog']; bpy.ops.mesh.primitive_cube_add(size=1); box = bpy.context.active_object; box.name = 'FogBox'
    box.scale = F.get('size', [60, 60, 30]); box.location = F.get('center', list(sc.camera.location))
    fm = bpy.data.materials.new('Fog'); fm.use_nodes = True; fn = fm.node_tree; [fn.nodes.remove(n) for n in list(fn.nodes) if n.type == 'BSDF_PRINCIPLED']
    vol = fn.nodes.new('ShaderNodeVolumePrincipled'); vol.inputs['Density'].default_value = F['density']; vol.inputs['Color'].default_value = (*F.get('color', [1, 1, 1]), 1)
    vol.inputs['Anisotropy'].default_value = F.get('aniso', 0.5); fn.links.new(vol.outputs[0], fn.nodes['Material Output'].inputs['Volume'])
    box.data.materials.append(fm); box.visible_shadow = False
sc.view_settings.exposure = P.get('exposure', 0.0)
# DOF
if meta.get('focus') and P.get('fstop'):
    cam.dof.use_dof = True; cam.dof.focus_distance = meta['focus']; cam.dof.aperture_fstop = P['fstop']
# material tweaks: emissive boost, gold
for m in bpy.data.materials:
    if not m.use_nodes: continue
    for n in m.node_tree.nodes:
        if n.type == 'BSDF_PRINCIPLED':
            if 'Sheen Weight' in n.inputs: n.inputs['Sheen Weight'].default_value = min(n.inputs['Sheen Weight'].default_value, 0.15)
            if P.get('emit') and n.inputs['Emission Strength'].default_value > 0: n.inputs['Emission Strength'].default_value *= P['emit']
def add_light(kind, frm, to, color, energy, size=0.1, angle=2.0, spot=None):
    L = bpy.data.lights.new('X', kind); L.color = color; L.energy = energy
    if kind == 'SUN': L.angle = math.radians(angle)
    elif kind == 'AREA': L.size = size
    else: L.shadow_soft_size = size
    if spot: L.spot_size = math.radians(spot); L.spot_blend = 0.4
    o = bpy.data.objects.new('X', L); sc.collection.objects.link(o); o.location = Vector(frm)
    d = Vector(to) - Vector(frm); o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
for l in P.get('add', []): add_light(**l)
if P.get('gold'):
    for m in bpy.data.materials:
        if not m.use_nodes: continue
        for n in m.node_tree.nodes:
            if n.type == 'BSDF_PRINCIPLED' and n.inputs['Metallic'].default_value > 0.85 and not n.inputs['Base Color'].is_linked:
                c = n.inputs['Base Color'].default_value
                if c[0] > c[2] * 1.3: n.inputs['Base Color'].default_value = (1.0, 0.78, 0.38, 1); n.inputs['Roughness'].default_value = min(n.inputs['Roughness'].default_value, 0.22)
# vertex colours (ocean foam) -> multiply into base colour
for o in sc.objects:
    if o.type == 'MESH' and len(o.data.color_attributes) and o.material_slots:
        m = o.material_slots[0].material
        if m and m.use_nodes:
            nt2 = m.node_tree; bs = [n for n in nt2.nodes if n.type == 'BSDF_PRINCIPLED']
            if bs and not any(n.type in ('VERTEX_COLOR', 'ATTRIBUTE') for n in nt2.nodes):
                b = bs[0]; ca = nt2.nodes.new('ShaderNodeVertexColor'); ca.layer_name = o.data.color_attributes[0].name
                if b.inputs['Base Color'].is_linked:
                    mx = nt2.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1
                    nt2.links.new(b.inputs['Base Color'].links[0].from_socket, mx.inputs[6]); nt2.links.new(ca.outputs[0], mx.inputs[7]); nt2.links.new(mx.outputs[2], b.inputs['Base Color'])
                else: nt2.links.new(ca.outputs[0], b.inputs['Base Color'])
# emissive "window/screen" panes should not block light
for o in sc.objects:
    if o.type != 'MESH': continue
    for sl in o.material_slots:
        m = sl.material
        if m and m.use_nodes:
            for n in m.node_tree.nodes:
                if n.type == 'BSDF_PRINCIPLED' and n.inputs['Emission Strength'].default_value > 0 and (n.inputs['Emission Color'].default_value[2] > 0.4 or P.get('noshadow_emit')):
                    if n.inputs['Emission Color'].default_value[0] < 0.9 * n.inputs['Emission Color'].default_value[2]: o.visible_shadow = False
exec(P.get('extra', ''))
sc.render.filepath = out; sc.render.image_settings.file_format = 'PNG'
t = time.time(); bpy.ops.render.render(write_still=True); print('RENDERED', shot, round(time.time() - t), 's')
