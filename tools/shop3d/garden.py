"""창밖 풍경(아웃포커스된 정원) 한 장. 사용법: python3 garden.py <hdr.exr> <tex> <out.jpg>  (하늘은 CC0 Poly Haven HDR)"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from PIL import Image
hdr, tex, out = sys.argv[1:4]; reset(tex); r = random.Random(4)
mat('grass', 0x5f7a3c, 1); mat('pave', 0xffffff, .7, tex='stone', nrm='stone_n', size=1.6); mat('wall', 0xa89a86, .9); mat('stone', 0x8d8272, .9); mat('bark', 0x5b4636, 1); mat('win', 0x3c4750, .15); mat('dark', 0x3a322b, .6)
for i, c in enumerate((0x4f7a35, 0x6c9444, 0x3d6330, 0x86a652)): mat(f'l{i}', c, .55, two=True)
box('pave', 40, .1, 7, 0, -.05, -4, 0); box('grass', 60, .1, 30, 0, -.06, -22, 0)
for x in (-6.2, -.4, 5.6): box('stone', 4.6, .5, .7, x, .25, -7.8, .03); [leaf_cloud(f'l{k % 4}', x - 1.9 + k * .54, .72, -7.8, .42, .32, 420, .09, k + int(x * 7) & 255) for k in range(8)]
for k in range(22): leaf_cloud(f'l{k % 4}', -13 + k * 1.25, .75, -10.2, .9, .7, 500, .11, k + 90)
def tree(x, z, h, s, seed):
    q = random.Random(seed); tube('bark', arc((x, 0, z), (x + q.uniform(-.3, .3), h, z), (.1, 0, 0), 6), [.13, .12, .1, .09, .08, .06], 8)
    for k in range(12): a = q.uniform(0, 6.3); d = q.uniform(0, 1) * s; leaf_cloud(f'l{q.randrange(4)}', x + d * math.cos(a), h + q.uniform(-.1, .75) * s, z + d * math.sin(a), s * .55, s * .42, 900, .13, seed * 20 + k)
for i, (x, z, h, s) in enumerate(((-7.2, -12, 3.0, 1.9), (-2.6, -13.5, 3.4, 2.1), (2.4, -11.8, 2.9, 1.7), (7.3, -13, 3.3, 2.0), (-11, -16, 3.8, 2.4), (11.5, -17, 3.8, 2.4), (.2, -19, 4.2, 2.4), (-5, -21, 4.6, 2.6), (5, -22, 4.8, 2.7), (-9.5, -23, 5, 2.8), (9.5, -23, 5, 2.8))): tree(x, z, h, s, i + 1)
for x, w, h in ((-13, 10, 9), (3.5, 12, 7), (17, 9, 11)):
    box('wall', w, h, 6, x, h / 2, -32, .05)
    for a in range(int(w / 1.9)):
        for b in range(int(h / 2.4)): box('win', 1.05, 1.5, .1, x - w / 2 + 1.2 + a * 1.9, 1.6 + b * 2.4, -28.98, 0)
w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; nt = w.node_tree; e = nt.nodes.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(hdr); m = nt.nodes.new('ShaderNodeMapping'); t = nt.nodes.new('ShaderNodeTexCoord'); m.inputs['Rotation'].default_value[2] = 1.9
nt.links.new(t.outputs['Generated'], m.inputs[0]); nt.links.new(m.outputs[0], e.inputs[0]); h = nt.nodes.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value = .35; nt.links.new(e.outputs[0], h.inputs['Color']); nt.links.new(h.outputs[0], nt.nodes['Background'].inputs[0]); nt.nodes['Background'].inputs[1].default_value = .85
light('SUN', 0, 9, 0, 4.2, 0xffe2b4, .02, to=(4, 5.2, -3))          # 창 쪽 면이 밝게 보이도록 옆앞에서 비춘다
shoot(out + '.png', (-.6, 1.45, 1.5), (-.6, 1.75, -20), 34, 1024, 460, 48, dof=(5.5, .085), exposure=.35)
Image.open(out + '.png').convert('RGB').save(out, quality=84); os.remove(out + '.png')
