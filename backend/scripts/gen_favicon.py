import os
from PIL import Image, ImageDraw

def generate_favicons():
    sizes = [(16, 16), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)]
    images = []

    for w, h in sizes:
        img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        draw = ImageDraw.Draw(img)
        # Background rounded rect with rich indigo/violet tone
        r = max(2, int(w * 0.22))
        draw.rounded_rectangle(
            [0, 0, w - 1, h - 1],
            radius=r,
            fill=(67, 56, 202, 255),
            outline=(99, 102, 241, 255),
            width=max(1, int(w * 0.04))
        )
        
        # Inner subtle gradient highlight
        if w >= 32:
            draw.rounded_rectangle(
                [int(w * 0.08), int(h * 0.08), int(w * 0.92), int(h * 0.45)],
                radius=max(2, int(r * 0.7)),
                fill=(99, 102, 241, 80)
            )

        # Crisp electric lightning / stack polygon
        points = [
            (w * 0.54, h * 0.16),
            (w * 0.28, h * 0.52),
            (w * 0.48, h * 0.52),
            (w * 0.42, h * 0.84),
            (w * 0.72, h * 0.44),
            (w * 0.52, h * 0.44),
            (w * 0.60, h * 0.16),
        ]
        draw.polygon(points, fill=(255, 255, 255, 255))
        images.append(img)

    repo_root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    app_dir = os.path.join(repo_root, "frontend", "app")
    pub_dir = os.path.join(repo_root, "frontend", "public")
    os.makedirs(pub_dir, exist_ok=True)
    os.makedirs(app_dir, exist_ok=True)

    ico_path1 = os.path.join(app_dir, "favicon.ico")
    ico_path2 = os.path.join(pub_dir, "favicon.ico")
    png_path = os.path.join(pub_dir, "icon-192.png")

    images[-1].save(
        ico_path1,
        format="ICO",
        sizes=[(s[0], s[1]) for s in sizes[:4]]
    )
    images[-1].save(
        ico_path2,
        format="ICO",
        sizes=[(s[0], s[1]) for s in sizes[:4]]
    )
    images[-2].save(png_path, format="PNG")
    print(f"Generated {ico_path1} and {ico_path2}")

if __name__ == "__main__":
    generate_favicons()
