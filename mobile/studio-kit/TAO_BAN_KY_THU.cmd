@echo off
setlocal DisableDelayedExpansion
pushd "%~dp0" || exit /b 1
set "TTL_LOG=%CD%\BUILD_AAB.log"
set "TTL_JDK="
set "TTL_CHECK=%TEMP%\ttl-jdk-%RANDOM%-%RANDOM%.txt"
set "TTL_KEYDIR=%USERPROFILE%\ToiTuLap-khoa-ky"
set "TTL_AAB=%CD%\android\app\build\outputs\bundle\release\app-release.aab"
set /p TTL_VC=<"%CD%\PHIEN_BAN.txt"
>"%TTL_LOG%" echo Toi Tu Lap - ban ky cho thu kin Google Play, versionCode %TTL_VC%
echo %TTL_VC%| findstr /R /X "[0-9][0-9][0-9][0-9][0-9][0-9][0-9][0-9]" >nul
if errorlevel 1 (
  echo PHIEN_BAN.txt khong hop le.
  goto failed
)
set "TTL_RESULT=%CD%\Toi-Tu-Lap-%TTL_VC%-thu-kin.aab"
if defined JAVA_HOME call :pick_jdk "%JAVA_HOME%"
if not defined TTL_JDK if defined ProgramFiles call :pick_jdk "%ProgramFiles%\Android\Android Studio\jbr"
if not defined TTL_JDK if defined LOCALAPPDATA call :pick_jdk "%LOCALAPPDATA%\Programs\Android Studio\jbr"
if not defined TTL_JDK for /f "delims=" %%P in ('where javac.exe 2^>nul') do if not defined TTL_JDK call :pick_jdk "%%~dpP.."
if not defined TTL_JDK (
  echo Thieu JDK 21 day du. Can co java.exe, javac.exe va keytool.exe.
  >>"%TTL_LOG%" echo Missing full JDK 21.
  goto failed
)
set "JAVA_HOME=%TTL_JDK%"
if not defined ANDROID_HOME if defined ANDROID_SDK_ROOT set "ANDROID_HOME=%ANDROID_SDK_ROOT%"
if not defined ANDROID_HOME if defined LOCALAPPDATA set "ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk"
if not defined ANDROID_HOME goto need_sdk
if not exist "%ANDROID_HOME%\platforms\android-36\android.jar" goto need_sdk
if not exist "%ANDROID_HOME%\build-tools\36.0.0\aapt2.exe" goto need_sdk
set "ANDROID_SDK_ROOT=%ANDROID_HOME%"

echo Buoc 1/3: khoa ky tai len (chi tao lan dau, luu tai %TTL_KEYDIR%)
powershell -NoProfile -ExecutionPolicy Bypass -File "%CD%\TAO_KHOA_KY.ps1" -Keytool "%JAVA_HOME%\bin\keytool.exe" -KeyDir "%TTL_KEYDIR%"
if errorlevel 1 goto failed

echo Buoc 2/3: dang tao ban ky. Lan dau can Internet de tai phu thuoc Gradle.
echo Theo doi BUILD_AAB.log neu buoc nay mat vai phut.
call android\gradlew.bat -p android :app:clean :app:bundleRelease -PttlTrack=testing -PttlVersionCode=%TTL_VC% -PttlVersionName=1.0.0 "-PttlKeystoreProperties=%TTL_KEYDIR%\keystore.properties" --no-daemon >>"%TTL_LOG%" 2>&1
if errorlevel 1 goto failed
if not exist "%TTL_AAB%" goto failed

echo Buoc 3/3: kiem tra chu ky
"%JAVA_HOME%\bin\jarsigner.exe" -verify "%TTL_AAB%" >>"%TTL_LOG%" 2>&1
if errorlevel 1 goto failed
"%JAVA_HOME%\bin\keytool.exe" -printcert -jarfile "%TTL_AAB%" >"%TEMP%\ttl-cert.txt" 2>>"%TTL_LOG%"
findstr /C:"CN=Toi Tu Lap" "%TEMP%\ttl-cert.txt" >nul
if errorlevel 1 (
  type "%TEMP%\ttl-cert.txt" >>"%TTL_LOG%"
  del /q "%TEMP%\ttl-cert.txt" >nul 2>&1
  goto failed
)
del /q "%TEMP%\ttl-cert.txt" >nul 2>&1
copy /Y "%TTL_AAB%" "%TTL_RESULT%" >nul
if errorlevel 1 goto failed
certutil -hashfile "%TTL_RESULT%" SHA256 >>"%TTL_LOG%" 2>&1
echo.
echo Da tao va kiem tra ban ky:
echo "%TTL_RESULT%"
echo Tai tep nay len Google Play Console, muc Closed testing (Kiem thu kin).
echo Moi lan tai len can goi moi (versionCode moi). Khong dung ban nay cho Production.
popd
if /I not "%~1"=="--no-pause" pause
exit /b 0
:need_sdk
echo Thieu Android SDK Platform 36 hoac Build-Tools 36.0.0.
echo Cai trong SDK Manager. Neu SDK o thu muc rieng, dat ANDROID_HOME.
>>"%TTL_LOG%" echo Missing Android SDK Platform 36 or Build-Tools 36.0.0.
:failed
echo.
echo Chua tao duoc ban ky. Xem BUILD_AAB.log va BAT_DAU.txt.
popd
if /I not "%~1"=="--no-pause" pause
exit /b 2
:pick_jdk
if not exist "%~f1\bin\java.exe" exit /b 1
if not exist "%~f1\bin\javac.exe" exit /b 1
if not exist "%~f1\bin\keytool.exe" exit /b 1
if not exist "%~f1\bin\jarsigner.exe" exit /b 1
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
