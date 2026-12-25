# Động tác nhân vật dựng bằng Blender (24/12/2026) → data/dong-tac-blender.json cho js/arena/san3d/s3-nguoi.js.
#
# Bộ xương ở đây khớp từng xương với XUONG trong s3-nguoi.js (tên, cha, vị trí). Mỗi động tác là một Action có khung khoá;
# Blender nội suy bằng đường cong Bézier (và kiểu dịu "BACK" cho cú bật, có vượt nhẹ rồi về) nên chuyển động mềm, có đà.
# Script lấy mẫu các đường cong ở 30 khung/giây, đổi trục Blender (Z lên) sang trục web (Y lên), ghi ra JSON.
#
# Chạy (không cần mở giao diện):
#   blender -b -P scripts/blender/dong-tac.py
# Sửa dáng bằng tay: mở scripts/blender/dong-tac.blend (script tự lưu), chỉnh khung khoá ở Pose Mode, rồi chạy:
#   blender -b scripts/blender/dong-tac.blend -P scripts/blender/dong-tac.py -- --giu
# (--giu: giữ các Action đang có trong tệp .blend, chỉ lấy mẫu và ghi lại JSON.)
import bpy, json, math, os, sys
from mathutils import Euler, Matrix, Vector

GOC = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
RA = os.path.join(GOC, 'data', 'dong-tac-blender.json')
BLEND = os.path.join(GOC, 'scripts', 'blender', 'dong-tac.blend')
GIU = '--giu' in sys.argv
FPS = 30

# [tên, chỉ số cha, x, y, z] theo trục web (Y lên, +Z hướng mặt nhân vật). Chép từ s3-nguoi.js.
XUONG = [['hong', -1, 0, .66, 0], ['nguc', 0, 0, .78, 0], ['dau', 1, 0, 1.055, -.004], ['vaiT', 1, .128, .985, -.004], ['khuyuT', 3, .146, .80, -.006],
         ['vaiP', 1, -.128, .985, -.004], ['khuyuP', 5, -.146, .80, -.006], ['dui1', 0, .056, .645, 0], ['goi1', 7, .06, .355, .004], ['ban1', 8, .06, .062, -.012],
         ['dui2', 0, -.056, .645, 0], ['goi2', 10, -.06, .355, .004], ['ban2', 11, -.06, .062, -.012]]

# Đổi trục: web (x, y, z) = Blender (x, z, -y)
C = Matrix(((1, 0, 0), (0, 0, 1), (0, -1, 0)))
Ci = C.inverted()
w2b = lambda x, y, z: Vector((x, -z, y))

