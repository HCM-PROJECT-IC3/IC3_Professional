# Robot "Ram" — bạn chỉ cách làm bài ở trang chủ, cổng Xác minh trường và lúc làm bài (js/tro-giup/ram.js), 28/12/2026.
# Hình lấy từ đồ thật của môn Tin học: thân là một thanh RAM (mạch xanh, chip đen, hàng chân tiếp xúc vàng), đầu là một phím
# bàn phím có màn hình, tai là nút xoay, ăng-ten là sợi dây có đầu cắm USB, giày đế dày. Đồ chơi nhựa mịn, ánh sáng mềm.
# Kết xuất sẵn thành các khung hình (Cycles, nền trong) → trang chỉ đổi khung, máy không có card hình vẫn chạy.
#
# Chạy:  blender -b -P scripts/blender/robot-ram.py -- <thư mục ra> [dong_tac,dong_tac...] [cỡ %]
# Ra:    <thư mục ra>/<động tác>-<số>.png ; ghép tấm: python scripts/blender/ghep-ram.py <thư mục ra>
import bpy, math, os, sys
from mathutils import Vector

TS = sys.argv[sys.argv.index('--') + 1:]
RA = os.path.abspath(TS[0])
CHI = [x for x in (TS[1] if len(TS) > 1 else '').split(',') if x]
CO = int(TS[2]) if len(TS) > 2 else 100
W, H = 300, 380
os.makedirs(RA, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
rad = math.radians

def lin(h):
    h = h.lstrip('#')
    return tuple((x / 12.92) if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))) + (1,)

def vl(ten, mau, nham=.38, kl=0, sang=0):
    m = bpy.data.materials.new(ten); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = lin(mau); b.inputs['Roughness'].default_value = nham; b.inputs['Metallic'].default_value = kl
    if sang: b.inputs['Emission Color'].default_value = lin(mau); b.inputs['Emission Strength'].default_value = sang
    return m

V = {'vo': vl('vo', '#f6f4ee', .32), 'vo2': vl('vo2', '#d9e3ec', .4), 'man': vl('man', '#17283a', .18), 'mat': vl('mat', '#ffe39a', .5, 0, .9), 'ma': vl('ma', '#ff8a6b', .5, 0, .35),
     'mach': vl('mach', '#2f9a68', .34), 'mach2': vl('mach2', '#23784f', .4), 'chip': vl('chip', '#26303c', .42), 'chu': vl('chu', '#ffffff', .5, 0, .35), 'vang': vl('vang', '#f0b93a', .26, .55),
     'cam': vl('cam', '#ea6a4c', .34), 'lam': vl('lam', '#2f7fc4', .34), 'khop': vl('khop', '#3b4a5a', .45), 'de': vl('de', '#f6f4ee', .5), 'bac': vl('bac', '#c9d3dc', .25, .75)}

def trong(ten, cha=None, tai=(0, 0, 0)):
    e = bpy.data.objects.new(ten, None); sc.collection.objects.link(e); e.location = tai; e.parent = cha
    return e

def xong(o, ten, m, cha, tai=(0, 0, 0), vat=0, doan=5, min_=True):
    o.name = ten; o.data.materials.clear(); o.data.materials.append(V[m]); o.parent = cha; o.location = tai
    if vat:
        k = o.modifiers.new('v', 'BEVEL'); k.width = vat; k.segments = doan; k.limit_method = 'ANGLE'
    if min_:
        for p in o.data.polygons: p.use_smooth = True
    return o

def hop(ten, m, cha, tai, co, vat=.1, thon=0):
    """Hộp bo góc; thon: thu mặt trên lại (dáng phím)."""
    bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object
    for v in o.data.vertices:
        k = 1 - thon if v.co.z > 0 else 1
        v.co = Vector((v.co.x * co[0] * k, v.co.y * co[1] * k, v.co.z * co[2]))
    return xong(o, ten, m, cha, tai, vat)

def cau(ten, m, cha, tai, co):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=20, radius=1); o = bpy.context.object
    for v in o.data.vertices: v.co = Vector((v.co.x * co[0], v.co.y * co[1], v.co.z * co[2]))
    return xong(o, ten, m, cha, tai)

def tru(ten, m, cha, tai, r, dai, xoay=(0, 0, 0), vat=.03):
    bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=r, depth=dai); o = bpy.context.object
    xong(o, ten, m, cha, tai, vat, 4); o.rotation_euler = xoay
    return o

def day(ten, m, cha, diem, day_):
    c = bpy.data.curves.new(ten, 'CURVE'); c.dimensions = '3D'; c.bevel_depth = day_; c.bevel_resolution = 5; c.use_fill_caps = True
    s = c.splines.new('BEZIER'); s.bezier_points.add(len(diem) - 1)
    for p, d in zip(s.bezier_points, diem): p.co = d; p.handle_left_type = p.handle_right_type = 'AUTO'
    o = bpy.data.objects.new(ten, c); sc.collection.objects.link(o); c.materials.append(V[m]); o.parent = cha
    return o

