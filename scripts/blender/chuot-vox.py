# Chuột máy tính kiểu voxel + giấy cắt làm "cái ná" của cổng "Xác minh trường" (js/lobby-slingshot.js), 25/12/2026.
# Chuột không dây hiện đại: thân oval vừa lòng bàn tay, hai nút tách bằng rãnh giữa, bánh xe vàng, nút DPI, hai nút bên,
# dải đèn ba màu (cam · lam · lục, ba màu bước của sảnh) chạy quanh đế. Hai chốt vàng ở góc trước là chỗ móc dây ná;
# dây cao su và phím đạn vẽ trên trang bằng SVG/CSS (theo toạ độ in ra cuối script).
# Mỗi khối là một ô voxel; mỗi tầng là một lớp giấy (màu tầng xen kẽ), mặt bên tô tối hơn mặt trên → nổi khối kiểu giấy cắt,
# màu phẳng do mình đặt (Workbench, ánh sáng phẳng), không gradient, không ảnh AI.
#
# Chạy (không mở giao diện):
#   blender -b -P scripts/blender/chuot-vox.py
# Ra:  img/lobby/chuot-vox.webp (nền trong suốt, 480×600 = khung 160×200 của .ss-aim)
#      In TIP_L / TIP_R / REST theo khung 160×200 → chép vào hằng cùng tên trong js/lobby-slingshot.js.
import bpy, bmesh, math, os
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

GOC = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
RA = os.path.join(GOC, 'img', 'lobby', 'chuot-vox.webp')
W, H = 480, 600
S, SZ = 0.1, 0.085            # cạnh voxel ngang / dày một lớp giấy
NX, NY, C = 25, 37, 12        # lưới 25 cột × 37 hàng, cột giữa = 12; hàng 0 là đuôi chuột (gần em), hàng 36 là đầu

MAU = {
    'de': '#34404f',                      # đế cao su
    'vo': '#f7f9fc', 'vo2': '#e2e9f2',    # vỏ sau, hai lớp giấy xen kẽ
    'nut': '#d6e9f9', 'nut2': '#b7d4ee',  # hai nút trước
    'ranh': '#7f9bb7',                    # rãnh giữa hai nút
    'banh': '#f2c94c', 'banh2': '#c99a1e',  # bánh xe (khía xen kẽ)
    'dpi': '#2f7fc4', 'ben': '#8fa3b8',
    'cam': '#e8664f', 'lam': '#2f7fc4', 'luc': '#3f9a62',
    'chot': '#f2c94c',
}
SANG = {(0, 0, 1): 1.0, (0, -1, 0): .80, (1, 0, 0): .9, (-1, 0, 0): .9, (0, 1, 0): .9, (0, 0, -1): .6}

