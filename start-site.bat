@echo off
rem Opens the lab site locally: starts a small web server and the browser.
cd /d "%~dp0netlify-deploy"
start "" "http://localhost:8000/index.html"
python -m http.server 8000
