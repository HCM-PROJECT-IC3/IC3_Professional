# Giai đoạn 1 (KE-HOACH.md): dựng chuyến tham quan sân trường bằng máy quay Blender, xuất cho web.
# Cần có trước (giai đoạn 0): node scripts/blender/xuat-san.mjs && blender -b -P scripts/blender/nhap-san.py
# Chạy:
#   blender -b -P scripts/blender/may-quay.py                       dựng máy quay theo bảng CHANG bên dưới, xuất JSON
#   blender -b -P scripts/blender/may-quay.py -- --xem              như trên, chụp thêm ảnh đất sét giữa mỗi chặng (ra/tq-*.png)
#   blender -b scripts/blender/ra/may-quay.blend -P scripts/blender/may-quay.py -- --giu
#                                                                   đã chỉnh tay khung khoá trong Blender: chỉ lấy mẫu lại
# Ra:  data/may-quay-blender.json   (web đọc: js/arena/san3d/s3-may.js M.bay)
#      scripts/blender/ra/may-quay.blend  (cảnh đất sét + máy MayThamQuan + điểm nhìn NhinThamQuan + mốc chặng trên dòng thời gian)
# Toạ độ trong bảng là toạ độ WEB (mét, Y lên, giống js/arena/san3d), script tự đổi sang Blender (Z lên): (x, y, z) → (x, −z, y).
import bpy, json, math, os, sys
from mathutils import Vector

DAY = os.path.dirname(os.path.abspath(__file__))
GOC = os.path.dirname(os.path.dirname(DAY))
RA = os.path.join(DAY, 'ra')
ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
GIU, XEM = '--giu' in ARGS, '--xem' in ARGS
FPS = 24

# Mỗi chặng: id (khớp mã phòng trong arena-ban-core.js), rồi các khung khoá (giây, vị trí máy, điểm nhìn, góc nhìn dọc).
# Khung khoá đầu của chặng là lúc máy tới nơi; khung cuối là hết chặng (máy trôi chậm trong lúc em đọc chữ, chừng 3 giây).
# Khung sân trên web có thể rộng tới 2.5:1 (máy tính) hoặc hẹp 1:2 (điện thoại, web tự mở rộng góc nhìn): giữ vật cản xa trục nhìn.
# Thầy cô cúi chào ở chặng của mình (arena-san.js CHAO_TQ): cô chủ nhiệm (−15.4, 2.55), thầy Tin (−4.52, 1.19), cô thủ thư (5.9, 1.53).
# Cửa phòng (chân cửa) theo toạ độ web: lớp −13.17, tin −7.05, thay đồ 4.34, thư viện 7.05; mặt tường ở z ≈ 0.
CHANG = [
    ('san', [(0.0, (0, 10.0, 26.0), (0, 2.0, 0.0), 40),
             (3.2, (0, 3.4, 13.5), (0, 2.0, 0.0), 38),
             (5.4, (0.4, 3.2, 12.6), (0, 2.0, 0.0), 38)]),
    ('lop', [(7.8, (-13.9, 2.2, 5.6), (-13.9, 1.5, 0.6), 38),    # cửa lớp và cô chủ nhiệm (x −15.4) cùng trong khung; cây bàng (x −9.47) ở ngoài
             (10.6, (-13.8, 2.1, 5.1), (-13.9, 1.5, 0.6), 38)]),
    ('tin', [(12.6, (-6.6, 2.3, 6.6), (-7.05, 1.5, 0.3), 38),    # nhìn thẳng cửa: cây bàng đứng ở mép trái, không che cửa
             (15.4, (-6.9, 2.15, 6.0), (-7.05, 1.5, 0.3), 38)]),
    ('tu',  [(17.8, (2.6, 1.9, 4.9), (4.34, 1.3, 0.6), 38),
             (20.6, (2.8, 1.85, 4.5), (4.34, 1.3, 0.6), 38)]),
    ('tv',  [(22.4, (9.2, 2.1, 6.0), (7.05, 1.6, 0.3), 38),
             (25.6, (9.0, 2.0, 5.4), (7.05, 1.6, 0.3), 38)]),
]


def web_b(p):
    return Vector((p[0], -p[2], p[1]))


def b_web(v):
    return [round(v.x, 3), round(v.z, 3), round(-v.y, 3)]


