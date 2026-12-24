import math
import random
from common import art, reset, material, group, mesh, save


PROFILES = [
    [(.205, .025), (.218, .025), (.218, .025), (.224, .04), (.235, .10), (.247, .17), (.260, .24), (.273, .31), (.282, .326), (.282, .326), (.298, .326), (.298, .326), (.30, .335), (.30, .41), (.298, .425), (.292, .43), (.28, .43), (.273, .425), (.27, .415), (.27, .395), (.262, .36)],
    [(.235, .027), (.25, .03), (.266, .04), (.276, .06), (.280, .085), (.281, .13), (.282, .18), (.283, .23), (.284, .28), (.285, .33), (.286, .38), (.29, .406), (.298, .415), (.30, .422), (.295, .429), (.286, .43), (.277, .426), (.272, .418), (.27, .40), (.266, .36)],
    [(.15, 0), (.18, 0), (.18, 0), (.184, .018), (.184, .033), (.205, .045), (.24, .07), (.27, .105), (.291, .14), (.30, .172), (.298, .205), (.292, .25), (.282, .30), (.268, .35), (.263, .39), (.27, .413), (.27, .424), (.265, .43), (.25, .43), (.244, .42), (.243, .395), (.248, .36)],
    [(0.21, 0), (0.23, 0), (0.23, 0), (0.235, 0.015), (0.267, 0.25), (0.279, 0.33), (0.279, 0.33), (0.275, 0.334), (0.275, 0.338), (0.275, 0.338), (0.282, 0.342), (0.283, 0.353), (0.283, 0.353), (0.279, 0.357), (0.279, 0.361), (0.279, 0.361), (0.286, 0.368), (0.286, 0.375), (0.286, 0.375), (0.296, 0.38), (0.3, 0.414), (0.298, 0.426), (0.29, 0.43), (0.277, 0.43), (0.27, 0.422), (0.263, 0.36)],
    [(.26, .025), (.28, .025), (.289, .03), (.293, .04), (.294, .06), (.294, .12), (.294, .18), (.294, .24), (.294, .30), (.294, .36), (.294, .405), (.30, .415), (.30, .423), (.295, .43), (.28, .43), (.272, .424), (.27, .415), (.27, .395), (.27, .36)],
    [(.145, 0), (.17, 0), (.17, 0), (.17, .045), (.17, .045), (.19, .05), (.215, .075), (.24, .11), (.26, .15), (.275, .20), (.284, .25), (.288, .30), (.287, .35), (.29, .395), (.298, .408), (.30, .419), (.296, .427), (.286, .43), (.275, .429), (.267, .422), (.264, .41), (.263, .39), (.26, .36)],
]


def lathe(parent, name, profile):
    vertices, faces, uv = [], [], []
    for radius, height in profile:
        for i in range(65):
            angle = i * math.tau / 64
            vertices.append((radius * math.cos(angle), radius * math.sin(angle), height))
            uv.append((i / 64, height / .43))
    for j in range(len(profile) - 1):
        # Coincident rings separate normals at the collar, foot and rim steps.
        if profile[j] == profile[j + 1]:
            continue
        for i in range(64):
            index = j * 65 + i
            faces.append((index, index + 1, index + 66, index + 65))
    mesh(parent, name, vertices, faces, None, uv)


def soil(parent, radius):
    vertices = [(0, 0, .375)]
    uv = [(.5, .5)]
    for i in range(65):
        angle = i * math.tau / 64
        x = radius * math.cos(angle)
        y = radius * math.sin(angle)
        vertices.append((x, y, .375))
        uv.append((.5 + x / .54, .5 + y / .54))
    mesh(parent, 'Soil', vertices, [(0, i + 1, i + 2) for i in range(64)], None, uv)


def build():
    reset()
    material('Soil', .97, texture=art('soil'))
    material('Crumb', .97)
    for style, profile in enumerate(PROFILES):
        name = 'Pot' + str(style)
        material(name, [.95, .8, .5, .85, .8, .55][style], texture=art('pot' + str(style)))
        parent = group(name)
        lathe(parent, name, profile)
        if style in (0, 1, 4):
            lathe(parent, name, [(.001, 0), (.26, 0), (.278, .004), (.285, .012), (.285, .021), (.28, .027), (.27, .03), (.26, .021), (.001, .021)])
        radius = [.266, .268, .246, .266, .27, .262][style]
        soil(parent, radius)
        rng = random.Random(style + 11)
        for i in range(50):
            angle = rng.random() * math.tau
            r = (radius - .01) * math.sqrt(rng.random())
            x = r * math.cos(angle)
            y = r * math.sin(angle)
            size = rng.uniform(.002, .005)
            mesh(parent, 'Crumb', [(x-size, y-size, .376), (x+size, y-size, .376), (x+size, y+size, .376), (x-size, y+size, .376), (x, y, .376+size)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], (.045, .028, .018))
    save('pots')


if __name__ == '__main__':
    build()
