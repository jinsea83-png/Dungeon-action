import sys, glob
from PIL import Image
files = sys.argv[2:]
out = sys.argv[1]
n = len(files)
cols = min(n, 4); rows = (n + cols - 1) // cols
cw, ch = 448, 252
sheet = Image.new('RGB', (cols*cw, rows*ch), (20,20,30))
for i, f in enumerate(files):
    im = Image.open(f).convert('RGB').resize((cw, ch), Image.LANCZOS)
    sheet.paste(im, ((i%cols)*cw, (i//cols)*ch))
sheet.save(out, quality=88)
print(out)
