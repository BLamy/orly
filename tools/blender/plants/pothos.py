import math
import random

from mathutils import Vector
import common as C
from leaves import material, leaf, stem, bezier


def add_leaf(parent, mat, stalk, size, angle, yaw, tile, phase, freedom):
    down = (math.sin(angle), -.10, -math.cos(angle))
    face = (math.sin(yaw), -math.cos(yaw), .18)
    shade = .74 if stalk[1] > .08 else (.82 if abs(stalk[0]) < .15 and stalk[2] < .7 else 1.0)
    leaf(parent, mat, stalk, down, face, size, tile, .45, .7, .12 * math.sin(phase * 19), .015, 6, 6, phase, freedom, (shade, shade, shade))


def build():
    C.reset()
    mat = material('pothos')
    for variant in range(2):
        parent = C.group('Foliage' + str(variant))
        rng = random.Random(120 + variant)
        for index in range(16):
            angle = index * 2.399
            radius = rng.uniform(.14, .38)
            stalk = Vector((math.cos(angle) * radius, math.sin(angle) * radius * .6, .60 + rng.random() * .20))
            lean = math.copysign(rng.uniform(.45, 1.20), math.cos(angle))
            approach = stalk + Vector((-.05 * math.sin(lean), .025, .05 * math.cos(lean)))
            stem(parent, bezier((stalk.x * .3, stalk.y * .3, .38), (stalk.x * .5, stalk.y + .06, .65), approach, stalk, 10), .004, phase=index / 16)
            add_leaf(parent, mat, stalk, rng.uniform(.24, .32), lean, rng.uniform(-.6, .6), index % 4, index / 16, .45)
        for index, angle in enumerate([-3.05, -2.8, -2.05, -1.05, -.30, -.08]):
            x = .34 * math.cos(angle)
            y = .34 * math.sin(angle)
            length = [.28, .74, .52, .77, .63, .34][index] + rng.uniform(-.015, .015)
            def point(t):
                return Vector((x + math.cos(angle) * .14 * math.sin(t * math.pi / 2) + .04 * math.sin(t * 4 + index) * t, y - .04 * t, .45 - length * t))
            upper = bezier((x * .3, y * .3, .39), (x * .6, y * .6, .60), (x, y, .58), point(0), 10)
            stem(parent, upper + [point(j / 20) for j in range(1, 21)], .0045, phase=index / 6)
            count = max(3, round(length / .14))
            for j in range(count):
                t = (j + .3) / count
                side = -1 if j % 2 else 1
                base = point(t)
                stalk = base + Vector((side * .044, -.015, -.049))
                phase = (index * .17 + j * .06) % 1
                stem(parent, bezier(base, base + Vector((side * .025, 0, -.02)), stalk + Vector((0, .012, .02)), stalk, 5), .002, phase=phase)
                add_leaf(parent, mat, stalk, .23 * (1 - t) + .10 * t, side * .50, rng.uniform(-.55, .55), (index + j) % 4, phase, .8)
            for side in [-1, 1]:
                base = point(1)
                stalk = base + Vector((side * .015, -.008, -.012))
                stem(parent, [base, stalk], .0018, phase=index / 6)
                add_leaf(parent, mat, stalk, .075 if side == 1 else .065, side * .55, side * .3, 2 if side == 1 else 3, index / 6, .95)
    C.save('pothos')


if __name__ == '__main__':
    build()
