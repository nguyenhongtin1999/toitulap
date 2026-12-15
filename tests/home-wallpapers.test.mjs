import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_HOME_WALLPAPER, HOME_WALLPAPER_KEY, HOME_WALLPAPERS, isWallpaperPhoto, restoreHomeWallpaper } from '../lib/home-wallpapers.mjs';
import { normalizeRecords } from '../lib/account-data.mjs';

test('restoring a wallpaper keeps the chosen preset and returns to the default for damaged data',()=>{
  assert.deepEqual(restoreHomeWallpaper('{broken'),DEFAULT_HOME_WALLPAPER);
  assert.deepEqual(restoreHomeWallpaper('{"preset":"unknown","photo":null}'),DEFAULT_HOME_WALLPAPER);
  assert.deepEqual(restoreHomeWallpaper('{"preset":"ocean","photo":null}'),{preset:'ocean',photo:null});
  assert.deepEqual(restoreHomeWallpaper('{"preset":"aurora","photo":null}'),{preset:'aurora',photo:null});
  assert.deepEqual(restoreHomeWallpaper('{"preset":"photo","photo":null}'),DEFAULT_HOME_WALLPAPER);
});
test('guest photos remain local while account records accept only private image references',()=>{
  const photo='data:image/webp;base64,UklGRldFQlA=';
  const data={[HOME_WALLPAPER_KEY]:JSON.stringify({preset:'photo',photo})};
  assert.deepEqual(normalizeRecords(data,true),data);
  assert.deepEqual(normalizeRecords(data),{});
  assert.equal(isWallpaperPhoto('https://external.test/image.jpg',true),false);
  assert.equal(isWallpaperPhoto('data:image/svg+xml;base64,PHN2Zz4=',true),false);
  assert.equal(isWallpaperPhoto('data:image/webp;base64,not-valid!'),false);
});
test('Cực quang preset sits after Xanh dịu with light and dark layers',()=>{
  assert.deepEqual(HOME_WALLPAPERS.map(item=>item.id),['default','ocean','sunset','mint','aurora']);
  const aurora=HOME_WALLPAPERS.find(item=>item.id==='aurora');
  assert.equal(aurora.name,'Cực quang');
  for(const layer of [aurora.light,aurora.dark])assert.match(layer,/^radial-gradient\(.*linear-gradient\([^)]*\)$/);
});
