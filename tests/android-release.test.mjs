import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const md5 = path => createHash('md5').update(readFileSync(new URL('../' + path, import.meta.url))).digest('hex');

test('app Android không còn thanh "Bản thử" và tải tệp qua bảng chia sẻ', async () => {
  const main = read('mobile/main.tsx');
  assert.doesNotMatch(main, /prototype-toolbar|Bản thử Android|function Prototype/);
  assert.match(main, /installNativeDownloads\(\);/);
  assert.doesNotMatch(read('mobile/mobile.css'), /prototype-/);
  const dl = read('mobile/native-downloads.ts');
  assert.match(dl, /HTMLAnchorElement\.prototype\.click=function/);
  assert.match(dl, /Filesystem\.writeFile\(\{path,directory:Directory\.Data/);
  assert.match(dl, /Share\.share\(/);
  assert.match(read('mobile/android/app/src/main/res/xml/file_paths.xml'), /<files-path name="exports" path="exports\/" \/>/);
  const {safeFileName} = await import('../mobile/native-downloads.ts');
  assert.equal(safeFileName('Bản sao: dữ liệu/12', 'application/json'), 'Bản sao dữ liệu 12.json');
  assert.equal(safeFileName('', 'text/calendar'), 'toi-tu-lap.ics');
  assert.equal(safeFileName('lich.ics', 'text/calendar'), 'lich.ics');
});

test('bản phát hành: khoá ký ngoài git, versionCode truyền khi build, chặn khi chưa đủ điều kiện', () => {
  const gradle = read('mobile/android/app/build.gradle');
  assert.match(gradle, /rootProject\.file\('keystore\.properties'\)/);
  assert.match(gradle, /findProperty\('ttlVersionCode'\)/);
  assert.match(gradle, /required\.findAll \{ !it\.value \}/);
  assert.match(gradle, /ttlTrack == 'testing' \? readiness\.gates\.findAll \{ TESTING_GATES\.contains\(it\.key\) \} : readiness\.gates/);
  assert.doesNotMatch(gradle, /Prototype only/);
  const ignore = read('mobile/android/.gitignore');
  for (const line of ['*.jks', '*.keystore', 'keystore.properties']) assert.ok(ignore.split('\n').includes(line), line);
});

test('biểu tượng dùng Cò Vàng, màn mở app của hệ thống trùng màu màn hình khởi động, không còn hình mặc định của Capacitor', () => {
  assert.notEqual(md5('mobile/android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png'), '9e029293ab1ae8e3a6a7b7d0b7177e46');
  assert.match(read('mobile/android/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml'), /@mipmap\/ic_launcher_background/);
  assert.match(read('mobile/android/app/src/main/res/values/styles.xml'), /windowSplashScreenBackground">@color\/launch_background</);
  assert.match(read('mobile/android/app/src/main/res/values/strings.xml'), /<string name="app_name">Tôi Tự Lập<\/string>/);
});

test('bản ký cho thử kín: chỉ cần các mục trước khi giao người thử, khoá ký nằm ngoài gói và ngoài git', () => {
  const gradle = read('mobile/android/app/build.gradle');
  const gates = JSON.parse(read('release/readiness.json')).gates;
  const testing = gradle.match(/def TESTING_GATES = \[([^\]]+)\]/)[1].match(/'([A-Za-z]+)'/g).map((s) => s.slice(1, -1));
  for (const gate of testing) assert.ok(gate in gates, gate);
  for (const later of ['googleDeveloperAccountVerified', 'dataSafetyAndAppPrivacySubmitted', 'realDeviceAcceptance', 'androidSignedBundle', 'nativeNetworkAndSdkAudit']) assert.ok(!testing.includes(later), later);
  assert.ok(testing.every((gate) => gates[gate] === true), 'các mục cho bản thử đã đạt');
  assert.match(gradle, /ttlTrack chỉ nhận production hoặc testing/);
  assert.match(gradle, /findProperty\('ttlKeystoreProperties'\)/);
  const cmd = read('mobile/studio-kit/TAO_BAN_KY_THU.cmd');
  assert.match(cmd, /-PttlTrack=testing/);
  assert.match(cmd, /ToiTuLap-khoa-ky/);
  assert.match(cmd, /keytool\.exe" -printcert -jarfile/);
  assert.match(cmd, /\r\n/);
  const ps = read('mobile/studio-kit/TAO_KHOA_KY.ps1');
  assert.match(ps, /-storepass:env TTL_KEY_PASS -keypass:env TTL_KEY_PASS/);
  assert.match(ps, /Read-Host -AsSecureString/);
  assert.match(ps, /Remove-Item Env:TTL_KEY_PASS/);
  assert.doesNotMatch(ps, /Write-Host[^\n]*\$pass/);
  assert.match(ps, /exit 3/, 'không ghi đè khi thư mục khoá thiếu một tệp');
  const pack = read('mobile/scripts/package-studio-pilot.py');
  assert.match(pack, /"TAO_BAN_KY_THU\.cmd", "TAO_KHOA_KY\.ps1"/);
  assert.match(pack, /must not contain keys, key settings or built packages/);
});
