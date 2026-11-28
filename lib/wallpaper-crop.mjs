/** @typedef {{zoom:number,x:number,y:number}} WallpaperCrop */
export const MAX_WALLPAPER_ZOOM=4;
export const INITIAL_WALLPAPER_CROP=Object.freeze({zoom:1,x:0,y:0});

// Frame height is one unit, so crop placement stays stable when the preview resizes.
/** @param {number} width @param {number} height @param {number} aspect @param {WallpaperCrop} crop */
export function wallpaperCropGeometry(width,height,aspect,crop) {
  const zoom=Math.max(1,Math.min(MAX_WALLPAPER_ZOOM,crop.zoom));
  const scale=Math.max(aspect/width,1/height)*zoom;
  const imageWidth=width*scale,imageHeight=height*scale;
  const x=Math.max(-(imageWidth-aspect)/2,Math.min((imageWidth-aspect)/2,crop.x));
  const y=Math.max(-(imageHeight-1)/2,Math.min((imageHeight-1)/2,crop.y));
  return {zoom,x,y,scale,imageWidth,imageHeight,
    source:{x:((imageWidth-aspect)/2-x)/scale,y:((imageHeight-1)/2-y)/scale,width:aspect/scale,height:1/scale}};
}

/** @param {number} width @param {number} height @param {number} aspect @param {WallpaperCrop} crop */
export function constrainWallpaperCrop(width,height,aspect,crop) {
  const {zoom,x,y}=wallpaperCropGeometry(width,height,aspect,crop);
  return {zoom,x,y};
}

/** @param {number} width @param {number} height @param {number} aspect @param {WallpaperCrop} crop @param {number} zoom @param {{x:number,y:number}} anchor */
export function zoomWallpaperCrop(width,height,aspect,crop,zoom,anchor={x:0,y:0}) {
  const next=Math.max(1,Math.min(MAX_WALLPAPER_ZOOM,zoom)),ratio=next/crop.zoom;
  return constrainWallpaperCrop(width,height,aspect,{zoom:next,x:anchor.x-(anchor.x-crop.x)*ratio,y:anchor.y-(anchor.y-crop.y)*ratio});
}