# ── Dựng người (mặt nhìn về -Y) ──
goc = trong('goc'); than = trong('than', goc, (0, 0, .62)); dau = trong('dau', than, (0, 0, 1.2)); mat = trong('mat', dau)
# thân: thanh RAM
hop('mach', 'mach', than, (0, 0, .58), (1.3, .62, 1.08), .13)
hop('mach-vien', 'mach2', than, (0, 0, .1), (1.2, .54, .2), .06)
for i in range(7): hop(f'chan{i}', 'vang', than, ((i - 3) * .158, -.262, .1), (.1, .06, .22), .018)
hop('chip', 'chip', than, (0, -.32, .7), (.86, .1, .46), .05)
for s in (-1, 1):
    for i in range(4): hop(f'rang{s}{i}', 'bac', than, ((i - 1.5) * .2, -.32, .7 + s * .255), (.075, .06, .06), .012)
bpy.ops.object.text_add(); t = bpy.context.object; t.data.body = 'RAM'; t.data.size = .33; t.data.align_x = 'CENTER'; t.data.align_y = 'CENTER'; t.data.extrude = .012
try: t.data.font = bpy.data.fonts.load('C:/Windows/Fonts/arialbd.ttf')
except Exception: pass
t.data.materials.append(V['chu']); t.parent = than; t.location = (0, -.378, .7); t.rotation_euler = (rad(90), 0, 0)
hop('lung', 'vo2', than, (0, .36, .62), (.8, .2, .62), .08)
tru('co', 'khop', than, (0, 0, 1.16), .2, .2)
# đầu: phím bàn phím có màn hình
hop('de-phim', 'vo2', dau, (0, 0, .16), (1.82, 1.36, .3), .14)
hop('phim', 'vo', dau, (0, 0, .68), (1.74, 1.28, 1.14), .27, .1)
hop('vien', 'vo2', dau, (0, -.575, .64), (1.36, .12, .88), .055).rotation_euler = (rad(-3), 0, 0)
hop('man', 'man', dau, (0, -.625, .64), (1.24, .1, .76), .05).rotation_euler = (rad(-3), 0, 0)
Y = -.69
matT = [hop(f'mat{s}', 'mat', mat, (s * .27, Y + .062, .72), (.165, .15, .29), .07) for s in (-1, 1)]
def cung(ten, r, y0, a0, a1, m='mat', d=.024, x=0):
    return day(ten, m, mat, [(x + r * math.cos(rad(a)), Y - .005, y0 + r * math.sin(rad(a))) for a in [a0 + (a1 - a0) * i / 6 for i in range(7)]], d)
matC = [cung(f'cuoi{s}', .115, .66, 20, 160, x=s * .27, d=.032) for s in (-1, 1)]          # mắt cười ^ ^
mieng = {'cuoi': cung('m-cuoi', .17, .54, 205, 335), 'ha': cau('m-ha', 'mat', mat, (0, Y, .43), (.11, .02, .075)), 'to': cau('m-to', 'mat', mat, (0, Y, .49), (.16, .02, .17)),
         'nho': hop('m-nho', 'mat', mat, (.05, Y, .43), (.13, .03, .045), .012), }
for v in mieng['to'].data.vertices: v.co.z = min(v.co.z, .012)          # miệng cười há: nửa dưới hình tròn
for s in (-1, 1): cau(f'ma{s}', 'ma', mat, (s * .47, Y + .015, .5), (.075, .02, .045))
for s in (-1, 1):
    tru(f'tai{s}', 'cam', dau, (s * .92, 0, .66), .3, .2, (0, rad(90), 0), .06); tru(f'nut{s}', 'vo', dau, (s * 1.02, 0, .66), .15, .08, (0, rad(90), 0), .03)
