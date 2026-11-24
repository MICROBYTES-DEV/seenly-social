import sys

path = 'C:/Users/vipno/.gemini/antigravity/scratch/dencewance/src/components/ReelsViewer.jsx'
with open(path, 'r', encoding='utf-8') as f:
    content = f.read()

content = content.replace('zIndex: 40,', 'zIndex: 99999,')
content = content.replace('zIndex: 10', 'zIndex: 99999')

with open(path, 'w', encoding='utf-8') as f:
    f.write(content)

print('Done!')
