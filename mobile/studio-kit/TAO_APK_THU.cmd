@echo off
setlocal DisableDelayedExpansion
pushd "%~dp0" || exit /b 1
set "TTL_LOG=%CD%\BUILD_APK.log"
set "TTL_INFO=%CD%\APK_INFO.txt"
set "TTL_JDK="
set "TTL_CHECK=%TEMP%\ttl-jdk-%RANDOM%-%RANDOM%.txt"
set "TTL_APK=%CD%\android\app\build\outputs\apk\debug\app-debug.apk"
set "TTL_RESULT=%CD%\Toi-Tu-Lap-v522-debug.apk"
>"%TTL_LOG%" echo Toi Tu Lap v522 - Android guest debug
if defined JAVA_HOME call :pick_jdk "%JAVA_HOME%"
if not defined TTL_JDK if defined ProgramFiles call :pick_jdk "%ProgramFiles%\Android\Android Studio\jbr"
if not defined TTL_JDK if defined LOCALAPPDATA call :pick_jdk "%LOCALAPPDATA%\Programs\Android Studio\jbr"
if not defined TTL_JDK for /f "delims=" %%P in ('where javac.exe 2^>nul') do if not defined TTL_JDK call :pick_jdk "%%~dpP.."
if not defined TTL_JDK (
  echo Thieu JDK 21 day du. Can co java.exe va javac.exe.
  >>"%TTL_LOG%" echo Missing full JDK 21. Set JAVA_HOME or use Android Studio JDK 21.
  goto failed
)
set "JAVA_HOME=%TTL_JDK%"
if not defined ANDROID_HOME if defined ANDROID_SDK_ROOT set "ANDROID_HOME=%ANDROID_SDK_ROOT%"
if not defined ANDROID_HOME if defined LOCALAPPDATA set "ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk"
if not defined ANDROID_HOME goto need_sdk
if not exist "%ANDROID_HOME%\platforms\android-36\android.jar" goto need_sdk
if not exist "%ANDROID_HOME%\build-tools\36.0.0\aapt2.exe" goto need_sdk
if not exist "%ANDROID_HOME%\build-tools\36.0.0\lib\apksigner.jar" goto need_sdk
set "ANDROID_SDK_ROOT=%ANDROID_HOME%"
echo Dang tao APK. Lan dau can Internet de tai phu thuoc Gradle.
echo Theo doi BUILD_APK.log neu buoc nay mat vai phut.
call android\gradlew.bat -p android :app:clean :app:assembleDebug --no-daemon >>"%TTL_LOG%" 2>&1
if errorlevel 1 goto failed
if not exist "%TTL_APK%" goto failed
"%JAVA_HOME%\bin\java.exe" -jar "%ANDROID_HOME%\build-tools\36.0.0\lib\apksigner.jar" verify --print-certs "%TTL_APK%" >>"%TTL_LOG%" 2>&1
if errorlevel 1 goto failed
"%ANDROID_HOME%\build-tools\36.0.0\aapt2.exe" dump badging "%TTL_APK%" >"%TTL_INFO%" 2>>"%TTL_LOG%"
if errorlevel 1 goto failed
findstr /B /L /C:"package: name='vn.toitulap.prototype' versionCode='522' versionName='0.1.522-pilot'" "%TTL_INFO%" >nul
if errorlevel 1 goto failed
findstr /B /L /C:"application-debuggable" "%TTL_INFO%" >nul
if errorlevel 1 goto failed
copy /Y "%TTL_APK%" "%TTL_RESULT%" >nul
if errorlevel 1 goto failed
certutil -hashfile "%TTL_RESULT%" SHA256 >>"%TTL_LOG%" 2>&1
echo.
echo Da tao va xac minh chu ky APK thu:
echo "%TTL_RESULT%"
echo Chi de cai thu tren dien thoai Android.
popd
if /I not "%~1"=="--no-pause" pause
exit /b 0
:need_sdk
echo Thieu Android SDK Platform 36 hoac Build-Tools 36.0.0.
echo Cai trong SDK Manager. Neu SDK o thu muc rieng, dat ANDROID_HOME.
>>"%TTL_LOG%" echo Missing Android SDK Platform 36 or Build-Tools 36.0.0.
:failed
echo.
echo Chua xac nhan APK cua lan chay nay. Xem BUILD_APK.log va BAT_DAU.txt.
popd
if /I not "%~1"=="--no-pause" pause
exit /b 2
:pick_jdk
if not exist "%~f1\bin\java.exe" exit /b 1
if not exist "%~f1\bin\javac.exe" exit /b 1
"%~f1\bin\javac.exe" -version >"%TTL_CHECK%" 2>&1
if errorlevel 1 goto wrong_jdk
findstr /R /C:"^javac 21[.]" /C:"^javac 21$" "%TTL_CHECK%" >nul
if errorlevel 1 goto wrong_jdk
type "%TTL_CHECK%" >>"%TTL_LOG%"
del /q "%TTL_CHECK%" >nul 2>&1
set "TTL_JDK=%~f1"
exit /b 0
:wrong_jdk
type "%TTL_CHECK%" >>"%TTL_LOG%"
del /q "%TTL_CHECK%" >nul 2>&1
exit /b 1
