# planche contact : python3 sheet.py sortie.jpg cols largeur fichiers...
import sys
from PIL import Image, ImageDraw
out, cols, w = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); fs = sys.argv[4:]
ims = [Image.open(f).convert('RGB') for f in fs]; h = int(w * ims[0].height / ims[0].width)
c = Image.new('RGB', (w * cols, h * ((len(ims) + cols - 1) // cols)))
for k, (f, im) in enumerate(zip(fs, ims)):
    im = im.resize((w, h)); ImageDraw.Draw(im).text((4, 4), f.split('/')[-1], fill=(255, 255, 0)); c.paste(im, ((k % cols) * w, (k // cols) * h))
c.save(out, quality=85)
