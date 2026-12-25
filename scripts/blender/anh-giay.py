# Giai đoạn 5 (KE-HOACH.md): chụp sẵn ảnh Tham quan trường kiểu tranh giấy, nét mực vẽ bằng Line Art, cho máy yếu và chế độ Tranh vẽ.
# Cần có trước:
#   node scripts/blender/xuat-san.mjs --anh        sân trường còn đủ tranh dán (biển phòng, gạch): ra/san-anh.glb
#   blender -b -P scripts/blender/may-quay.py      máy quay MayThamQuan và các mốc chặng: ra/may-quay.blend
# Chạy:  blender -b scripts/blender/ra/may-quay.blend -P scripts/blender/anh-giay.py
# Ra:    img/tham-quan/<chặng>.webp (web đọc: js/arena/arena-san.js, trình chiếu ảnh khi không có 3D)
# Mỗi ảnh chụp ở giữa chặng, đúng góc máy của chuyến bay 3D. Nét mực màu nâu như viền nhân vật 3D (s3-dau.js vlVien).
import bpy, json, math, os, sys

DAY = os.path.dirname(os.path.abspath(__file__))
GOC = os.path.dirname(os.path.dirname(DAY))
RA = os.path.join(DAY, 'ra')
DICH = os.path.join(GOC, 'img', 'tham-quan')
W, H, CHAT = 960, 540, 58          # 16:9; web cắt theo khung (object-fit: cover), giữ việc chính ở giữa ảnh
MUC = (0.29, 0.196, 0.149)         # #4a3226

tep = os.path.join(RA, 'san-anh.glb')
if not os.path.exists(tep):
    sys.exit('Thiếu ra/san-anh.glb: chạy node scripts/blender/xuat-san.mjs --anh')
sc = bpy.data.scenes.get('SanTrong')
cam = bpy.data.objects.get('MayThamQuan')
if not sc or not cam:
    sys.exit('Mở ra/may-quay.blend (blender -b scripts/blender/ra/may-quay.blend -P ...)')
bpy.context.window.scene = sc
MQ = json.load(open(os.path.join(GOC, 'data', 'may-quay-blender.json'), encoding='utf-8'))

# ── cảnh có tranh dán thay cho cảnh đất sét ──
for c in list(sc.collection.children):
    if c.name.startswith('SanTrong'): c.hide_render = True
bo = bpy.data.collections.new('AnhGiay'); sc.collection.children.link(bo)
bpy.context.view_layer.active_layer_collection = bpy.context.view_layer.layer_collection.children[bo.name]
bpy.ops.import_scene.gltf(filepath=tep)
for o in list(bo.objects):
    if o.type in ('CAMERA', 'LIGHT'): bpy.data.objects.remove(o, do_unlink=True)


def cat_dan(o):
    """Lưới dùng ảnh có lỗ trong suốt (cỏ, tán lá): Line Art sẽ vẽ viền cả tấm ảnh thành ô vuông, nên bỏ qua."""
    for m in (s.material for s in o.material_slots if s.material):
        bs = next((n for n in (m.node_tree.nodes if m.node_tree else []) if n.type == 'BSDF_PRINCIPLED'), None)
        if bs and bs.inputs['Alpha'].is_linked: return True
    return False


bo_qua = 0
for o in bo.objects:
    if o.type == 'MESH' and cat_dan(o):
        o.lineart.usage = 'EXCLUDE'; bo_qua += 1

# ── nắng buổi sáng, trời sáng, màu không chỉnh (Standard) để giống tranh giấy ──
sc.render.engine = next(e for e in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT') if e in [i.identifier for i in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items])
nang = bpy.data.objects.new('Nang', bpy.data.lights.new('Nang', 'SUN')); sc.collection.objects.link(nang)
nang.data.energy = 3.2; nang.data.angle = math.radians(3); nang.rotation_euler = (math.radians(50), 0, math.radians(30))
sc.world.use_nodes = True
nen = sc.world.node_tree.nodes['Background']; nen.inputs[0].default_value = (0.85, 0.9, 0.95, 1); nen.inputs[1].default_value = 1.0
sc.view_settings.view_transform = 'Standard'
sc.camera = cam
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = W, H, 100
sc.render.image_settings.file_format = 'WEBP'; sc.render.image_settings.quality = CHAT; sc.render.image_settings.color_mode = 'RGB'

# ── nét mực: Line Art của cả bộ AnhGiay ──
bpy.context.view_layer.active_layer_collection = bpy.context.view_layer.layer_collection
bpy.ops.object.grease_pencil_add(type='LINEART_SCENE')
net = bpy.context.object; net.name = 'NetMuc'
md = net.modifiers[0]; md.source_type = 'COLLECTION'; md.source_collection = bo; md.radius = 0.012
mau = md.target_material
if mau and mau.grease_pencil: mau.grease_pencil.color = MUC + (1,)

os.makedirs(DICH, exist_ok=True)
ds = []
for c in MQ['chuong']:
    sc.frame_set(sc.frame_start + (c['tu'] + c['den']) // 2)
    sc.render.filepath = os.path.join(DICH, c['id'] + '.webp')
    bpy.ops.render.render(write_still=True)
    ds.append('%s %d KB' % (c['id'], os.path.getsize(sc.render.filepath) // 1024))
print('Xong: img/tham-quan/ · %s · bỏ nét %d lưới ảnh trong suốt' % (', '.join(ds), bo_qua))
