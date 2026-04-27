@echo off
echo Starting Phishing Monitor Project...

:: Start Backend
start cmd /k "cd backend && python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload"
echo Backend starting on http://127.0.0.1:8000 ...

:: Start Frontend
start cmd /k "cd phishing-monitor && npm run dev"
echo Frontend starting...

echo.
echo Both services are being started in separate windows.
echo Please wait a few seconds for them to initialize.
pause
