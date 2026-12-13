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
  assert.match(gradle, /readiness\.gates\.findAll \{ !it\.value \}/);
  assert.doesNotMatch(gradle, /Prototype only/);
  const ignore = read('mobile/android/.gitignore');
  for (const line of ['*.jks', '*.keystore', 'keystore.properties']) assert.ok(ignore.split('\n').includes(line), line);
});

test('biểu tượng và màn chờ dùng Cò Vàng, không còn hình mặc định của Capacitor', () => {
  assert.notEqual(md5('mobile/android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png'), '9e029293ab1ae8e3a6a7b7d0b7177e46');
  assert.match(read('mobile/android/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml'), /@mipmap\/ic_launcher_background/);
  assert.match(read('mobile/android/app/src/main/res/values/styles.xml'), /windowSplashScreenBackground">#3F74F2/);
  assert.match(read('mobile/android/app/src/main/res/values/strings.xml'), /<string name="app_name">Tôi Tự Lập<\/string>/);
});
