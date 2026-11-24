from PIL import Image, ImageEnhance, ImageFilter
import sys

def enhance_logo(input_path, output_path):
    try:
        # Open the image
        img = Image.open(input_path).convert("RGBA")
        
        # 1. Upscale the image to make it "HD"
        width, height = img.size
        # Resize 3x larger using high-quality Lanczos resampling
        img = img.resize((width * 3, height * 3), Image.Resampling.LANCZOS)
        
        # 2. Sharpen to make the edges crisp
        img = img.filter(ImageFilter.UnsharpMask(radius=2, percent=150, threshold=3))
        
        # 3. Process the alpha channel to remove soft shadows but keep anti-aliasing
        r, g, b, a = img.split()
        
        # We will adjust the alpha channel using a point operation
        # This will remove any alpha value below 80 (shadows) completely,
        # and boost everything above 150 to 255 (solid),
        # leaving a smooth gradient in between for anti-aliasing.
        def map_alpha(val):
            if val < 80:
                return 0
            elif val > 150:
                return 255
            else:
                # Smooth interpolation between 80 and 150
                return int(((val - 80) / 70.0) * 255)
        
        new_a = a.point(map_alpha)
        
        # Recombine the image
        img = Image.merge("RGBA", (r, g, b, new_a))
        
        # 4. Remove any slightly off-white artifacts in the RGB channels
        # (Sometimes white background pixels get blended into the edges)
        datas = img.getdata()
        new_data = []
        for item in datas:
            pr, pg, pb, pa = item
            # If the pixel is very light (almost white) and not fully opaque, it's likely a white background artifact
            if pr > 240 and pg > 240 and pb > 240:
                new_data.append((255, 255, 255, 0)) # Make it fully transparent
            else:
                new_data.append(item)
                
        img.putdata(new_data)
        
        # Save the HD processed logo
        img.save(output_path, "PNG")
        print(f"Successfully HD-enhanced {input_path} and saved to {output_path}")
    except Exception as e:
        print(f"Error processing image: {e}")

if __name__ == "__main__":
    enhance_logo("public/seenly-logo.png", "public/seenly-logo.png")
