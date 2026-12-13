# Tạo khoá ký tải lên (upload key) cho Google Play, một lần duy nhất trên máy này.
# Khoá và mật khẩu chỉ nằm trong thư mục KeyDir trên máy của bạn; không gửi đi đâu.
param(
  [Parameter(Mandatory = $true)][string]$Keytool,
  [Parameter(Mandatory = $true)][string]$KeyDir
)
$ErrorActionPreference = 'Stop'
$store = Join-Path $KeyDir 'toitulap-upload.jks'
$props = Join-Path $KeyDir 'keystore.properties'
$hasStore = Test-Path -LiteralPath $store
$hasProps = Test-Path -LiteralPath $props
if ($hasStore -and $hasProps) { Write-Host 'Da co khoa ky trong' $KeyDir '- dung lai khoa nay.'; exit 0 }
if ($hasStore -or $hasProps) {
  Write-Host 'Thu muc khoa ky chi con mot trong hai tep (toitulap-upload.jks, keystore.properties).'
  Write-Host 'Khong tao khoa moi de tranh ghi de. Kiem tra lai thu muc:' $KeyDir
  exit 3
}
if (-not (Test-Path -LiteralPath $Keytool)) { Write-Host 'Khong tim thay keytool.exe trong JDK.'; exit 2 }

function Read-Secret([string]$Prompt) {
  $secure = Read-Host -AsSecureString $Prompt
  $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
  try { [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) } finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
}
# Java đọc keystore.properties theo ISO-8859-1: chuyển ký tự ngoài ASCII thành \uXXXX, gấp đôi dấu \.
function Escape-Property([string]$Value) {
  $out = New-Object Text.StringBuilder
  foreach ($c in $Value.ToCharArray()) {
    if ($c -eq [char]'\') { [void]$out.Append('\\') }
    elseif ([int]$c -lt 0x20 -or [int]$c -gt 0x7E) { [void]$out.Append(('\u{0:x4}' -f [int]$c)) }
    else { [void]$out.Append($c) }
  }
  $out.ToString()
}

Write-Host 'Tao khoa ky tai len Google Play. Mat khau: it nhat 8 ky tu, chi gom chu khong dau, so va ky hieu, khong co dau cach.'
$pass = Read-Secret 'Dat mat khau khoa ky'
if ($pass -notmatch '^[\x21-\x7E]{8,}$') { Write-Host 'Mat khau chua dung yeu cau.'; exit 4 }
$again = Read-Secret 'Nhap lai mat khau'
if ($pass -cne $again) { Write-Host 'Hai lan nhap khong khop.'; exit 4 }

New-Item -ItemType Directory -Force -Path $KeyDir | Out-Null
$env:TTL_KEY_PASS = $pass
try {
  & $Keytool -genkeypair -keystore $store -storetype PKCS12 -alias upload -keyalg RSA -keysize 4096 -validity 10000 `
    -dname 'CN=Toi Tu Lap, O=Toi Tu Lap, C=VN' -storepass:env TTL_KEY_PASS -keypass:env TTL_KEY_PASS
  $code = $LASTEXITCODE
} finally {
  Remove-Item Env:TTL_KEY_PASS -ErrorAction SilentlyContinue
}
if ($code -ne 0 -or -not (Test-Path -LiteralPath $store)) {
  Remove-Item -LiteralPath $store -Force -ErrorAction SilentlyContinue
  Write-Host 'keytool chua tao duoc khoa.'
  exit 5
}
$lines = @(
  'storeFile=' + (Escape-Property ($store -replace '\\', '/')),
  'storePassword=' + (Escape-Property $pass),
  'keyAlias=upload',
  'keyPassword=' + (Escape-Property $pass)
)
[IO.File]::WriteAllLines($props, $lines, (New-Object Text.UTF8Encoding($false)))
$pass = $null; $again = $null
Write-Host ''
Write-Host 'Da tao khoa ky trong' $KeyDir
Write-Host 'HAY SAO LUU ca thu muc nay va ghi nho mat khau o noi an toan (khong gui qua chat).'
Write-Host 'Mat khoa van xin cap lai duoc qua Google Play (Play App Signing), nhung mat thoi gian.'
exit 0
