@echo off
cls
echo ========================================================================
echo   HR Management System - Final Setup and Verification
echo ========================================================================
echo.
echo This script will:
echo   1. Setup/reset the database with default users
echo   2. Verify all system requirements
echo   3. Start MongoDB if not running
echo   4. Start the application
echo.
pause

echo.
echo ========================================================================
echo   Step 1: Database Setup
echo ========================================================================
echo.
echo Setting up database with default users...
node server/fix-login-and-seed.js
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo ERROR: Database setup failed!
    echo Please check if MongoDB is running: net start MongoDB
    pause
    exit /b 1
)

echo.
echo ========================================================================
echo   Step 2: System Verification
echo ========================================================================
echo.
echo Verifying all system requirements...
node verify-system.js
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo WARNING: Some verification checks failed
    echo The system may still work, but please review the output above
    pause
)

echo.
echo ========================================================================
echo   Step 3: MongoDB Check
echo ========================================================================
echo.
echo Checking if MongoDB is running...
tasklist /FI "IMAGENAME eq mongod.exe" 2>NUL | find /I /N "mongod.exe">NUL
if "%ERRORLEVEL%"=="0" (
    echo MongoDB is running
) else (
    echo MongoDB is not running. Attempting to start...
    net start MongoDB >nul 2>&1
    if "%ERRORLEVEL%"=="0" (
        echo MongoDB started successfully
    ) else (
        echo.
        echo ERROR: Could not start MongoDB
        echo Please start MongoDB manually: net start MongoDB
        pause
        exit /b 1
    )
)

echo.
echo ========================================================================
echo   Step 4: Starting Application
echo ========================================================================
echo.
echo Stopping any existing Node.js processes...
taskkill /F /IM node.exe /T >nul 2>&1
timeout /t 2 /nobreak >nul

echo.
echo Starting Backend Server...
start "HR Backend Server" cmd /k "cd server && npm run dev"
timeout /t 5 /nobreak >nul

echo.
echo Starting Frontend Server...
start "HR Frontend Server" cmd /k "npm run dev"
timeout /t 5 /nobreak >nul

echo.
echo ========================================================================
echo   System Started Successfully!
echo ========================================================================
echo.
echo   Backend:  http://localhost:5000
echo   Frontend: http://localhost:3000
echo.
echo   Login Credentials:
echo   ------------------
echo   Email:    admin@hrms.com
echo   Password: password123
echo   MFA Code: 123456
echo.
echo   Other Accounts:
echo   - hr@hrms.com / password123
echo   - manager@hrms.com / password123
echo   - john.doe@hrms.com / password123
echo.
echo ========================================================================
echo.
echo Opening application in browser...
timeout /t 3 /nobreak >nul
start http://localhost:3000

echo.
echo ========================================================================
echo   System is now running!
echo ========================================================================
echo.
echo   To test the login flow (optional):
echo   - Open a new terminal
echo   - Run: node test-login-flow.js
echo.
echo   To stop the system:
echo   - Run: STOP_SYSTEM.bat
echo   - Or close the server windows
echo.
echo   Documentation:
echo   - LOGIN_FIX_COMPLETE.md - Login fixes and solutions
echo   - SYSTEM_READY_FINAL.md - Complete system overview
echo   - README.md - Project documentation
echo.
echo ========================================================================
echo.
echo Press any key to exit this window (servers will keep running)...
pause >nul
