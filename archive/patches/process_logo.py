from PIL import Image
import sys

def process_logo(input_path, output_path):
    try:
        # Open the image and convert to RGBA
        img = Image.open(input_path).convert("RGBA")
        datas = img.getdata()
        
        new_data = []
        for item in datas:
            # item is (R, G, B, A)
            r, g, b, a = item
            
            # 1. Remove white background (if it's baked into a white background instead of alpha)
            if r > 230 and g > 230 and b > 230:
                new_data.append((255, 255, 255, 0))
                continue
                
            # 2. Remove soft shadows. Soft shadows usually have alpha < 200, or they are light gray.
            # If the logo is solid, we can just threshold the alpha.
            # We'll make anything that isn't almost fully opaque completely transparent.
            if a < 200:
                new_data.append((r, g, b, 0))
                continue
                
            # 3. If it's a dark grayish pixel but fully opaque, it might be part of a drop shadow on a white bg.
            # If the logo isn't supposed to have gray, we could remove gray. 
            # But just the alpha threshold + white removal usually works wonders.
            new_data.append(item)
            
        img.putdata(new_data)
        img.save(output_path, "PNG")
        print(f"Successfully processed {input_path} and saved to {output_path}")
    except Exception as e:
        print(f"Error processing image: {e}")

if __name__ == "__main__":
    process_logo("public/seenly-logo.png", "public/seenly-logo.png")
