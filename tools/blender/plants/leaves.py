import json
import math
from pathlib import Path

from mathutils import Vector
import common as C

ART = json.loads((Path(__file__).parent / 'art/art.json').read_text())


def material(kind):
    return C.material(
        'Foliage_' + kind,
        rough=.54,
        texture=C.art(kind),
        normal=None if kind == 'hearts' else C.art(kind + '-normal'),
        back=[.30, .12, .17] if kind == 'hearts' else [.12, .22, .065],
        back_mix=.8 if kind == 'hearts' else .36,
        cutout=True,
    )


def leaf(parent, mat, stalk, down, face, length, tile, bend, cup, twist,
         wave, cols, rows, phase, freedom, tint=(1, 1, 1)):
    assert cols % 2 == 0
    spec = ART[mat.name.removeprefix('Foliage_')]
    span = spec['tip'][1] - spec['stalk'][1]
    half_width = spec['width'] * length / span / 2
    origin = Vector(stalk)
    forward = Vector(down).normalized()
    normal = Vector(face)
    normal = (normal - forward * normal.dot(forward)).normalized()
    right = normal.cross(forward).normalized()
    vertices = []
    uvs = []
    sway = []
    faces = []
    stalk_row = max(1, round((spec['stalk'][1] - .02) / .975 * rows))
    for row in range(rows + 1):
        # An actual midrib vertex anchors the petiole, even on the tiny heart grid.
        if row <= stalk_row:
            y = .02 + (spec['stalk'][1] - .02) * row / stalk_row
        else:
            y = spec['stalk'][1] + (.995 - spec['stalk'][1]) * (row - stalk_row) / (rows - stalk_row)
        along = (y - spec['stalk'][1]) * length / span
        progress = along / length
        angle = bend * progress
        # Integrating the tangent preserves midrib length as the blade curls.
        if abs(bend) > 1e-6:
            center = origin + length / bend * (forward * math.sin(angle) - normal * (1 - math.cos(angle)))
        else:
            center = origin + forward * along
        local_normal = normal * math.cos(angle) + forward * math.sin(angle)
        rotation = twist * progress
        across_axis = right * math.cos(rotation) + local_normal * math.sin(rotation)
        surface_normal = local_normal * math.cos(rotation) - right * math.sin(rotation)
        for col in range(cols + 1):
            x = .02 + .96 * col / cols
            across = (x - .5) * half_width * 2
            q = across / half_width
            lift = half_width * cup * (.22 * abs(q) - .42 * q * q)
            lift += wave * length * math.sin(5 * progress + phase * math.tau) * q * q
            lift += max(0, -progress) * length * .20 * abs(q)
            vertices.append(center + across_axis * across + surface_normal * lift)
            uvs.append(((tile % 2 + x) / 2, 1 - (tile // 2 + y) / 2))
            sway.append((freedom * max(0, min(1, progress)), phase))
    for row in range(rows):
        for col in range(cols):
            index = row * (cols + 1) + col
            faces.append((index, index + cols + 1, index + cols + 2, index + 1))
    C.mesh(parent, mat.name, vertices, faces, tint, uvs, sway)


def stem(parent, pts, r=.004, col=(.12, .23, .055), phase=0, tip_radius=None):
    vertices = []
    faces = []
    uvs = []
    sway = []
    count = len(pts)
    sides = 2 if r < .002 else (6 if r > .005 else 4)
    tip_radius = r * .35 if tip_radius is None else tip_radius
    for index, point in enumerate(pts):
        t = index / (count - 1)
        radius = r * (1 - t) + tip_radius * t
        tangent = (Vector(pts[min(index + 1, count - 1)]) - Vector(pts[max(0, index - 1)])).normalized()
        right = tangent.cross(Vector((0, 1, 0))).normalized()
        if right.length < .1:
            right = Vector((1, 0, 0))
        normal = tangent.cross(right).normalized()
        for side in range(sides):
            angle = side * math.tau / sides
            vertices.append(Vector(point) + radius * (right * math.cos(angle) + normal * math.sin(angle)))
            uvs.append((side / sides, t))
            sway.append((0, phase))
    for index in range(count - 1):
        for side in range(1 if sides == 2 else sides):
            a = index * sides + side
            b = index * sides + (side + 1) % sides
            faces.append((a, b, b + sides, a + sides))
    mat = C.mats.get('StemOriginal') or C.material('StemOriginal', rough=.65)
    C.mesh(parent, 'StemOriginal', vertices, faces, col, uvs, sway)


def bezier(a, b, c, d, n=20):
    points = []
    for index in range(n):
        t = index / (n - 1)
        points.append(tuple((1 - t) ** 3 * Vector(a) + 3 * t * (1 - t) ** 2 * Vector(b) + 3 * t * t * (1 - t) * Vector(c) + t ** 3 * Vector(d)))
    return points