# ăng-ten USB
ang = trong('ang', dau, (0, 0, 1.22)); tru('chan-ang', 'khop', ang, (0, 0, .02), .13, .08)
day('day', 'khop', ang, [(0, 0, 0), (.02, 0, .16), (.12, 0, .26), (.2, 0, .36)], .045)
usb = trong('usb', ang, (.24, 0, .42)); usb.rotation_euler = (0, rad(32), 0)
hop('usb-than', 'lam', usb, (0, 0, .05), (.27, .17, .22), .04); hop('usb-dau', 'bac', usb, (0, 0, .27), (.2, .12, .24), .014)
for s in (-1, 1): hop(f'usb-lo{s}', 'chip', usb, (s * .05, -.058, .3), (.05, .02, .05), .003)
# tay: vai → khuỷu → bàn tay
tay = {}
for s, k in ((-1, 'T'), (1, 'P')):
    vai = trong('vai' + k, than, (s * .72, 0, .9)); cau('khop-vai' + k, 'khop', vai, (0, 0, 0), (.15, .15, .15))
    tru('bap' + k, 'vo', vai, (s * .02, 0, -.2), .1, .3, (0, 0, 0), .04)
    kh = trong('khuyu' + k, vai, (s * .02, 0, -.38)); cau('khop-kh' + k, 'khop', kh, (0, 0, 0), (.105, .105, .105))
    tru('cang' + k, 'vo', kh, (0, 0, -.16), .12, .24, (0, 0, 0), .05)
    cau('ban' + k, 'cam', kh, (0, 0, -.36), (.15, .15, .16)); cau('cai' + k, 'cam', kh, (-s * .13, -.05, -.31), (.06, .06, .09))
    ngon = tru('ngon' + k, 'cam', kh, (0, 0, -.52), .052, .22, (0, 0, 0), .045); ngon.hide_render = True
    tay[k] = (vai, kh, ngon)
# chân + giày
chan = {}
for s, k in ((-1, 'T'), (1, 'P')):
    c = trong('chan' + k, goc, (s * .31, 0, .62)); tru('ong' + k, 'khop', c, (0, 0, -.12), .13, .34)
    hop('giay' + k, 'lam', c, (0, -.1, -.4), (.46, .72, .32), .13); hop('de' + k, 'de', c, (0, -.1, -.54), (.5, .78, .13), .05)
    chan[k] = c

# ── Ánh sáng mềm + máy quay ──
wo = bpy.data.worlds.new('w'); sc.world = wo; wo.use_nodes = True; wo.node_tree.nodes['Background'].inputs[0].default_value = lin('#dbe8f4'); wo.node_tree.nodes['Background'].inputs[1].default_value = .62
def den(tai, nang, co, mau='#ffffff'):
    l = bpy.data.lights.new('d', 'AREA'); l.energy = nang; l.size = co; l.color = lin(mau)[:3]
    o = bpy.data.objects.new('d', l); sc.collection.objects.link(o); o.location = tai; o.rotation_euler = (Vector((0, 0, 1.4)) - Vector(tai)).to_track_quat('-Z', 'Y').to_euler()
den((-3.6, -4.6, 5.4), 250, 3, '#fff6ea'); den((4.4, -2.6, 2.6), 90, 3, '#e4f0ff'); den((1.6, 4, 4.6), 260, 2.4)
cam = bpy.data.cameras.new('c'); cam.lens = 85; co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co
co.location = (0, -12, 2.7); co.rotation_euler = (Vector((0, 0, 1.86)) - co.location).to_track_quat('-Z', 'Y').to_euler()

# ── Tư thế ──
def dat(yaw=0, nhun=0, bep=0, nghieng=0, dyaw=0, dpit=0, drol=0, tT=(12, 0, 14), tP=(12, 0, 14), kT=18, kP=18, mo=1, mieng_='cuoi', cuoi=0, ang_=0, chi=0, lx=0, ly=0, co_chan=0, xoayP=0):
    """tT/tP: (đưa ra trước, xoay, dang ngang) của vai, độ; kT/kP: gập khuỷu; mo: độ mở mắt; bep: nhún người; co_chan: co chân khi nhảy."""
    goc.rotation_euler = (0, 0, rad(yaw)); goc.location = (0, 0, nhun)
    than.location = (0, 0, .62 - bep); than.rotation_euler = (0, rad(nghieng), 0); than.scale = (1 + bep * .25, 1 + bep * .25, 1 - bep * .35)
    dau.rotation_euler = (rad(dpit), rad(drol), rad(dyaw)); ang.rotation_euler = (0, rad(ang_), 0)
    for s, k, v, g in ((-1, 'T', tT, kT), (1, 'P', tP, kP)):
        vai, kh, _ = tay[k]; vai.rotation_euler = (rad(-v[0]), rad(-s * v[2]), rad(v[1])); kh.rotation_euler = (rad(-g), rad(-s * (xoayP if k == 'P' else 0)), 0)
    tay['P'][2].hide_render = not chi
    for s, k in ((-1, 'T'), (1, 'P')):
        chan[k].scale = (1, 1, 1 - bep * .6); chan[k].location = (s * .31, 0, .62 - bep * .55 + co_chan * .1); chan[k].rotation_euler = (rad(co_chan * 22), 0, 0)
    for o, c in zip(matT, matC): o.hide_render = bool(cuoi); c.hide_render = not cuoi; o.scale = (1, 1, max(.12, mo))
    mat.location = (lx * .05, 0, ly * .05)
    for n, o in mieng.items(): o.hide_render = n != mieng_

