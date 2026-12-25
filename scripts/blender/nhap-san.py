# Giai đoạn 0 (KE-HOACH.md): mở sân trường đã xuất từ web trong Blender, tô kiểu đất sét để dựng máy quay.
# Cần chạy trước: node scripts/blender/xuat-san.mjs
# Chạy:  blender -b -P scripts/blender/nhap-san.py              (dựng lại .blend và chụp ảnh so sánh)
#        blender -P scripts/blender/nhap-san.py                 (mở luôn giao diện để xem)
# Ra (đã bỏ qua trong .gitignore, dựng lại được bất cứ lúc nào):
#   scripts/blender/ra/san-truong.blend   hai cảnh: SanTrong (sân trong, có máy MayMau) và CongTruong (cổng ra phố)
#   scripts/blender/ra/blender-mau.png    ảnh Blender chụp từ MayMau, so với ra/web-mau.webp phải trùng khớp
# Trục: glTF (web) là Y lên, bộ nhập glTF của Blender tự đổi sang Z lên: điểm web (x, y, z) thành Blender (x, -z, y).
import bpy, json, math, os, sys
from mathutils import Vector

DAY = os.path.dirname(os.path.abspath(__file__))
RA = os.path.join(DAY, 'ra')
MAY = json.load(open(os.path.join(RA, 'may-mau.json'), encoding='utf-8'))
DAT_SET = (0.80, 0.79, 0.77)  # xám đất sét như cảnh Blender trong video mẫu


def web_sang_blender(p):
    return Vector((p[0], -p[2], p[1]))


def nhap(canh, tep, ten_bo):
    bpy.context.window.scene = canh
    bo = bpy.data.collections.new(ten_bo)
    canh.collection.children.link(bo)
    lop = bpy.context.view_layer.layer_collection.children[ten_bo]
    bpy.context.view_layer.active_layer_collection = lop
    bpy.ops.import_scene.gltf(filepath=os.path.join(RA, tep))
    return bo


def kieu_dat_set(canh):
    canh.render.engine = 'BLENDER_WORKBENCH'
    sh = canh.display.shading
    sh.light = 'STUDIO'
    sh.color_type = 'SINGLE'      # đổi sang 'VERTEX' để xem màu thật của cảnh web
    sh.single_color = DAT_SET
    sh.show_cavity = True
    sh.cavity_type = 'BOTH'
    sh.show_shadows = True
    sh.shadow_intensity = 0.35
    canh.display.shadow_focus = 0.1
    canh.render.film_transparent = False
    canh.world = canh.world or bpy.data.worlds.new('Troi')
    canh.world.color = (0.93, 0.93, 0.92)


# ── làm sạch tệp trắng ──
bpy.ops.wm.read_factory_settings(use_empty=True)
san = bpy.context.scene
san.name = 'SanTrong'
nhap(san, 'san.glb', 'SanTrong')
cong = bpy.data.scenes.new('CongTruong')
nhap(cong, 'cong.glb', 'CongTruong')
for c in (san, cong):
    kieu_dat_set(c)

# ── máy quay mẫu: cùng vị trí, điểm nhìn, góc nhìn dọc với cảnh web ──
bpy.context.window.scene = san
cam = next((o for o in san.objects if o.type == 'CAMERA'), None)
if cam is None:
    sys.exit('Không thấy máy quay MayMau trong san.glb')
cam.name = 'MayMau'
cam.data.sensor_fit = 'VERTICAL'
cam.data.angle_y = math.radians(MAY['goc'])
cam.data.clip_start, cam.data.clip_end = 0.2, 420
san.camera = cam
san.render.resolution_x, san.render.resolution_y = MAY['w'], MAY['h']
san.render.resolution_percentage = 100

# ── mốc cửa phòng: Empty để dựng chặng tham quan (giai đoạn 1) ──
moc_bo = bpy.data.collections.new('MocPhong')
san.collection.children.link(moc_bo)
TEN = {'lop': 'Lớp học', 'tin': 'Phòng Tin học', 'tv': 'Thư viện', 'tt': 'Phòng Truyền thống', 'bt': 'Bảng tin'}
for k, p in MAY.get('moc', {}).items():
    e = bpy.data.objects.new('Moc_' + k, None)
    e.empty_display_type = 'SINGLE_ARROW'
    e.empty_display_size = 1.2
    e.location = web_sang_blender(p)
    e['ten'] = TEN.get(k, k)
    moc_bo.objects.link(e)

# ── chụp ảnh so sánh và lưu ──
san.render.filepath = os.path.join(RA, 'blender-mau.png')
san.render.image_settings.file_format = 'PNG'
bpy.ops.render.render(write_still=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(RA, 'san-truong.blend'), compress=True)

dem = lambda c: (sum(1 for o in c.objects if o.type == 'MESH'), sum(len(o.data.vertices) for o in c.objects if o.type == 'MESH'))
print('SanTrong: %d lưới, %d đỉnh · CongTruong: %d lưới, %d đỉnh' % (dem(san) + dem(cong)))
print('MayMau', tuple(round(v, 3) for v in cam.location), 'mốc:', ', '.join(o.name for o in moc_bo.objects))
print('Xong: ra/san-truong.blend, ra/blender-mau.png')
