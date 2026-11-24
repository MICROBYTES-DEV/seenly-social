@echo off
echo Installing Capacitor Core and CLI...
call npm install @capacitor/core
call npm install -D @capacitor/cli

echo.
echo Initializing Capacitor...
call npx cap init Seenly com.vipno.seenly --web-dir dist

echo.
echo Building the web project (Vite)...
call npm run build

echo.
echo Installing and adding Android platform...
call npm install @capacitor/android
call npx cap add android

echo.
echo Syncing web assets to native Android project...
call npx cap sync

echo.
echo ========================================================
echo Capacitor Setup Completed!
echo Aapka Android project ready hai. Aap ise Android Studio 
echo me open kar sakte hain.
echo ========================================================
pause
