import math
import random
from mathutils import Vector
from common import art, reset, material, group, mesh, tube, save


def blade(parent, base, azimuth, length, width, start, bend, twist, phase, baby=False):
    vertices, faces, uv, sway = [], [], [], []
    radial = Vector((math.cos(azimuth), math.sin(azimuth), 0))
    lateral = Vector((-math.sin(azimuth), math.cos(azimuth), 0))
    up = Vector((0, 0, 1))
    for j in range(17):
        t = j / 16
        angle = start - bend * t
        distance = length * (math.sin(start) - math.sin(angle)) / bend
        height = length * (math.cos(angle) - math.cos(start)) / bend
        center = Vector(base) + radial * distance + up * height
        profile = .6 + 1.2 * t if t < 1 / 3 else ((1 - t) * 1.5) ** .85
        profile = max(.003, profile)
        normal = radial * -math.sin(angle) + up * math.cos(angle)
        across = lateral * math.cos(twist * t) + normal * math.sin(twist * t)
        gutter = normal * math.cos(twist * t) - lateral * math.sin(twist * t)
        for k in range(3):
            side = k - 1
            vertices.append(center + across * (side * width * profile / 2) + gutter * (abs(side) * width * profile * .12))
            uv.append((k / 2, t))
            sway.append((.3 + .7 * t if baby else t * t, phase))
    for j in range(16):
        for k in range(2):
            index = j * 3 + k
            faces.append((index, index + 1, index + 4, index + 3))
    mesh(parent, 'FoliageSpider', vertices, faces, None, uv, sway)


def build():
    reset()
    material('FoliageSpider', .6, texture=art('spider'), back=(.18, .28, .08), back_mix=.08)
    material('Stem', .6)
    for variant in range(2):
        rng = random.Random(740 + variant)
        parent = group('Foliage' + str(variant))
        for i in range(46):
            azimuth = i * 2.399 + rng.uniform(-.24, .24)
            length = .30 + .55 * (i / 45) ** .85
            start = math.radians(rng.uniform(55, 85))
            if i >= 31:
                bend = start * rng.uniform(2.15, 2.4)
            elif i >= 15:
                bend = start * rng.uniform(1.4, 1.9)
            else:
                bend = rng.uniform(.35, .95)
            base = (.025 * math.cos(azimuth), .025 * math.sin(azimuth), .39)
            blade(parent, base, azimuth, length, rng.uniform(.040, .060), start, bend, math.radians(rng.uniform(-50, 50)), i / 46)
        side_rng = random.Random(940 + variant)
        for i in range(8):
            side = i % 2
            azimuth = side * math.pi + side_rng.uniform(-.48, .48)
            start = math.radians(side_rng.uniform(55, 65))
            base = (.025 * math.cos(azimuth), .025 * math.sin(azimuth), .385)
            blade(parent, base, azimuth, side_rng.uniform(.43, .62),
                  side_rng.uniform(.047, .058), start,
                  start * side_rng.uniform(1.75, 1.95),
                  side_rng.uniform(-.4, .4), i / 8)
        for i in range(1 + variant):
            end = ((.54 + i * .04) * (-1 if i else 1), -.12, -.16 - i * .08)
            points = []
            for j in range(33):
                t = j / 32
                points.append((end[0] * math.sin(t * math.pi / 2), end[1] * t, .43 + .45 * math.sin(t * math.pi) - (.43 - end[2]) * t))
            tube(parent, points, .005, (.36, .44, .13), sway=.6, phase=i / 3)
            for k in range(8):
                blade(parent, end, k * 2.399, rng.uniform(.13, .20), rng.uniform(.035, .045), 1.1, rng.uniform(1.3, 2.3), rng.uniform(-.3, .3), k / 10, True)
    save('spider')


if __name__ == '__main__':
    build()
