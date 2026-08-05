import sys

path = 'C:/Users/vipno/.gemini/antigravity/scratch/dencewance/src/components/PixelPerfectSocialApp.jsx'
with open(path, 'r', encoding='utf-8') as f:
    content = f.read()

old_str = 'profileToShow={(selectedProfileId && selectedProfileId !== adminId) ? (allUsers.find(u => String(u._id || u.id) === String(selectedProfileId)) || adminData) : adminData}'
new_str = 'profileToShow={(selectedProfileId && selectedProfileId !== adminId) ? (allUsers.find(u => String(u._id || u.id) === String(selectedProfileId)) || { _id: selectedProfileId, id: selectedProfileId, username: \'Loading...\', full_name: \'Loading...\' }) : adminData}'

content = content.replace(old_str, new_str)

with open(path, 'w', encoding='utf-8') as f:
    f.write(content)

print('Done!')