def lin(h, k=1.0):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 * k for i in (0, 2, 4)]
    return tuple((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c) + (1,)

def inside(i, y):
    xc, yc = i - C, y + 0.5
    ax = 11.6 - max(0, yc - 16) * 0.12
    return abs(xc / ax) ** 2.3 + abs((yc - 18) / 18) ** 2.3 <= 1

def height(i, y):
    xc, yc = i - C, y + 0.5
    v = 1 - (xc / 13) ** 2 - ((yc - 13) / 23) ** 2
    return max(4, 2 + round(8 * math.sqrt(max(0, v))))

NUT_Y = 21          # từ hàng này lên là hai nút
cells = {}
for y in range(NY):
    for i in range(NX):
        if not inside(i, y): continue
        h = height(i, y)
        if i == C and y >= NUT_Y: h -= 1                       # rãnh giữa hai nút
        for z in range(h): cells[(i, y, z)] = None
        if i == C and 25 <= y <= 29:                           # bánh xe nhô 2 tầng
            cells[(i, y, h)] = None; cells[(i, y, h + 1)] = None
        if i == C and y in (22, 23): cells[(i, y, h)] = None   # nút DPI
# lớp đế tối rộng hơn thân 1 ô: viền giấy cắt quanh chuột
for y in range(-1, NY + 1):
    for i in range(-1, NX + 1):
        if (i, y, 0) not in cells and any(inside(i + a, y + b) for a in (-1, 0, 1) for b in (-1, 0, 1)): cells[(i, y, 0)] = 'de'
# nút bên (ngón cái, bên trái): hai khối nhô ra ngoài thân
for y in range(12, 20):
    if y == 16: continue
    for z in (3, 4): cells[(0, y, z)] = 'ben'
# hai chốt móc dây ở góc trước (2×2, cao hơn nút 5 tầng)
CHOT = []
for sx in (-1, 1):
    ci = C + sx * 7
    top = max(height(ci, 31), height(ci + sx, 31))
    for a in (0, sx):
        for b in (31, 32):
            for z in range(top, top + 5): cells[(ci + a, b, z)] = "chot"
    CHOT.append((ci - C + sx * .5, 32, top + 5))   # tâm mặt trên của chốt (x theo cột giữa, y, tầng)

edge = lambda i, y: any(not inside(i + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))

def mau(i, y, z):
    tag = cells[(i, y, z)]
    if tag: return tag
    if z == 0: return 'de'
    h = height(i, y)
    if i == C and 25 <= y <= 29 and z >= h - 1: return 'banh' if y % 2 else 'banh2'
    if i == C and y in (22, 23) and z >= h - 1: return 'dpi'
    if z in (1, 2) and edge(i, y):
        a = math.degrees(math.atan2(y - 18, i - C)) % 360   # 0° = phải, 90° = đầu chuột
        return 'luc' if 20 < a < 160 else ('lam' if 160 <= a < 300 else 'cam')
    if i == C and y >= NUT_Y and z == h - 2: return 'ranh'
    if y >= NUT_Y: return 'nut' if z % 2 else 'nut2'
    return 'vo' if z % 2 else 'vo2'

# ── dựng lưới: chỉ các mặt lộ ra, mỗi (màu, hướng mặt) một vật liệu ──
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
me = bpy.data.meshes.new('chuot'); ob = bpy.data.objects.new('chuot', me); sc.collection.objects.link(ob)
mats = {}
def mat(k, d):
    key = (k, d)
    if key not in mats:
        m = bpy.data.materials.new(f'{k}{d}'); m.diffuse_color = lin(MAU[k], SANG[d])
        me.materials.append(m); mats[key] = len(mats)
    return mats[key]
bm = bmesh.new()
DIR = [((1, 0, 0), [(1, 0, 0), (1, 1, 0), (1, 1, 1), (1, 0, 1)]), ((-1, 0, 0), [(0, 0, 0), (0, 0, 1), (0, 1, 1), (0, 1, 0)]),
       ((0, 1, 0), [(0, 1, 0), (0, 1, 1), (1, 1, 1), (1, 1, 0)]), ((0, -1, 0), [(0, 0, 0), (1, 0, 0), (1, 0, 1), (0, 0, 1)]),
       ((0, 0, 1), [(0, 0, 1), (1, 0, 1), (1, 1, 1), (0, 1, 1)]), ((0, 0, -1), [(0, 0, 0), (0, 1, 0), (1, 1, 0), (1, 0, 0)])]
for (i, y, z) in cells:
    k = mau(i, y, z)
    for d, q in DIR:
        if (i + d[0], y + d[1], z + d[2]) in cells: continue
        vs = [bm.verts.new(((i - C - .5 + a) * S, (y + b) * S, (z + c) * SZ)) for a, b, c in q]
        bm.faces.new(vs).material_index = mat(k, d)
bm.to_mesh(me); bm.free()

# ── máy quay trực giao, nhìn từ phía đuôi chuột chếch lên: đầu chuột (hai chốt) ở phía trên ảnh ──
cam_d = bpy.data.cameras.new('may'); cam_d.type = 'ORTHO'
cam = bpy.data.objects.new('may', cam_d); sc.collection.objects.link(cam); sc.camera = cam
tam = Vector((0, 1.86, 0.3))
goc = math.radians(46)
cam.location = tam + Vector((0, -math.sin(goc), math.cos(goc))) * 10
cam.rotation_euler = (goc, 0, 0)
cam_d.ortho_scale = 3.45
sc.render.resolution_x, sc.render.resolution_y = W, H
sc.render.film_transparent = True
sc.render.engine = 'BLENDER_WORKBENCH'
sh = sc.display.shading
sh.light = 'FLAT'; sh.color_type = 'MATERIAL'
sh.show_object_outline = True; sh.object_outline_color = (0.11, 0.15, 0.2)
sh.show_cavity = False; sh.show_shadows = False
sc.display.render_aa = '16'
sc.view_settings.view_transform = 'Standard'
sc.render.image_settings.file_format = 'WEBP'
sc.render.image_settings.color_mode = 'RGBA'
sc.render.image_settings.quality = 90
os.makedirs(os.path.dirname(RA), exist_ok=True)
sc.render.filepath = RA
bpy.ops.render.render(write_still=True)

# ── toạ độ cho trang (khung 160×200) ──
def px(x, y, z):
    v = world_to_camera_view(sc, cam, Vector((x * S, y * S, z * SZ)))
    return round(v.x * 160, 1), round((1 - v.y) * 200, 1)
for ten, (x, y, z) in zip(('TIP_L', 'TIP_R'), CHOT): print(ten, px(x, y, z))
print('REST', px(0, 37.5, 5))
print('Đã ghi', RA)
