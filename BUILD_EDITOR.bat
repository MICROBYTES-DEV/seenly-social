@echo off
echo ========================================================
echo   Seenly Editor - Native Build Setup (One-Click)
echo ========================================================
echo.
echo Is script ko run karne se pehle kripya dhyaan dein ki aapke paas 
echo Node.js installed hai. Ye script background mein Seenly Editor ko
echo aapke Dencewance project mein natively compile karegi.
echo.
echo Is process mein 5-10 minute lag sakte hain.
echo.
pause

echo.
echo [1/5] Code download ho raha hai...
if not exist "SeenlyEditor\package.json" (
    rmdir /S /Q SeenlyEditor
    git clone https://github.com/Augani/openreel-video.git SeenlyEditor
)

echo.
echo [2/5] Branding update ho rahi hai (Seenly Editor)...
node -e "const fs=require('fs');const path=require('path');function walk(d){let r=[];fs.readdirSync(d).forEach(f=>{let p=path.join(d,f);if(fs.statSync(p).isDirectory()){if(f!=='node_modules'&&f!=='.git')r=r.concat(walk(p));}else if(p.endsWith('.tsx')||p.endsWith('.ts')||p.endsWith('.html')||p.endsWith('.json')){r.push(p);}});return r;}walk('SeenlyEditor').forEach(f=>{let c=fs.readFileSync(f,'utf8');if(c.includes('Open Reel')||c.includes('OpenReel')){fs.writeFileSync(f,c.replace(/Open Reel/g,'Seenly Editor').replace(/OpenReel/g,'SeenlyEditor'));}});"

cd SeenlyEditor

echo.
echo [3/5] Package manager (pnpm) install ho raha hai...
call npm install -g pnpm@11.7.0

echo.
echo [4/5] Editor ki dependencies install ho rahi hain...
call pnpm install

echo.
echo [5/5] Naya Seenly Editor build ho raha hai...
call pnpm build

echo.
echo Build complete! Ab main files ko public folder mein copy kar raha hoon...
cd ..
if not exist "public\seenly-editor" mkdir "public\seenly-editor"
xcopy /E /Y "SeenlyEditor\apps\web\dist\*" "public\seenly-editor\"

echo.
echo ========================================================
echo   Congratulations! Seenly Editor fully natively install 
echo   ho chuka hai. Ab aap app ko refresh karke 'Studio' 
echo   button daba kar apna khud ka native editor use 
echo   kar sakte hain!
echo ========================================================
pause
