import sys

path = 'C:/Users/vipno/.gemini/antigravity/scratch/dencewance/src/components/ReelsViewer.jsx'
with open(path, 'r', encoding='utf-8') as f:
    content = f.read()

# Revert extreme zIndex
content = content.replace('zIndex: 99999,', 'zIndex: 40,')
content = content.replace('zIndex: 99999', 'zIndex: 10')

# Revert extreme zIndex on buttons
content = content.replace('style={{ appearance: \'none\', background: \'transparent\', border: \'none\', padding: 0, margin: 0, position: \'relative\', zIndex: 999999, pointerEvents: \'auto\' }}', 'style={{ appearance: \'none\', background: \'transparent\', border: \'none\', padding: 0, margin: 0 }}')
content = content.replace('style={{ cursor: \'pointer\', appearance: \'none\', background: \'transparent\', border: \'none\', padding: 0, margin: 0, fontWeight: \'bold\', position: \'relative\', zIndex: 999999, pointerEvents: \'auto\' }}', 'style={{ cursor: \'pointer\', appearance: \'none\', background: \'transparent\', border: \'none\', padding: 0, margin: 0, fontWeight: \'bold\' }}')

# Remove willChange to save GPU memory
content = content.replace('willChange: \'transform\',', '')
content = content.replace('transform: `translate(${config.x >= 50 ? \'-100%\' : \'0\'}, -50%) translateZ(0)`,', 'transform: `translate(${config.x >= 50 ? \'-100%\' : \'0\'}, -50%)`,')

with open(path, 'w', encoding='utf-8') as f:
    f.write(content)

print('Reverted!')
