import QRCode from 'qrcode';
import {petQrText} from './pet-identity.mjs';
/** The same real QR matrix drives the screen, enlarged view and exported image. */
export function petQrMatrix(p,contact=false){
 const qr=QRCode.create(petQrText(p,contact),{errorCorrectionLevel:'M'});
 return {size:qr.modules.size,data:qr.modules.data};
}
export function petQrPath(matrix){
 let path='';for(let y=0;y<matrix.size;y++)for(let x=0;x<matrix.size;x++)if(matrix.data[y*matrix.size+x])path+=`M${x+4} ${y+4}h1v1h-1z`;
 return path;
}
