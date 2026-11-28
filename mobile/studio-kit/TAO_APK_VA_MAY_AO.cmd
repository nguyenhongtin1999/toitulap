@echo off
setlocal DisableDelayedExpansion
pushd "%~dp0" || exit /b 1
set "TTL_ROOT=%CD%"
set "TTL_JDK="
set "TTL_CHECK=%TEMP%\ttl-jdk-%RANDOM%-%RANDOM%.txt"
set "TTL_SDK_CLI="
set "TTL_AVD_CLI="
set "TTL_IMAGE=system-images;android-36;google_apis;x86_64"
set "TTL_AVD=TTL_v522_API36"
if /I "%PROCESSOR_ARCHITECTURE%"=="AMD64" goto select_java
if /I "%PROCESSOR_ARCHITEW6432%"=="AMD64" goto select_java
echo Bo may ao nay danh cho Windows x64. Co the tao APK rieng bang TAO_APK_THU.cmd.
goto failed
:select_java
if defined JAVA_HOME call :pick_jdk "%JAVA_HOME%"
if not defined TTL_JDK if defined ProgramFiles call :pick_jdk "%ProgramFiles%\Android\Android Studio\jbr"
if not defined TTL_JDK if defined LOCALAPPDATA call :pick_jdk "%LOCALAPPDATA%\Programs\Android Studio\jbr"
if not defined TTL_JDK for /f "delims=" %%P in ('where javac.exe 2^>nul') do if not defined TTL_JDK call :pick_jdk "%%~dpP.."
if not defined TTL_JDK (
  echo Thieu JDK 21 co java va javac. Xem BAT_DAU_MAY_AO.txt.
  goto failed
)
set "JAVA_HOME=%TTL_JDK%"
if not defined ANDROID_HOME if defined ANDROID_SDK_ROOT set "ANDROID_HOME=%ANDROID_SDK_ROOT%"
if not defined ANDROID_HOME if defined LOCALAPPDATA set "ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk"
if not defined ANDROID_HOME goto sdk_missing
set "ANDROID_SDK_ROOT=%ANDROID_HOME%"
call :pick_cli "%ANDROID_HOME%\cmdline-tools\latest\bin"
if not defined TTL_SDK_CLI for /D %%D in ("%ANDROID_HOME%\cmdline-tools\*") do if not defined TTL_SDK_CLI call :pick_cli "%%~fD\bin"
if not defined TTL_SDK_CLI goto sdk_missing
echo.
echo [1/3] Kiem tra dieu khoan Android SDK va tai bo cong cu build.
echo Doc dieu khoan tren man hinh. Chuong trinh khong tu dong dong y.
call "%TTL_SDK_CLI%" --sdk_root="%ANDROID_HOME%" --licenses
if errorlevel 1 goto failed
call "%TTL_SDK_CLI%" --sdk_root="%ANDROID_HOME%" --install "platforms;android-36" "build-tools;36.0.0" "platform-tools"
if errorlevel 1 goto failed
echo.
echo [2/3] Tao APK va kiem tra chu ky.
call TAO_APK_THU.cmd --no-pause
if errorlevel 1 goto failed
echo.
echo [3/3] APK da tao. Dang chuan bi may ao Android rieng.
call "%TTL_SDK_CLI%" --sdk_root="%ANDROID_HOME%" --install "emulator" "%TTL_IMAGE%"
if errorlevel 1 goto emulator_failed
set "ANDROID_AVD_HOME=%TTL_ROOT%\ttl-avd"
if not exist "%ANDROID_AVD_HOME%" mkdir "%ANDROID_AVD_HOME%"
if not exist "%ANDROID_AVD_HOME%\%TTL_AVD%.ini" (
  echo no|call "%TTL_AVD_CLI%" create avd -n "%TTL_AVD%" -k "%TTL_IMAGE%"
  if errorlevel 1 goto emulator_failed
)
"%JAVA_HOME%\bin\java.exe" AndroidTrial.java "%TTL_ROOT%" "%ANDROID_HOME%" "%ANDROID_AVD_HOME%"
if errorlevel 1 goto emulator_failed
echo.
echo Da tao APK, cai va mo Toi Tu Lap tren may ao thu.
popd
pause
exit /b 0
:sdk_missing
echo Mo SDK Manager va cai Android SDK Command-line Tools ^(latest^).
echo Neu dung SDK o noi khac, dat ANDROID_HOME bang Android SDK Location.
goto failed
:emulator_failed
echo.
echo APK da tao: Toi-Tu-Lap-v522-debug.apk
echo May ao chua hoan tat. Xem loi tren man hinh hoac EMULATOR.log.
popd
pause
exit /b 3
:failed
echo.
echo Chua xac nhan tao APK trong lan chay nay. Xem BAT_DAU_MAY_AO.txt.
popd
pause
exit /b 2
:pick_cli
if not exist "%~1\sdkmanager.bat" exit /b 1
if not exist "%~1\avdmanager.bat" exit /b 1
set "TTL_SDK_CLI=%~1\sdkmanager.bat"
set "TTL_AVD_CLI=%~1\avdmanager.bat"
exit /b 0
:pick_jdk
if not exist "%~f1\bin\java.exe" exit /b 1
if not exist "%~f1\bin\javac.exe" exit /b 1
"%~f1\bin\javac.exe" -version >"%TTL_CHECK%" 2>&1
if errorlevel 1 goto wrong_jdk
findstr /R /C:"^javac 21[.]" /C:"^javac 21$" "%TTL_CHECK%" >nul
if errorlevel 1 goto wrong_jdk
del /q "%TTL_CHECK%" >nul 2>&1
set "TTL_JDK=%~f1"
exit /b 0
:wrong_jdk
del /q "%TTL_CHECK%" >nul 2>&1
exit /b 1
