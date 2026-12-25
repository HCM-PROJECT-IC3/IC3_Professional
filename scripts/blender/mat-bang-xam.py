# Dựng khối xám của mặt bằng trường (G1, docs/PROMPT-NANG-CAP-3D-RPG.md), theo đúng cách của video mẫu: hộp tường, sàn, cửa,
# chưa có vật liệu; đặt máy quay toàn cảnh → nhà búp bê → sà vào từng phòng; chụp mỗi góc một ảnh đất sét để duyệt bố cục.
# Dữ liệu lấy thẳng từ js/arena/san3d/s3-mat-bang.js (qua node), nên khối xám, web và bản vẽ SVG dùng chung một mặt bằng.
#   blender -b -P scripts/blender/mat-bang-xam.py            → scripts/blender/ra/xam-*.png, ra/mat-bang-xam.blend
# Toạ độ: web (x, y lên, z về cổng) → Blender (x, -z, y), giống nhap-san.py.
import bpy, json, os, subprocess, math

GOC = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
RA = os.path.join(GOC, 'scripts', 'blender', 'ra')
os.makedirs(RA, exist_ok=True)
LO = os.path.join(GOC, 'js', 'arena', 'san3d', 's3-mat-bang.js').replace('\\', '/')
MB = json.loads(subprocess.run(['node', '-e', "const M=require('%s');process.stdout.write(JSON.stringify({KHU:M.KHU,PHONG:M.PHONG,NUT:M.NUT,CANH:M.CANH,MOC:M.MOC}))" % LO],
                               capture_output=True, text=True, check=True, encoding='utf-8').stdout)
MOC = MB['MOC']
CAO, DAY, NEN = 3.24, 0.2, 0.30   # tường cao tới mái, bề dày tường, nền hiên và phòng cao 30 cm


def b(x, z, y=0.0):
    return (x, -z, y)


