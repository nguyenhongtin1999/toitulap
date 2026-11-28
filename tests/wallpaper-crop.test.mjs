import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_WALLPAPER_CROP, constrainWallpaperCrop, wallpaperCropGeometry, zoomWallpaperCrop } from '../lib/wallpaper-crop.mjs';

test('portrait and landscape photos fill the phone frame without cropping outside the image',()=>{
  const aspect=410/888;
  for(const [width,height] of [[2400,1600],[1200,3000],[800,800]]) {
    for(const zoom of [1,2.5,4]) {
      for(const offset of [-100,0,100]) {
        const {source,imageWidth,imageHeight}=wallpaperCropGeometry(width,height,aspect,{zoom,x:offset,y:offset});
        assert.ok(imageWidth>=aspect-1e-9&&imageHeight>=1-1e-9);
        assert.ok(source.x>=-1e-9&&source.y>=-1e-9);
        assert.ok(source.x+source.width<=width+1e-9&&source.y+source.height<=height+1e-9);
        assert.ok(Math.abs(source.width/source.height-aspect)<1e-9);
      }
    }
  }
});

test('zoom keeps the selected point under a pinch anchor and shrinking recenters within bounds',()=>{
  const width=2400,height=1600,aspect=410/888,anchor={x:.08,y:.1};
  const before=wallpaperCropGeometry(width,height,aspect,INITIAL_WALLPAPER_CROP);
  const after=wallpaperCropGeometry(width,height,aspect,zoomWallpaperCrop(width,height,aspect,INITIAL_WALLPAPER_CROP,2,anchor));
  assert.ok(Math.abs((anchor.x-before.x)/before.scale-(anchor.x-after.x)/after.scale)<1e-9);
  assert.ok(Math.abs((anchor.y-before.y)/before.scale-(anchor.y-after.y)/after.scale)<1e-9);
  const reset=zoomWallpaperCrop(width,height,aspect,{zoom:4,x:3,y:1.5},1);
  assert.equal(reset.y,0);
});

test('zoom limits and extreme pans keep the crop usable on a resized preview',()=>{
  const low=constrainWallpaperCrop(800,1600,.5,{zoom:-3,x:100,y:-100});
  assert.ok(low.zoom===1&&low.x===0&&low.y===0);
  const high=constrainWallpaperCrop(800,1600,.5,{zoom:10,x:100,y:-100});
  assert.deepEqual(high,{zoom:4,x:.75,y:-1.5});
});
