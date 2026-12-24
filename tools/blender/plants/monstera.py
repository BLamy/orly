import math
import random

from mathutils import Vector
import common as C
from leaves import material, leaf, stem, bezier


def build():
    C.reset()
    mat = material('monstera')
    specs = [
        (-.38, .08, 1.54, .61, -.34),
        (.34, .13, 1.71, .69, .32),
        (-.09, .22, 1.98, .68, -.23),
        (-.56, -.01, 1.09, .49, -.65),
        (.55, .01, 1.24, .58, .65),
        (.05, -.22, 1.23, .55, -.18),
        (-.25, -.16, .84, .30, -.65),
        (.30, -.12, .89, .34, .55),
        (.04, -.24, .75, .27, -.15),
    ]
    for variant in range(2):
        parent = C.group('Foliage' + str(variant))
        rng = random.Random(701 + variant)
        for index, (x, y, z, length, angle) in enumerate(specs):
            x += rng.uniform(-.025, .025)
            z += rng.uniform(-.035, .035)
            stalk = Vector((x, y, z))
            down = Vector((math.sin(angle), -.12, -math.cos(angle))).normalized()
            yaw = [-.35, .36, -.12, -.62, .6, .12, -.45, .45, -.2][index]
            face = Vector((math.sin(yaw), -math.cos(yaw), .20))
            crown = (x * .045, y * .08, .375)
            approach = stalk - down * .11
            stem(parent, bezier(crown, (x * .65, y + .16, z * .8), approach, stalk, 16), .013 if index < 6 else .008, phase=index / 9, tip_radius=.007 if index < 6 else .004)
            shade = .78 if y > .1 else (.82 if z < 1 and abs(x) < .15 else 1.0)
            leaf(parent, mat, stalk, down, face, length, index % 3 if index < 6 else 3,
                 rng.uniform(.5, .85), rng.uniform(.7, 1), rng.uniform(-.18, .18),
                 rng.uniform(.012, .03), 8, 9, index / 9, .55, (shade, shade, shade))
    C.save('monstera')


if __name__ == '__main__':
    build()