# Động tác: (khung, {xương: (gx, gy, gz) góc web, rad}, nhảy lên y (m), kiểu dịu)
# Góc theo đúng quy ước của R() trong s3-nguoi.js: vai x âm = giơ tay ra trước/lên, z = dang ngang; khuỷu x âm = gập cẳng tay.
DONG = {
    'nhay': {  # mừng: nhún xuống lấy đà, bật lên hai tay giơ cao, đáp xuống nhún nhẹ
        'dai': 36, 'khoa': [
            (0, {}, 0, 'SINE'),
            (7, {'hong': (.10, 0, 0), 'nguc': (.12, 0, 0), 'dau': (-.08, 0, 0), 'dui1': (-.55, 0, 0), 'goi1': (.95, 0, 0), 'ban1': (-.40, 0, 0), 'dui2': (-.55, 0, 0), 'goi2': (.95, 0, 0), 'ban2': (-.40, 0, 0),
                 'vaiT': (.35, 0, .15), 'vaiP': (.35, 0, -.15)}, -.07, 'QUAD'),
            (14, {'nguc': (-.10, 0, 0), 'dau': (-.18, 0, 0), 'vaiT': (-2.75, 0, .35), 'vaiP': (-2.75, 0, -.35), 'khuyuT': (-.25, 0, 0), 'khuyuP': (-.25, 0, 0),
                  'dui1': (-.15, 0, 0), 'goi1': (.30, 0, 0), 'ban1': (.25, 0, 0), 'dui2': (-.15, 0, 0), 'goi2': (.30, 0, 0), 'ban2': (.25, 0, 0)}, .16, 'BACK'),
            (22, {'hong': (.06, 0, 0), 'nguc': (.06, 0, 0), 'vaiT': (-2.2, 0, .55), 'vaiP': (-2.2, 0, -.55), 'khuyuT': (-.5, 0, 0), 'khuyuP': (-.5, 0, 0),
                  'dui1': (-.40, 0, 0), 'goi1': (.70, 0, 0), 'ban1': (-.28, 0, 0), 'dui2': (-.40, 0, 0), 'goi2': (.70, 0, 0), 'ban2': (-.28, 0, 0)}, -.04, 'QUAD'),
            (36, {}, 0, 'SINE')]},
    'chao': {  # chào lễ phép: khoanh tay trước bụng, cúi đầu và lưng, ngẩng lên mỉm cười nghiêng đầu
        'dai': 42, 'khoa': [
            (0, {}, 0, 'SINE'),
            (10, {'vaiT': (-.55, 0, -.30), 'vaiP': (-.55, 0, .30), 'khuyuT': (-1.35, 0, 0), 'khuyuP': (-1.35, 0, 0)}, 0, 'SINE'),
            (20, {'hong': (.18, 0, 0), 'nguc': (.42, 0, 0), 'dau': (.30, 0, 0), 'vaiT': (-.30, 0, -.30), 'vaiP': (-.30, 0, .30), 'khuyuT': (-1.35, 0, 0), 'khuyuP': (-1.35, 0, 0)}, -.01, 'SINE'),
            (28, {'hong': (.18, 0, 0), 'nguc': (.40, 0, 0), 'dau': (.28, 0, 0), 'vaiT': (-.30, 0, -.30), 'vaiP': (-.30, 0, .30), 'khuyuT': (-1.35, 0, 0), 'khuyuP': (-1.35, 0, 0)}, -.01, 'SINE'),
            (36, {'dau': (-.05, 0, .16), 'nguc': (0, 0, -.04), 'vaiT': (-.40, 0, -.25), 'vaiP': (-.40, 0, .25), 'khuyuT': (-1.1, 0, 0), 'khuyuP': (-1.1, 0, 0)}, 0, 'BACK'),
            (42, {}, 0, 'SINE')]},
    'votay': {  # vỗ tay: hai bàn tay gặp nhau trước ngực bốn lần, người nhún theo nhịp, đầu lắc nhẹ
        'dai': 40, 'khoa': [(0, {}, 0, 'SINE')] + [
            (f, {'vaiT': (-.40, 0, .28 if mo else -.12), 'vaiP': (-.40, 0, -.28 if mo else .12), 'khuyuT': (-1.0, 0, 0), 'khuyuP': (-1.0, 0, 0),  # mo: hai tay mở ra; không mở: hai bàn tay chạm nhau trước ngực
                 'nguc': (.04 if mo else 0, 0, 0), 'dau': (0, 0, (.08 if (f // 6) % 2 else -.08)),
                 'dui1': (-.10 if mo else 0, 0, 0), 'goi1': (.18 if mo else 0, 0, 0), 'dui2': (-.10 if mo else 0, 0, 0), 'goi2': (.18 if mo else 0, 0, 0)},
             -.012 if mo else 0, 'QUAD')
            for f, mo in [(6, False), (9, True), (12, False), (15, True), (18, False), (21, True), (24, False), (27, True), (30, False)]] + [(40, {}, 0, 'SINE')]},
    # Giai đoạn 4 (KE-HOACH.md): động tác cho thầy cô dẫn đường và bạn học trong chuyến tham quan
    'phatbieu': {  # giơ tay phát biểu: tay phải giơ thẳng lên, hơi nhón người, ngẩng đầu chờ cô gọi, rồi hạ tay
        'dai': 50, 'khoa': [
            (0, {}, 0, 'SINE'),
            (9, {'vaiP': (-2.95, 0, -.12), 'khuyuP': (-.12, 0, 0), 'nguc': (-.05, 0, .04), 'dau': (-.12, 0, -.06)}, .012, 'BACK'),
            (34, {'vaiP': (-2.85, 0, -.16), 'khuyuP': (-.18, 0, 0), 'nguc': (-.04, 0, .05), 'dau': (-.10, 0, .05)}, .008, 'SINE'),
            (50, {}, 0, 'SINE')]},
    'gioithieu': {  # giới thiệu: tay trái mở lòng bàn tay đưa sang bên như mời "đây là phòng...", người và đầu quay theo tay
        'dai': 54, 'khoa': [
            (0, {}, 0, 'SINE'),
            (12, {'vaiT': (-1.05, 0, .62), 'khuyuT': (-.38, 0, 0), 'nguc': (0, .14, 0), 'dau': (.04, .32, .06)}, 0, 'BACK'),
            (38, {'vaiT': (-1.00, 0, .70), 'khuyuT': (-.32, 0, 0), 'nguc': (0, .12, 0), 'dau': (.06, .28, .08)}, 0, 'SINE'),
            (54, {}, 0, 'SINE')]},
    'gatdau': {  # gật đầu hai lần, nghiêng đầu mỉm cười: "đúng rồi"
        'dai': 34, 'khoa': [
            (0, {}, 0, 'SINE'),
            (6, {'dau': (.30, 0, 0), 'nguc': (.05, 0, 0)}, 0, 'SINE'),
            (12, {'dau': (-.04, 0, 0)}, 0, 'SINE'),
            (18, {'dau': (.26, 0, 0), 'nguc': (.04, 0, 0)}, 0, 'SINE'),
            (25, {'dau': (-.02, 0, .14)}, 0, 'SINE'),
            (34, {}, 0, 'SINE')]},
}



def doi_xung(d):
    """Bản soi gương trái ↔ phải: đổi xương T/P, 1/2 và đảo dấu góc quanh trục Y, Z (góc quanh X giữ nguyên)."""
    doi = {'vaiT': 'vaiP', 'vaiP': 'vaiT', 'khuyuT': 'khuyuP', 'khuyuP': 'khuyuT', 'dui1': 'dui2', 'dui2': 'dui1', 'goi1': 'goi2', 'goi2': 'goi1', 'ban1': 'ban2', 'ban2': 'ban1'}
    return {'dai': d['dai'], 'khoa': [(f, {doi.get(k, k): (g[0], -g[1], -g[2]) for k, g in goc.items()}, y, diu) for f, goc, y, diu in d['khoa']]}


DONG['gioithieuP'] = doi_xung(DONG['gioithieu'])  # giới thiệu bằng tay phải: người đứng bên phải cửa phòng mời sang trái


def xoa_canh():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    for a in list(bpy.data.actions): bpy.data.actions.remove(a)
    for a in list(bpy.data.armatures): bpy.data.armatures.remove(a)


def dung_xuong():
    arm = bpy.data.armatures.new('XuongHS'); ob = bpy.data.objects.new('HocSinh', arm); bpy.context.scene.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob; bpy.ops.object.mode_set(mode='EDIT')
    eb = []
    for i, (ten, cha, x, y, z) in enumerate(XUONG):
        b = arm.edit_bones.new(ten); b.head = w2b(x, y, z)
        con = [j for j, xx in enumerate(XUONG) if xx[1] == i]
        b.tail = w2b(*XUONG[con[0]][2:]) if con and ten not in ('hong', 'nguc') else b.head + Vector((0, 0, .08 if ten in ('hong', 'nguc', 'dau') else -.08))
        if (b.tail - b.head).length < 1e-3: b.tail = b.head + Vector((0, 0, .05))
        b.roll = 0
        if cha >= 0: b.parent = eb[cha]
        eb.append(b)
    bpy.ops.object.mode_set(mode='POSE'); arm.display_type = 'BBONE'
    return ob


def web_sang_local(pb, g):
    """Góc web (euler XYZ quanh trục web của khớp) → rotation_euler cục bộ của xương Blender."""
    Rw = Euler(g, 'XYZ').to_matrix()
    Rb = Ci @ Rw @ C                       # quay trong trục Blender (khung cánh tay đòn)
    R0 = pb.bone.matrix_local.to_3x3()     # hướng nghỉ của xương trong khung armature
    return (R0.inverted() @ Rb @ R0).to_euler('XYZ')


def local_sang_web(pb, e):
    R0 = pb.bone.matrix_local.to_3x3(); Rb = R0 @ e.to_matrix() @ R0.inverted()
    return (C @ Rb @ Ci).to_euler('XYZ')


def cac_duong(act, ob):
    """F-curve của Action: Blender ≤ 4.3 để thẳng ở act.fcurves; từ 4.4 (Action có slot) nằm trong channelbag của slot."""
    if hasattr(act, 'fcurves'): return act.fcurves
    from bpy_extras import anim_utils
    cb = anim_utils.action_get_channelbag_for_slot(act, ob.animation_data.action_slot)
    return cb.fcurves if cb else []


def dung_dong(ob):
    scn = bpy.context.scene; scn.render.fps = FPS
    for ten, d in DONG.items():
        act = bpy.data.actions.new(ten); act.use_fake_user = True; ob.animation_data_create(); ob.animation_data.action = act
        for f, goc, y, diu in d['khoa']:
            for pb in ob.pose.bones:
                pb.rotation_mode = 'XYZ'; pb.rotation_euler = web_sang_local(pb, goc.get(pb.name, (0, 0, 0)))
                pb.keyframe_insert('rotation_euler', frame=f + 1)
            ob.pose.bones['hong'].location = (0, y, 0)   # trục Y cục bộ của xương hông (dựng đứng) = phương thẳng lên
            ob.pose.bones['hong'].keyframe_insert('location', frame=f + 1)
            for fc in cac_duong(act, ob):
                for k in fc.keyframe_points:
                    if int(round(k.co.x)) == f + 1: k.interpolation = 'BEZIER' if diu == 'SINE' else diu; k.easing = 'EASE_OUT' if diu == 'BACK' else 'AUTO'; k.handle_left_type = k.handle_right_type = 'AUTO_CLAMPED'
        d['act'] = act


def gon(v, n=3):
    """Số gọn cho JSON: làm tròn n chữ số, 0.0 và -0.0 ghi thành 0 (phần lớn khớp đứng yên trong một động tác)."""
    v = round(v, n)
    return 0 if v == 0 else v


def lay_mau(ob):
    out = {'nguon': 'Blender ' + bpy.app.version_string + ', scripts/blender/dong-tac.py', 'fps': FPS, 'xuong': [x[0] for x in XUONG], 'dong': {}}
    for act in [a for a in bpy.data.actions if a.name in DONG or GIU]:
        ob.animation_data.action = act
        if hasattr(ob.animation_data, 'action_slot') and act.slots and ob.animation_data.action_slot is None: ob.animation_data.action_slot = act.slots[0]
        dau, cuoi = [int(v) for v in act.frame_range]
        kh, yy = [], []
        for f in range(dau, cuoi + 1):
            bpy.context.scene.frame_set(f)
            kh.append([gon(v) for pb in [ob.pose.bones[x[0]] for x in XUONG] for v in local_sang_web(pb, pb.rotation_euler)])
            yy.append(round(ob.pose.bones['hong'].location.y, 4))  # góc làm tròn 0.001 rad (~0.06°): tệp nhỏ, mắt không thấy khác
        out['dong'][act.name] = {'khung': len(kh), 'goc': kh, 'y': yy}
    return out


if not GIU:
    xoa_canh(); ob = dung_xuong(); dung_dong(ob)
else:
    ob = bpy.data.objects['HocSinh']
data = lay_mau(ob)
os.makedirs(os.path.dirname(RA), exist_ok=True)
with open(RA, 'w', encoding='utf-8') as f: json.dump(data, f, separators=(',', ':'))
bpy.ops.object.mode_set(mode='OBJECT'); bpy.ops.wm.save_as_mainfile(filepath=BLEND)
print('dong-tac: ghi', RA, {k: v['khung'] for k, v in data['dong'].items()})
