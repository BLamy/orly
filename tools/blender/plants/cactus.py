import math
from mathutils import Vector
from common import reset, material, group, mesh, tube, save
from common import art

def body(parent, x, y, z, r, h, ribs, white=False, column=False):
    (vertices, faces, uv, colors) = ([], [], [], [])
    n = ribs * 4

    def radius(t):
        if column:
            return r * math.sqrt(max(0.0004, 1 - max(0, (t - 0.78) / 0.22) ** 2))
        return r * math.sqrt(max(0.001, 1 - ((t - 0.44) / 0.57) ** 2))
    for j in range(17):
        t = 1 - (1 - j / 16) ** 2
        rad = radius(t)
        for k in range(n + 1):
            a = k * math.tau / n
            rr = rad * (0.89 + 0.11 * math.cos(a * ribs))
            zz = z + h * t - (0.035 * (t > 0.95) if not column else 0)
            vertices.append((x + rr * math.cos(a), y + rr * math.sin(a), zz))
            uv.append((k / n, t))
            shade = 0.8 + 0.2 * (0.5 + 0.5 * math.cos(a * ribs))
            colors.append((shade, shade, shade))
    for j in range(16):
        for k in range(n):
            a = j * (n + 1) + k
            faces.append((a, a + 1, a + n + 2, a + n + 1))
    mesh(parent, 'FoliageCactus', vertices, faces, colors, uv)
    for rib_index in range(ribs):
        a = rib_index * math.tau / ribs
        radial = Vector((math.cos(a), math.sin(a), 0))
        tangent = Vector((-math.sin(a), math.cos(a), 0))
        for j in range(2 if column else 1, 10):
            t = (j + .12 * math.sin(rib_index * 2.399 + j * .6)) / 10
            p = Vector((x, y, z + h * t)) + radial * radius(t)
            mesh(parent, 'Spine', [p + tangent * 0.006, p + Vector((0, 0, 0.009)), p - tangent * 0.006, p - Vector((0, 0, 0.009))], [(0, 1, 2, 3)], (0.66, 0.59, 0.39))
            for k in range(5):
                b = k * math.tau / 5
                direction = radial * 0.45 + tangent * math.cos(b) * 0.8 + Vector((0, 0, math.sin(b) * 0.8))
                length = r * (0.26 if not white else 0.31)
                side = tangent * 0.0015
                tip = p + direction * length
                mesh(parent, 'Spine', [p - side, p + side, tip], [(0, 1, 2)], (0.76, 0.73, 0.57) if white else (0.62, 0.43, 0.13))
    if not column:
        for i in range(55):
            a = i * 2.399
            rr = r * 0.22 * math.sqrt(i / 55)
            p = (x + rr * math.cos(a), y + rr * math.sin(a), z + h - 0.039)
            mesh(parent, 'Spine', [(p[0] - 0.002, p[1], p[2]), (p[0] + 0.002, p[1], p[2]), (p[0] + 0.006, p[1] + 0.004, p[2] + 0.015)], [(0, 1, 2)], (0.72, 0.65, 0.43))

def flower(parent, p):
    for layer in range(2):
        for i in range(10):
            a = i * math.tau / 10 + layer * 0.3
            (vertices, faces) = ([], [])
            for j in range(5):
                t = j / 4
                for k in range(3):
                    u = k - 1
                    side = u * 0.012 * math.sin(math.pi * t)
                    r = 0.006 + t * (0.036 - layer * 0.008)
                    vertices.append((p[0] + r * math.cos(a) - side * math.sin(a), p[1] + r * math.sin(a) + side * math.cos(a), p[2] + 0.023 * math.sin(math.pi * t * 0.8) + layer * 0.008))
            for j in range(4):
                for k in range(2):
                    n = j * 3 + k
                    faces.append((n, n + 1, n + 4, n + 3))
            mesh(parent, 'Petal', vertices, faces, (0.65, 0.055, 0.23))
    tube(parent, [p, (p[0], p[1], p[2] + 0.03)], 0.009, (0.85, 0.55, 0.05), 'Spine', 8)

def arm(parent):
    (vertices, faces, uv) = ([], [], [])
    rings = 24
    sides = 36
    ribs = 9
    centers = []
    frames = []
    for j in range(rings + 1):
        t = j / rings
        # Tangential sections keep the ribs continuous around the elbow.
        angle = min(1, t / 0.55) * math.pi / 2
        x = 0.01 + 0.22 * math.sin(angle)
        z = 0.72 + 0.22 * (1 - math.cos(angle)) + max(0, t - 0.55) * 0.55
        center = Vector((x, 0.035, z))
        across = Vector((-math.sin(angle), 0, math.cos(angle)))
        depth = Vector((0, 1, 0))
        cap = math.sqrt(max(0.0001, 1 - max(0, (t - 0.84) / 0.16) ** 2))
        radius = 0.08 * cap
        centers.append(center)
        frames.append((across, depth, radius))
        for k in range(sides + 1):
            azimuth = k * math.tau / sides
            rib_radius = radius * (0.89 + 0.11 * math.cos(azimuth * ribs))
            vertices.append(center + rib_radius * (across * math.cos(azimuth) + depth * math.sin(azimuth)))
            uv.append((k / sides, 0.34 + 0.66 * t))
    for j in range(rings):
        for k in range(sides):
            index = j * (sides + 1) + k
            faces.append((index, index + 1, index + sides + 2, index + sides + 1))
    mesh(parent, 'FoliageCactus', vertices, faces, None, uv)
    for j in range(5, rings, 2):
        (across, depth, radius) = frames[j]
        tangent = (centers[j + 1] - centers[j - 1]).normalized()
        for rib in range(ribs):
            angle = rib * math.tau / ribs
            outward = across * math.cos(angle) + depth * math.sin(angle)
            side = across * -math.sin(angle) + depth * math.cos(angle)
            point = centers[j] + outward * radius
            for k in range(5):
                spread = k * math.tau / 5
                tip = point + 0.023 * (outward * 0.5 + side * math.cos(spread) + tangent * math.sin(spread))
                mesh(parent, 'Spine', [point - side * 0.0012, point + side * 0.0012, tip], [(0, 1, 2)], (0.62, 0.43, 0.13))

def build():
    reset()
    material('FoliageCactus', 0.7, texture=art('cactus'))
    material('Spine', 0.85)
    material('Petal', 0.5)
    parent = group('Foliage0')
    body(parent, 0, 0, 0.375, 0.29, 0.57, 20)
    parent = group('Foliage1')
    body(parent, -0.04, 0.035, 0.375, 0.15, 1.03, 10, column=True)
    arm(parent)
    parent = group('Foliage2')
    body(parent, -0.065, 0.035, 0.375, 0.18, 0.4, 16, True)
    body(parent, 0.15, -0.08, 0.375, 0.105, 0.24, 12, True)
    body(parent, -0.16, -0.08, 0.375, 0.09, 0.2, 12, True)
    for i in range(7):
        a = i * math.tau / 7
        flower(parent, (-0.065 + 0.072 * math.cos(a), 0.035 + 0.072 * math.sin(a), 0.738))
    save('cactus')
if __name__ == '__main__':
    build()
