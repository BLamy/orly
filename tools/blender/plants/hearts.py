import math
import random

from mathutils import Vector
import common as C
from leaves import material, leaf, stem, bezier

STEM_COLOR = (.30, .10, .13)
# Where each strand crosses the rim, in degrees (-90 faces the viewer), and how far it hangs.
# Long ones go over the sides, short ones over the front, so the pot stays in view.
STRANDS = [
    (-178, .82), (-160, .52), (-145, .70), (-129, .38), (-113, .56), (-98, .22),
    (-81, .40), (-64, .28), (-48, .60), (-33, .34), (-19, .74), (-2, .58),
]
SPACING = .118


def build():
    C.reset()
    mat = material('hearts')
    for variant in range(2):
        parent = C.group('Foliage' + str(variant))
        rng = random.Random(940 + variant)
        for index, (degrees, length) in enumerate(STRANDS if variant == 0 else [(-180 - d, l) for d, l in STRANDS]):
            angle = math.radians(degrees + rng.uniform(-4, 4))
            length = min(.86, length * rng.uniform(.86, 1.12))
            phase = index / 20
            outward = Vector((math.cos(angle), math.sin(angle), 0))
            around = Vector((-math.sin(angle), math.cos(angle), 0))

            def point(t):
                # clear of the pot's belly, then straight down with a little wander
                out = .318 + .030 * math.sin(min(1, t * 2.2) * math.pi / 2)
                wander = .016 * math.sin(index * 1.7 + t * 5) * t
                return outward * out + around * wander + Vector((0, 0, .44 - length * t))

            start = point(0)
            over = bezier(outward * .08 + Vector((0, 0, .385)), outward * .20 + Vector((0, 0, .47)),
                          outward * .315 + Vector((0, 0, .475)), start, 7)
            stem(parent, over + [point(j / 14) for j in range(1, 15)], .0021, STEM_COLOR, phase)
            pairs = max(2, round(length / (SPACING * rng.uniform(.92, 1.12))))
            for j in range(pairs):
                t = (j + .30 + (index * .381 % .55)) / pairs
                if t > 1:
                    continue
                base = point(t)
                size = rng.uniform(.066, .080) * (1 - .24 * t)
                for direction in (-1, 1):
                    # a pair opens to both sides of its string, like wings
                    stalk = base + Vector((direction * .016, -.008, rng.uniform(-.006, .008)))
                    stem(parent, [base, stalk], .0014, STEM_COLOR, phase)
                    lean = direction * rng.uniform(.62, 1.12)
                    yaw = direction * rng.uniform(-.15, .6)
                    if (index * 7 + j * 2 + direction) % 19 == 0:
                        yaw += math.pi  # this one shows its purple back
                    shade = rng.uniform(.84, 1.04)
                    leaf(parent, mat, stalk, (math.sin(lean), -.10, -math.cos(lean)),
                         (math.sin(yaw), -math.cos(yaw), .20), size, (index + j + (direction == 1)) % 4,
                         .22, .4, .08, .008, 2, 3, phase, .4 + t * .5, (shade, shade, shade))
        # a loose mat of leaves over the soil, higher in the middle
        for index in range(26):
            angle = index * 2.399
            radius = .27 * math.sqrt((index + .5) / 26)
            stalk = (radius * math.cos(angle), radius * math.sin(angle), .465 + .055 * (1 - radius / .27) + rng.uniform(0, .02))
            stem(parent, [(stalk[0] * .5, stalk[1] * .5, .38), stalk], .0014, STEM_COLOR, index / 26)
            lean = angle + rng.uniform(-.4, .4)
            shade = .74 if stalk[1] > .06 else rng.uniform(.9, 1.04)
            leaf(parent, mat, stalk, (math.cos(lean) * .7, math.sin(lean) * .7 - .15, -.5), (0, -.75, .7),
                 rng.uniform(.072, .090), index % 4, .25, .4, .10, .006, 2, 3, index / 26, .3, (shade, shade, shade))
    C.save('hearts')


if __name__ == '__main__':
    build()
