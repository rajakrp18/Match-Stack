import os
from PIL import Image

img_path = r"C:\Users\HP\.gemini\antigravity\brain\8cbbeef6-cd6c-4a8a-bbe8-2bbbaff584da\.user_uploaded\media_1795696726361_31308ed5.png"
im = Image.open(img_path)
w, h = im.size

colors = []
for y in range(65, 205, 5):
    rgb = im.getpixel((115, y))
    hex_c = "#{:02x}{:02x}{:02x}".format(rgb[0], rgb[1], rgb[2])
    colors.append((y, hex_c))

for y, c in colors:
    print(f"y={y}: {c}")