def cac_duong(act, ob):
    """Đường cong của một action, cả Blender 5 (action có khe) lẫn bản cũ."""
    if hasattr(act, 'fcurves') and len(getattr(act, 'fcurves', [])):
        return list(act.fcurves)
    from bpy_extras import anim_utils
    slot = ob.animation_data.action_slot if ob.animation_data else None
    cb = anim_utils.action_get_channelbag_for_slot(act, slot) if slot else None
    return list(cb.fcurves) if cb else []


def mem(ob):
    """Đường cong Bézier mềm, có đà ở đầu và cuối chặng (không giật khi máy tới nơi)."""
    ad = ob.animation_data
    if not ad or not ad.action:
        return
    for fc in cac_duong(ad.action, ob):
        for k in fc.keyframe_points:
            k.interpolation = 'BEZIER'
            k.handle_left_type = k.handle_right_type = 'AUTO_CLAMPED'
            k.easing = 'AUTO'


if not GIU:
    tep = os.path.join(RA, 'san-truong.blend')
    if not os.path.exists(tep):
        sys.exit('Thiếu ra/san-truong.blend: chạy giai đoạn 0 trước (xuat-san.mjs rồi nhap-san.py).')
    bpy.ops.wm.open_mainfile(filepath=tep)
    sc = bpy.data.scenes['SanTrong']
    bpy.context.window.scene = sc
    sc.render.fps = FPS
    cam_d = bpy.data.cameras.new('MayThamQuan')
    cam_d.sensor_fit = 'VERTICAL'
    cam_d.clip_start, cam_d.clip_end = 0.15, 420
    cam = bpy.data.objects.new('MayThamQuan', cam_d)
    nhin = bpy.data.objects.new('NhinThamQuan', None)
    nhin.empty_display_type = 'SPHERE'
    nhin.empty_display_size = 0.25
    for o in (cam, nhin):
        sc.collection.objects.link(o)
    tt = cam.constraints.new('TRACK_TO')
    tt.target = nhin
    tt.track_axis, tt.up_axis = 'TRACK_NEGATIVE_Z', 'UP_Y'
    sc.timeline_markers.clear()
    for cid, ks in CHANG:
        sc.timeline_markers.new(cid, frame=round(ks[0][0] * FPS) + 1)
        for t, vi, nh, goc in ks:
            f = round(t * FPS) + 1
            cam.location = web_b(vi)
            cam.keyframe_insert('location', frame=f)
            nhin.location = web_b(nh)
            nhin.keyframe_insert('location', frame=f)
            cam_d.angle_y = math.radians(goc)
            cam_d.keyframe_insert('lens', frame=f)
    for o in (cam, nhin, cam_d):
        mem(o)
    sc.camera = cam
    sc.frame_start, sc.frame_end = 1, round(CHANG[-1][1][-1][0] * FPS) + 1
else:
    sc = bpy.context.scene
    cam = bpy.data.objects['MayThamQuan']
    nhin = bpy.data.objects['NhinThamQuan']
    FPS = sc.render.fps

# ── lấy mẫu từng khung: vị trí máy, điểm nhìn, góc nhìn dọc ──
vi, nh, goc = [], [], []
for f in range(sc.frame_start, sc.frame_end + 1):
    sc.frame_set(f)
    vi.append(b_web(cam.matrix_world.translation))
    nh.append(b_web(nhin.matrix_world.translation))
    goc.append(round(math.degrees(cam.data.angle_y), 2))
# chặng: tu = khung máy tới nơi (mốc trên dòng thời gian), den = khung khoá cuối trước mốc sau (hết lúc đứng xem);
# từ den của chặng này tới tu của chặng sau là lúc máy bay sang chỗ mới
mk = sorted(sc.timeline_markers, key=lambda m: m.frame)
khoa = sorted({round(k.co.x) for fc in cac_duong(cam.animation_data.action, cam) for k in fc.keyframe_points})
chuong = []
for i, m in enumerate(mk):
    het = mk[i + 1].frame if i + 1 < len(mk) else sc.frame_end + 1
    den = max([f for f in khoa if m.frame <= f < het] or [m.frame])
    chuong.append({'id': m.name, 'tu': m.frame - sc.frame_start, 'den': den - sc.frame_start})
