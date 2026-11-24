import sys

path = 'C:/Users/vipno/.gemini/antigravity/scratch/dencewance/src/components/ReelsViewer.jsx'
with open(path, 'r', encoding='utf-8') as f:
    content = f.read()

content = content.replace('style={{ appearance: \'none\', background: \'transparent\', border: \'none\', padding: 0, margin: 0 }}', 'style={{ appearance: \'none\', background: \'transparent\', border: \'none\', padding: 0, margin: 0, position: \'relative\', zIndex: 999999, pointerEvents: \'auto\' }}')
content = content.replace('style={{ cursor: \'pointer\', appearance: \'none\', background: \'transparent\', border: \'none\', padding: 0, margin: 0, fontWeight: \'bold\' }}', 'style={{ cursor: \'pointer\', appearance: \'none\', background: \'transparent\', border: \'none\', padding: 0, margin: 0, fontWeight: \'bold\', position: \'relative\', zIndex: 999999, pointerEvents: \'auto\' }}')

with open(path, 'w', encoding='utf-8') as f:
    f.write(content)

print('Done!')
