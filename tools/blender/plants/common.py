"""Shared original plant authoring helpers (Blender 5.2).

reset(); material(name, rough=.5, color=(1,1,1), texture=None, normal=None,
back=None, back_mix=.3, cutout=False); g=group('Foliage0'); mesh(g, material_name,
vertices, faces, colors=None, uvs=None, sway=None); save('species'). UVs and sway are
per vertex pairs. Colors are linear shade/tint multipliers, not leaf patterns.
texture/normal take art('name'), a picture painted by art.mjs; its bytes are embedded
unchanged. cutout=True lets the picture's alpha cut the outline of the leaf.
tube() accepts sway strength.
"""
import bpy
import math
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / 'apps/bookshelf/src/shelf-decor/models'
ART = ROOT / 'artifacts/blender/plants'
PICTURES = Path(__file__).resolve().parent / 'art'
mats = {}
batches = {}
cutouts = set()

def art(name):
    """The path of a picture from art.mjs."""
    return PICTURES / (name + '.webp')

def reset():
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    for kind in (bpy.data.meshes, bpy.data.materials):
        for old in list(kind):  # or the next plant's stems would be called Stem.001
            kind.remove(old)
    mats.clear()
    batches.clear()
    cutouts.clear()

def material(name, rough=.5, color=(1,1,1), texture=None, normal=None, back=None, back_mix=.3, cutout=False):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.use_backface_culling = False
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    bsdf = nodes.get('Principled BSDF')
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Base Color'].default_value = (*color, 1)
    vertex = nodes.new('ShaderNodeVertexColor')
    vertex.layer_name = 'Color'
    if texture is not None:
        tex = nodes.new('ShaderNodeTexImage')
        tex.image = texture if isinstance(texture, bpy.types.Image) else bpy.data.images.load(str(texture), check_existing=True)
        multiply = nodes.new('ShaderNodeMixRGB')
        multiply.blend_type = 'MULTIPLY'
        multiply.inputs[0].default_value = 1
        links.new(tex.outputs['Color'], multiply.inputs[1])
        links.new(vertex.outputs['Color'], multiply.inputs[2])
        links.new(multiply.outputs[0], bsdf.inputs['Base Color'])
        if cutout:
            cutouts.add(name)
            # The exporter reads "greater than" as alphaMode MASK with this cutoff.
            cut = nodes.new('ShaderNodeMath')
            cut.operation = 'GREATER_THAN'
            cut.inputs[1].default_value = .5
            links.new(tex.outputs['Alpha'], cut.inputs[0])
            links.new(cut.outputs[0], bsdf.inputs['Alpha'])
    else:
        links.new(vertex.outputs['Color'], bsdf.inputs['Base Color'])
    if normal is not None:
        tex = nodes.new('ShaderNodeTexImage')
        tex.image = normal if isinstance(normal, bpy.types.Image) else bpy.data.images.load(str(normal), check_existing=True)
        tex.image.colorspace_settings.name = 'Non-Color'
        bump = nodes.new('ShaderNodeNormalMap')
        bump.inputs['Strength'].default_value = .35
        links.new(tex.outputs['Color'], bump.inputs['Color'])
        links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
    if back is not None:
        mat['back'] = list(back)
        mat['backMix'] = back_mix
    mats[name] = mat
    return mat

def group(name):
    obj = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(obj)
    return obj

def mesh(parent, mat, vertices, faces, colors=None, uvs=None, sway=None):
    key = (parent.name, mat)
    batch = batches.setdefault(key, [[], [], [], [], []])
    offset = len(batch[0])
    count = len(vertices)
    batch[0].extend(vertices)
    batch[1].extend(tuple(i + offset for i in face) for face in faces)
    if colors is None:
        colors = [(1,1,1)] * count
    elif isinstance(colors, tuple) and isinstance(colors[0], (int, float)):
        colors = [colors] * count
    batch[2].extend(colors)
    batch[3].extend(uvs if uvs is not None else [(0,0)] * count)
    batch[4].extend(sway if sway is not None else [(0,0)] * count)

def tube(parent, points, radius, col=(1,1,1), mat='Stem', sides=6, sway=0, phase=0):
    vertices, faces, uv, motion = [], [], [], []
    for j, point in enumerate(points):
        tangent = (Vector(points[min(j+1,len(points)-1)]) - Vector(points[max(0,j-1)])).normalized()
        axis = Vector((0,1,0)) if abs(tangent.y)<.9 else Vector((1,0,0))
        u = tangent.cross(axis).normalized()
        v = tangent.cross(u).normalized()
        t = j / max(1,len(points)-1)
        for k in range(sides):
            angle = k * math.tau / sides
            vertices.append(Vector(point) + radius * (u*math.cos(angle)+v*math.sin(angle)))
            uv.append((k/sides,t))
            motion.append((sway*t,phase))
    for j in range(len(points)-1):
        for k in range(sides):
            a = j*sides+k
            b = j*sides+(k+1)%sides
            faces.append((a,b,b+sides,a+sides))
    mesh(parent,mat,vertices,faces,col,uv,motion)

def save(name):
    OUT.mkdir(parents=True,exist_ok=True)
    ART.mkdir(parents=True,exist_ok=True)
    for (parent,mat),(vertices,faces,colors,uvs,sway) in batches.items():
        data = bpy.data.meshes.new(parent+mat)
        data.from_pydata(vertices,[],faces)
        data.update()
        obj = bpy.data.objects.new(parent+mat,data)
        bpy.context.collection.objects.link(obj)
        obj.parent = bpy.data.objects[parent]
        data.materials.append(mats[mat])
        color = data.color_attributes.new(name='Color',type='BYTE_COLOR',domain='POINT')
        for i,c in enumerate(colors):
            color.data[i].color = (*c[:3],1)
        for name_uv, values in [('UVMap',uvs),('Sway',sway)]:
            layer = data.uv_layers.new(name=name_uv)
            for loop in data.loops:
                layer.data[loop.index].uv = values[loop.vertex_index]
        for polygon in data.polygons:
            polygon.use_smooth = True
    for parent in {key[0] for key in batches}:
        # A cut-out leaf is mostly transparent corners, which must neither shade its
        # neighbours nor be shaded: its builder darkens the inner leaves instead.
        children = [o for o in bpy.data.objects if o.parent and o.parent.name==parent and o.type=='MESH' and o.data.materials[0].name not in cutouts]
        if not children: continue
        vertices, faces = [], []
        for obj in children:
            offset = len(vertices)
            vertices.extend(v.co.copy() for v in obj.data.vertices)
            faces.extend(tuple(i+offset for i in f.vertices) for f in obj.data.polygons)
        tree = BVHTree.FromPolygons(vertices,faces)
        for obj in children:
            if obj.data.materials[0].name.startswith('Spine'): continue
            colors = obj.data.color_attributes['Color']
            for vertex in obj.data.vertices:
                normal = vertex.normal.normalized()
                origin = vertex.co + normal*.002
                hits = sum(tree.ray_cast(origin,(normal+Vector(bias)).normalized(),.20)[0] is not None for bias in [(.3,.2,.4),(-.3,.1,.2),(.1,-.3,.2)])
                c = colors.data[vertex.index].color
                shade = 1-hits*.11
                colors.data[vertex.index].color = (c[0]*shade,c[1]*shade,c[2]*shade,1)
    bpy.ops.export_scene.gltf(filepath=str(OUT/(name+'.glb')),export_format='GLB',export_animations=False,export_extras=True,export_texcoords=True,export_image_format='AUTO',export_vertex_color='NAME',export_vertex_color_name='Color',export_all_vertex_colors=False)
