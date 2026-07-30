import sys
from PIL import Image, ImageDraw

def remove_white_bg(image_path):
    try:
        img = Image.open(image_path).convert("RGBA")
        
        # We can do a flood fill from (0,0) with transparent color
        ImageDraw.floodfill(img, xy=(0, 0), value=(255, 255, 255, 0), thresh=50)
        
        # Also maybe flood fill from the other corners just in case
        w, h = img.size
        ImageDraw.floodfill(img, xy=(w-1, 0), value=(255, 255, 255, 0), thresh=50)
        ImageDraw.floodfill(img, xy=(0, h-1), value=(255, 255, 255, 0), thresh=50)
        ImageDraw.floodfill(img, xy=(w-1, h-1), value=(255, 255, 255, 0), thresh=50)
        
        img.save(image_path)
        print("Success")
    except Exception as e:
        print("Error:", e)

remove_white_bg("Assets/Sprites/Icons/Tutorial.png")
