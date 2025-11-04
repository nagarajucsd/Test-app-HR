@echo off
echo ╔══════════════════════════════════════════════════════════════════════════════╗
echo ║              🚀 HRMS SYSTEM - COMPLETE RUN AND TEST 🚀                       ║
echo ║                     November 1, 2025                                         ║
echo ╚══════════════════════════════════════════════════════════════════════════════╝
echo.

echo 📋 STEP 1: Checking Prerequisites...
echo ═══════════════════════════════════════════════════════════════════════════════
echo.

REM Check Node.js
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js is not installed!
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)
echo ✅ Node.js: Installed
node --version

REM Check npm
npm --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ npm is not installed!
    pause
    exit /b 1
)
echo ✅ npm: Installed
npm --version

echo.
echo 📦 STEP 2: Installing Dependencies...
echo ═══════════════════════════════════════════════════════════════════════════════
echo.

echo Installing frontend dependencies...
call npm install
if %errorlevel% neq 0 (
    echo ❌ Frontend dependencies installation failed!
    pause
    exit /b 1
)
echo ✅ Frontend dependencies installed

echo.
echo Installing backend dependencies...
cd server
call npm install
if %errorlevel% neq 0 (
    echo ❌ Backend dependencies installation failed!
    cd ..
    pause
    exit /b 1
)
echo ✅ Backend dependencies installed
cd ..

echo.
echo 🗄️ STEP 3: Starting MongoDB...
echo ═══════════════════════════════════════════════════════════════════════════════
echo.

REM Check if MongoDB is running
tasklist /FI "IMAGENAME eq mongod.exe" 2>NUL | find /I /N "mongod.exe">NUL
if "%ERRORLEVEL%"=="0" (
    echo ✅ MongoDB is already running
) else (
    echo ⚠️ MongoDB is not running
    echo Please start MongoDB manually:
    echo    - Open MongoDB Compass, or
    echo    - Run: net start MongoDB
    echo.
    echo Press any key to continue once MongoDB is running...
    pause >nul
)

echo.
echo 🔧 STEP 4: Starting Backend Server...
echo ═══════════════════════════════════════════════════════════════════════════════
echo.

echo Starting backend server in new window...
start "HRMS Backend Server" cmd /k "cd server && npm start"

echo ⏳ Waiting 10 seconds for backend to start...
timeout /t 10 /nobreak >nul

REM Check if backend is running
curl -s http://localhost:5000/api/health >nul 2>&1
if %errorlevel% equ 0 (
    echo ✅ Backend server is running on http://localhost:5000
) else (
    echo ⚠️ Backend server may still be starting...
    echo Check the backend server window for any errors
)

echo.
echo 🎨 STEP 5: Starting Frontend Development Server...
echo ═══════════════════════════════════════════════════════════════════════════════
echo.

echo Starting frontend server in new window...
start "HRMS Frontend Server" cmd /k "npm run dev"

echo ⏳ Waiting 15 seconds for frontend to start...
timeout /t 15 /nobreak >nul

echo.
echo 🌐 STEP 6: Opening Application in Browser...
echo ═══════════════════════════════════════════════════════════════════════════════
echo.

echo Opening http://localhost:5173 in default browser...
start http://localhost:5173

echo.
echo 🧪 STEP 7: Running Automated Tests...
echo ═══════════════════════════════════════════════════════════════════════════════
echo.

echo ⏳ Waiting 5 seconds for servers to stabilize...
timeout /t 5 /nobreak >nul

echo.
echo Running Test 1: MFA CAPTCHA and Leave History...
echo ───────────────────────────────────────────────────────────────────────────────
node test-mfa-captcha-and-leave.js
if %errorlevel% neq 0 (
    echo ⚠️ Test 1 had some issues, but continuing...
)

echo.
echo Running Test 2: Clock Protection, Calendar, and Notifications...
echo ───────────────────────────────────────────────────────────────────────────────
node test-clock-protection-calendar-notifications.js
if %errorlevel% neq 0 (
    echo ⚠️ Test 2 had some issues, but continuing...
)

echo.
echo Running Test 3: All Enhancements...
echo ───────────────────────────────────────────────────────────────────────────────
node test-all-enhancements.js
if %errorlevel% neq 0 (
    echo ⚠️ Test 3 had some issues, but continuing...
)

echo.
echo ╔══════════════════════════════════════════════════════════════════════════════╗
echo ║                    ✅ SYSTEM IS RUNNING ✅                                   ║
echo ╚══════════════════════════════════════════════════════════════════════════════╝
echo.
echo 🌐 Frontend: http://localhost:5173
echo 🔧 Backend:  http://localhost:5000
echo 🗄️ MongoDB:  mongodb://localhost:27017
echo.
echo 📋 DEFAULT LOGIN CREDENTIALS:
echo    Email:    john.doe@company.com
echo    Password: password123
echo    MFA Code: 123456 (dev bypass)
echo.
echo 🧪 MANUAL TESTING CHECKLIST:
echo ═══════════════════════════════════════════════════════════════════════════════
echo.
echo AUTHENTICATION:
echo   ☐ Login with credentials
echo   ☐ MFA verification works
echo   ☐ MFA reset with CAPTCHA works
echo.
echo CLOCK-IN/OUT:
echo   ☐ Clock in shows confirmation dialog
echo   ☐ 5-second cooldown activates
echo   ☐ Undo notification appears (5 minutes)
echo   ☐ Timer starts at 00:00:40
echo   ☐ Clock out shows paused timer
echo   ☐ Duplicate clock-in prevented
echo   ☐ Undo persists after page refresh
echo.
echo LEAVE MANAGEMENT:
echo   ☐ Create leave request
echo   ☐ Leave appears in history immediately
echo   ☐ Leave balance updates
echo   ☐ Leave approval workflow works
echo.
echo CALENDAR:
echo   ☐ Past days show attendance
echo   ☐ Today shows current status
echo   ☐ Future days are grayed out
echo   ☐ No future dates have status
echo.
echo NOTIFICATIONS:
echo   ☐ Notification bell shows badge
echo   ☐ Click notification redirects
echo   ☐ Mark as read works
echo   ☐ Toast appears for new notifications
echo.
echo MOBILE TESTING:
echo   ☐ Resize browser to mobile width
echo   ☐ Confirm dialogs stack vertically
echo   ☐ Buttons are touch-friendly
echo   ☐ All features work on mobile
echo.
echo ERROR HANDLING:
echo   ☐ Specific error messages appear
echo   ☐ Network errors handled gracefully
echo   ☐ Session expiry handled
echo.
echo ═══════════════════════════════════════════════════════════════════════════════
echo.
echo 💡 TIPS:
echo    - Open browser DevTools (F12) to check for errors
echo    - Check backend server window for API logs
echo    - Test on different browsers (Chrome, Firefox, Edge)
echo    - Test on actual mobile device if possible
echo.
echo 📚 DOCUMENTATION:
echo    - QUICK_REFERENCE_GUIDE.md - User guide
echo    - ALL_ERRORS_FIXED.md - Error status
echo    - COMPLETE_SYSTEM_SUMMARY.md - Full documentation
echo.
echo ⚠️ TO STOP THE SERVERS:
echo    - Close the backend server window
echo    - Close the frontend server window
echo    - Or press Ctrl+C in each window
echo.
echo Press any key to exit this window (servers will keep running)...
pause >nul