e = lambda x: x * x * (3 - 2 * x)
s2 = lambda i, n, k=1: math.sin(2 * math.pi * k * i / n)
def tron(a, b, u):
    r = {}
    goc_ = dict(yaw=0, nhun=0, bep=0, nghieng=0, dyaw=0, dpit=0, drol=0, tT=(12, 0, 14), tP=(12, 0, 14), kT=18, kP=18, ang_=0, co_chan=0, lx=0, ly=0, xoayP=0)
    for k, v in goc_.items():
        x, y = a.get(k, v), b.get(k, v)
        r[k] = tuple(p + (q - p) * u for p, q in zip(x, y)) if isinstance(v, tuple) else x + (y - x) * u
    return r

def nhin(i):  # 0..8: người và đầu quay theo con trỏ, khung 4 = nhìn thẳng (dáng đứng chờ)
    u = (i - 4) / 4; dat(yaw=u * 16, dyaw=u * 30, dpit=-abs(u) * 2, lx=u * 1.1, ang_=-u * 10)
def chop(i): dat(mo=(.5, .1, .5)[i], ly=-.2)
def vay(i):
    n = 12; u = e(min(1, i / 2.5)) if i < 9 else e((n - i) / 3)
    p = tron({}, dict(tP=(14, 0, 92), kP=4, xoayP=68 + 26 * s2(i, 4), nghieng=-3, drol=6, ang_=9 * s2(i, 6), nhun=0), u); dat(**p, mieng_='to' if 1 < i < 10 else 'cuoi', cuoi=1 if 2 < i < 9 else 0)
def noi(i):
    dat(dpit=4 * s2(i, 8), drol=3 * s2(i, 8), tT=(34 + 10 * s2(i, 8), 0, 16), kT=62, tP=(30 - 10 * s2(i, 8), 0, 16), kP=58, mieng_=('ha', 'to', 'cuoi', 'ha', 'to', 'ha', 'cuoi', 'ha')[i], ang_=5 * s2(i, 4))
def nghi(i):
    u = e(min(1, (i + 1) / 3)); p = tron({}, dict(tP=(62, 0, -26), kP=104, drol=9, dpit=-7, dyaw=-8, lx=-.9 + .25 * s2(i, 8), ly=1.3, ang_=14 * s2(i, 8)), u); dat(**p, mieng_='nho', mo=.85)
def vui(i):
    n = 14
    if i < 2: dat(bep=(.1, .2)[i], tT=(-10, 0, 20), tP=(-10, 0, 20), mieng_='cuoi', cuoi=1); return
    if i > 11: dat(bep=(.16, .06)[i - 12], cuoi=1, mieng_='to', tT=(10, 0, 34), tP=(10, 0, 34)); return
    u = (i - 1.5) / 10; dat(yaw=360 * e(u), nhun=.42 * math.sin(math.pi * u), tT=(4, 0, 118), tP=(4, 0, 118), kT=12, kP=12, co_chan=math.sin(math.pi * u), cuoi=1, mieng_='to', ang_=-14 * math.sin(2 * math.pi * u))
def chi(i):  # chỉ tay sang bên phải của người xem
    u = e(min(1, (i + 1) / 4)); p = tron({}, dict(yaw=14, dyaw=18, tP=(20, 0, 88), kP=4, nghieng=-4, drol=-4, lx=.8, ang_=-8, tT=(8, 0, 20)), u)
    dat(**p, chi=i > 0, mieng_='to' if i in (2, 3) else 'cuoi')

DT = {'nhin': (nhin, 9), 'chop': (chop, 3), 'vay': (vay, 12), 'noi': (noi, 8), 'nghi': (nghi, 8), 'vui': (vui, 14), 'chi': (chi, 6)}
sc.render.engine = 'CYCLES'; sc.cycles.samples = 48; sc.cycles.use_denoising = True
try:
    pf = bpy.context.preferences.addons['cycles'].preferences
    for loai in ('OPTIX', 'CUDA', 'HIP', 'ONEAPI'):
        try:
            pf.compute_device_type = loai; pf.get_devices()
            if [d for d in pf.devices if d.type == loai]:
                for d in pf.devices: d.use = d.type == loai
                sc.cycles.device = 'GPU'; print('GPU', loai); break
        except Exception: pass
except Exception as x: print('CPU', x)
sc.render.film_transparent = True; sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = W, H, CO
sc.view_settings.view_transform = 'Standard'; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
sc.render.use_persistent_data = True
for ten, (f, n) in DT.items():
    if CHI and ten not in CHI and not any(c.startswith(ten + ':') for c in CHI): continue
    chon = [int(x) for c in CHI if c.startswith(ten + ':') for x in c.split(':')[1].split('+')] or range(n)
    for i in chon:
        f(i); sc.render.filepath = os.path.join(RA, f'{ten}-{i:02d}.png'); bpy.ops.render.render(write_still=True)
print('XONG')