# ── Giai đoạn 2: Bản đồ kiểu nhà búp bê. Góc máy BAN nhìn chéo từ trên cao (mái được nhấc đi trên web), rồi XUONG: đường bay từ
# góc Bản đồ xuống cửa từng phòng khi em bấm thẻ phòng. Luôn dựng lại từ bảng này (kể cả --giu), xem trong cảnh ở bộ BanDo. ──
BAN = ((0, 17.5, 17.0), (0, 0.4, -1.6), 40)     # khung rộng (máy tính); khung hẹp hơn 1.6:1 thì web dùng góc cũ, thẻ thu thành hàng Đi nhanh
CUA = {'lop': -13.17, 'tin': -7.05, 'tv': 7.05, 'tt': 13.17}
XUONG_GIAY = 1.6


def duong(ten, khoa):
    """Dựng một máy quay có khung khoá (giây, vị trí, điểm nhìn, góc) trong bộ BanDo, lấy mẫu từng khung → {vi, nhin, goc}."""
    bo = bpy.data.collections.get('BanDo') or bpy.data.collections.new('BanDo')
    if bo.name not in sc.collection.children: sc.collection.children.link(bo)
    for cu in [o for o in bo.objects if o.name in (ten, 'Nhin' + ten)]: bpy.data.objects.remove(cu, do_unlink=True)
    cd = bpy.data.cameras.new(ten); cd.sensor_fit = 'VERTICAL'; cd.clip_start, cd.clip_end = 0.15, 420
    c = bpy.data.objects.new(ten, cd); e = bpy.data.objects.new('Nhin' + ten, None); e.empty_display_size = 0.2
    bo.objects.link(c); bo.objects.link(e)
    t = c.constraints.new('TRACK_TO'); t.target = e; t.track_axis, t.up_axis = 'TRACK_NEGATIVE_Z', 'UP_Y'
    for gi, v, n, g in khoa:
        f = round(gi * FPS) + 1
        c.location = web_b(v); c.keyframe_insert('location', frame=f); e.location = web_b(n); e.keyframe_insert('location', frame=f)
        cd.angle_y = math.radians(g); cd.keyframe_insert('lens', frame=f)
    for o in (c, e, cd): mem(o)
    out = {'vi': [], 'nhin': [], 'goc': []}
    for f in range(1, round(khoa[-1][0] * FPS) + 2):
        sc.frame_set(f)
        out['vi'].append(b_web(c.matrix_world.translation)); out['nhin'].append(b_web(e.matrix_world.translation)); out['goc'].append(round(math.degrees(cd.angle_y), 2))
    return out


ban = {'vi': list(BAN[0]), 'nhin': list(BAN[1]), 'goc': BAN[2]}
xuong = {}
for k, x in CUA.items():
    # bay vòng lên trên phòng rồi sà xuống trước cửa: không xuyên qua tán cây bàng (x ±9.47) nằm giữa đường thẳng
    xuong[k] = duong('Xuong_' + k, [(0, BAN[0], BAN[1], BAN[2]),
                                     (0.8, (x * 0.85, 8.5, 10.5), (x, 1.0, -0.6), 39),
                                     (XUONG_GIAY, (x, 1.95, 4.4), (x, 1.35, 0.0), 38)])
# ── Giai đoạn 3: tham quan bên trong phòng. Góc máy từng chặng lấy thẳng từ js/arena/arena-tq-core.js (một nguồn, web và
# Blender không lệch nhau). Blender nối các chặng bằng đường cong: giữa hai chặng máy lùi ra sau một chút và nhấc lên, như
# người cầm máy bước lùi rồi đi tới, không lao thẳng qua bàn ghế. Toạ độ phòng tính bằng cm, tường ở x ±500, cuối phòng z −800. ──
import subprocess
PHONG_KHUNG = 16                                   # số khung mỗi đoạn chuyển chặng (web nội suy giữa các khung)
LO = os.path.join(GOC, 'js', 'arena', 'arena-tq-core.js').replace('\\', '/')
GOC_PHONG = json.loads(subprocess.run(['node', '-e', "const T=require('%s');const o={};for(const id of Object.keys(T.PHONG))o[id]=T.chuong(id,{}).map(c=>c.cam);process.stdout.write(JSON.stringify(o))" % LO],
                                      capture_output=True, text=True, check=True).stdout)


def phong_b(c):
    """[x, y, z, quay phải, cúi] (cm, độ) → vị trí Blender (m) và góc Euler của máy quay."""
    return Vector((c[0] / 100, -c[2] / 100, c[1] / 100)), (math.radians(90 - c[4]), 0, math.radians(-c[3]))