def hop(ten, x1, z1, x2, z2, y1, y2):
    """Hộp theo khung web [x1..x2] × [z1..z2] × [y1..y2]."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=b((x1 + x2) / 2, (z1 + z2) / 2, (y1 + y2) / 2))
    o = bpy.context.object
    o.name = ten
    o.scale = (max(x2 - x1, .02), max(z2 - z1, .02), max(y2 - y1, .02))
    return o


def tuong_ngang(ten, x1, x2, z, cua):
    """Tường chạy theo x ở z, chừa ô cửa (x giữa, rộng 1.6 m, cao 2.6 m)."""
    moc = sorted([x1, x2] + [c - .8 for c in cua] + [c + .8 for c in cua])
    for i in range(0, len(moc) - 1):
        a, c = moc[i], moc[i + 1]
        giua = (a + c) / 2
        if any(abs(giua - x) < .8 for x in cua):
            hop('%s_tren_%d' % (ten, i), a, z - DAY / 2, c, z + DAY / 2, NEN + 2.6, CAO)
        else:
            hop('%s_%d' % (ten, i), a, z - DAY / 2, c, z + DAY / 2, NEN, CAO)


bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'BLENDER_WORKBENCH'
sh = sc.display.shading
sh.light, sh.color_type, sh.single_color = 'STUDIO', 'SINGLE', (0.82, 0.81, 0.79)
sh.show_cavity, sh.cavity_type, sh.show_shadows, sh.shadow_intensity = True, 'BOTH', True, 0.35
sc.world = bpy.data.worlds.new('Troi')
sc.world.color = (0.93, 0.93, 0.92)

# ── nền: sân, phố, vườn sau ──
for k in MB['KHU']:
    h = k['hop']
    y = NEN if k['id'] in ('hien', 'day') else 0
    hop('Khu_' + k['id'], h[0], h[1], h[2], h[3], y - .05, y)

# ── dãy phòng: tường trước có cửa, tường sau, vách ngăn, lối thông giữa để trống ──
P = MB['PHONG']
day = [P[i] for i in ('lop', 'tin', 'tv', 'tt')]
for p in day:
    h = p['hop']
    tuong_ngang('Truoc_' + p['id'], h[0], h[2], MOC['TRUOC'], [p['cua']['x']])
    tuong_ngang('Sau_' + p['id'], h[0], h[2], MOC['SAU'], [])
    for x in (h[0], h[2]):
        hop('Vach_%s_%.1f' % (p['id'], x), x - DAY / 2, MOC['SAU'], x + DAY / 2, MOC['TRUOC'], NEN, CAO)
mai = []
for p in day:
    h = p['hop']
    mai.append(hop('Mai_' + p['id'], h[0] - .3, MOC['SAU'] - .3, h[2] + .3, MOC['HIEN'] + .3, CAO, CAO + .18))
# phòng dự kiến ở vườn sau: tường thấp hơn, mái để trống
for id in ('mang', 'dt'):
    h = P[id]['hop']
    tuong_ngang('Truoc_' + id, h[0], h[2], h[3], [P[id]['cua']['x']])
    tuong_ngang('Sau_' + id, h[0], h[2], h[1], [])
    for x in (h[0], h[2]):
        hop('Vach_%s_%.1f' % (id, x), x - DAY / 2, h[1], x + DAY / 2, h[3], 0, CAO)
# cột cờ, bảng tin, phòng thay đồ, cổng
bpy.ops.mesh.primitive_cylinder_add(radius=.05, depth=7.6, location=b(0, .42, 3.9)); bpy.context.object.name = 'CotCo'
bt = P['bt']['hop']; hop('BangTin', bt[0], bt[1], bt[2], bt[3], 0, 2.0)
tu = P['tu']['hop']; hop('PhongThayDo', tu[0], tu[1], tu[2], tu[3], NEN, 2.6)
for s in (-1, 1):
    hop('TruCong_%d' % s, s * 3 - .25, MOC['CONG'] - .25, s * 3 + .25, MOC['CONG'] + .25, 0, 3.2)
    hop('RaoTruoc_%d' % s, s * 18.6 if s < 0 else 3.25, MOC['CONG'] - .1, -3.25 if s < 0 else 18.6, MOC['CONG'] + .1, 0, 1.9)

# ── đường đi: ống mảnh nối các nút (thấy rõ trên ảnh xám) ──
N = MB['NUT']
for a, c in MB['CANH']:
    (x1, z1), (x2, z2) = N[a], N[c]
    y = NEN + .03 if min(z1, z2) < MOC['HIEN'] and max(z1, z2) <= MOC['HIEN'] + .01 else .03
    dai = math.hypot(x2 - x1, z2 - z1)
    bpy.ops.mesh.primitive_cylinder_add(radius=.04, depth=dai, location=b((x1 + x2) / 2, (z1 + z2) / 2, y),
                                        rotation=(0, math.pi / 2, math.atan2(-(z2 - z1), x2 - x1)))
    bpy.context.object.name = 'Duong_%s_%s' % (a, c)


def may(ten, mat, nhin, goc=40):
    """Máy quay ở mat, nhìn vào nhin (toạ độ web x, z, y), bám điểm nhìn bằng Track To."""
    cam = bpy.data.cameras.new(ten); cam.angle = math.radians(goc)
    o = bpy.data.objects.new(ten, cam); sc.collection.objects.link(o)
    o.location = b(*mat)
    dich = bpy.data.objects.new('Nhin_' + ten, None); sc.collection.objects.link(dich)
    dich.location = b(*nhin)
    t = o.constraints.new('TRACK_TO'); t.target = dich; t.track_axis = 'TRACK_NEGATIVE_Z'; t.up_axis = 'UP_Y'
    return o


def chup(o, ten, w=1280, h=720):
    sc.camera = o
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = w, h, 100
    sc.render.filepath = os.path.join(RA, 'xam-%s.png' % ten)
    bpy.ops.render.render(write_still=True)


# máy quay: (x, z, y) web; nhìn (x, z, y)
chup(may('MayToanCanh', (16, 30, 17), (0, -1, 0), 50), 'toan-canh')
for o in mai: o.hide_render = True
chup(may('MayNhaBupBe', (0, 14, 26), (0, -4, 0), 52), 'nha-bup-be')
for p in day:
    x = p['tam']
    chup(may('MayVao_' + p['id'], (p['cua']['x'] + .3, -.5, 1.75), (x - .6, -6.8, 1.2), 68), 'vao-' + p['id'], 960, 540)
for o in mai: o.hide_render = False
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(RA, 'mat-bang-xam.blend'), compress=True)
print('xong: ảnh xam-*.png trong', RA)
