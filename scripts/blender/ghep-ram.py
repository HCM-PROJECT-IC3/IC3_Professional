# Ghép các khung của scripts/blender/robot-ram.py thành img/ram/ram.webp (10 cột) + ảnh đứng yên + ảnh mặt. Cần Pillow.
# Chạy: python scripts/blender/ghep-ram.py <thư mục khung>   → in bảng "động tác: khung đầu, số khung" cho js/tro-giup/ram.js
import glob, os, sys
from PIL import Image
VAO = sys.argv[1]; RA = os.path.join(os.path.dirname(__file__), '..', '..', 'img', 'ram'); os.makedirs(RA, exist_ok=True)
W, H, COT, k = 300, 380, 10, 0
ds = []
for ten in ('nhin', 'chop', 'vay', 'noi', 'nghi', 'vui', 'chi'):
    f = sorted(glob.glob(os.path.join(VAO, ten + '-*.png'))); print(f'{ten}: [{k}, {len(f)}]'); ds += f; k += len(f)
to = Image.new('RGBA', (W * COT, H * -(-k // COT)))
for i, x in enumerate(ds): to.paste(Image.open(x), (i % COT * W, i // COT * H))
to.save(os.path.join(RA, 'ram.webp'), quality=82, alpha_quality=88, method=6)
yen = Image.open(os.path.join(VAO, 'nhin-04.png')); yen.save(os.path.join(RA, 'ram-yen.webp'), quality=88, method=6)
yen.crop((64, 60, 236, 232)).save(os.path.join(RA, 'ram-mat.webp'), quality=88, method=6)
for n in ('ram', 'ram-yen', 'ram-mat'): print(n, os.path.getsize(os.path.join(RA, n + '.webp')) // 1024, 'KB')
