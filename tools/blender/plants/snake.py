import math
import random
from common import art, reset, material, group, mesh, save


def build():
    reset()
    material('FoliageSnake', .62, texture=art('snake'), back=(.09, .18, .07), back_mix=.08)
    for variant in range(2):
        rng = random.Random(812 + variant)
        parent = group('Foliage' + str(variant))
        for i in range(11):
            young = i >= 9
            azimuth = i * 2.399 + variant * .3
            base_x = .16 * math.cos(azimuth)
            base_y = -.16 if young else .11 * math.sin(azimuth)
            height = rng.uniform(.28, .48) if young else max(.75, min(1.60, .75 + .85 * (base_y + .11) / .22 + rng.uniform(-.045, .045)))
            width = rng.uniform(.12, .15) if young else rng.uniform(.17, .24)
            orientation = rng.uniform(-.5, .5)
            twist = math.radians(rng.uniform(5, 30)) * (-1 if i % 2 else 1)
            lean = rng.uniform(.04, .16)
            vertices, faces, uv, sway = [], [], [], []
            for j in range(23):
                t = j / 22
                if t < .45:
                    profile = .6 + .4 * math.sin(t / .45 * math.pi / 2)
                elif t < .75:
                    profile = 1 - .2 * (t - .45) / .3
                else:
                    profile = max(.002, .8 * ((1 - t) / .25) ** .7)
                angle = orientation + twist * t
                for k in range(5):
                    side = k / 2 - 1
                    across = side * width * profile / 2
                    channel = side * side * width * .09 * profile
                    center_x = base_x + math.cos(azimuth) * height * t * lean
                    center_y = base_y + math.sin(azimuth) * height * t * lean + .013 * math.sin(t * math.tau)
                    vertices.append((center_x + across * math.cos(angle) - channel * math.sin(angle), center_y + across * math.sin(angle) + channel * math.cos(angle), .375 + height * t))
                    u = k / 4 if i % 2 else 1 - k / 4
                    uv.append(((i % 4 + u) / 4, 1 - height * (1 - t) / 1.65))
                    sway.append((t * t * .25, i / 11))
            for j in range(22):
                for k in range(4):
                    index = j * 5 + k
                    faces.append((index, index + 1, index + 6, index + 5))
            mesh(parent, 'FoliageSnake', vertices, faces, None, uv, sway)
    save('snake')


if __name__ == '__main__':
    build()
