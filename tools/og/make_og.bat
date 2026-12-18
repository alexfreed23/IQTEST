@echo off
rem Rebuilds web\assets\og.png from og.html (needs Google Chrome).
cd /d "%~dp0"
"C:\Program Files\Google\Chrome\Application\chrome.exe" --headless=new --disable-gpu --hide-scrollbars --allow-file-access-from-files --window-size=1200,630 --screenshot="%~dp0..\..\web\assets\og.png" "file:///%~dp0og.html"