def phong_web(ob):
    v, r = ob.matrix_world.translation, ob.rotation_euler
    return [round(v.x * 100, 1), round(v.z * 100, 1), round(-v.y * 100, 1), round(-math.degrees(r.z), 1), round(90 - math.degrees(r.x), 1)]


def giua(a, b):
    """Khung khoá giữa hai chặng: lùi ngược hướng nhìn và nhấc lên theo quãng đường, kẹp trong bốn bức tường."""
    d = math.dist(a[:3], b[:3]); q = math.radians((a[3] + b[3]) / 2); lui = min(60, .18 * d)
    x = (a[0] + b[0]) / 2 - math.sin(q) * lui; z = (a[2] + b[2]) / 2 + math.cos(q) * lui; y = max(a[1], b[1]) + min(35, .1 * d)
    return [max(-470, min(470, x)), max(60, min(315, y)), max(-770, min(420, z)), (a[3] + b[3]) / 2, (a[4] + b[4]) / 2]


phong = {}
bo = bpy.data.collections.get('PhongTq') or bpy.data.collections.new('PhongTq')
if bo.name not in sc.collection.children: sc.collection.children.link(bo)
for pid, ds in GOC_PHONG.items():
    ten = 'Phong_' + pid
    for cu in [o for o in bo.objects if o.name == ten]: bpy.data.objects.remove(cu, do_unlink=True)
    cd = bpy.data.cameras.new(ten); cd.sensor_fit = 'VERTICAL'; c = bpy.data.objects.new(ten, cd); bo.objects.link(c); c.rotation_mode = 'XYZ'
    khoa = []
    for i, g in enumerate(ds):
        khoa.append((i * PHONG_KHUNG, g))
        if i + 1 < len(ds): khoa.append((i * PHONG_KHUNG + PHONG_KHUNG / 2, giua(g, ds[i + 1])))
    for f, g in khoa:
        c.location, c.rotation_euler = phong_b(g); c.keyframe_insert('location', frame=f + 1); c.keyframe_insert('rotation_euler', frame=f + 1)
    mem(c)
    doan = []
    for i in range(len(ds) - 1):
        m = []
        for k in range(PHONG_KHUNG + 1):
            sc.frame_set(i * PHONG_KHUNG + k + 1); m.append(phong_web(c))
        doan.append(m)
    phong[pid] = doan
sc.frame_set(sc.frame_start)
ra = {'nguon': 'Blender %s · scripts/blender/may-quay.py' % bpy.app.version_string, 'fps': FPS, 'chuong': chuong, 'vi': vi, 'nhin': nh, 'goc': goc, 'ban': ban, 'xuong': xuong, 'phong': phong}
with open(os.path.join(GOC, 'data', 'may-quay-blender.json'), 'w', encoding='utf-8') as fh:
    json.dump(ra, fh, ensure_ascii=False, separators=(',', ':'))

if XEM:
    sc.render.resolution_x, sc.render.resolution_y = 960, 540
    for c in chuong:
        sc.frame_set(sc.frame_start + (c['tu'] + c['den']) // 2)
        sc.render.filepath = os.path.join(RA, 'tq-%s.png' % c['id'])
        bpy.ops.render.render(write_still=True)
if XEM:  # góc Bản đồ, không mái (nhà búp bê), khung 2.2:1 như sân trên máy tính
    an = [o for o in sc.objects if o.type == 'MESH' and o.name.split('.')[0] in ('mai', 'maiS', 'maiT', 'maiN')]
    for o in an: o.hide_render = True
    m = bpy.data.objects['Xuong_tin']; sc.camera = m; sc.frame_set(1); sc.render.resolution_x, sc.render.resolution_y = 1100, 500
    sc.render.filepath = os.path.join(RA, 'bd-ban.png'); bpy.ops.render.render(write_still=True)
    for o in an: o.hide_render = False
    sc.camera = cam
if not GIU:
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(RA, 'may-quay.blend'), compress=True)
print('Xong: data/may-quay-blender.json · %d khung, %d chặng: %s · Bản đồ + %d đường xuống phòng · tham quan %d phòng' % (len(vi), len(chuong), ', '.join('%s %d–%d' % (c['id'], c['tu'], c['den']) for c in chuong), len(xuong), len(phong)))
