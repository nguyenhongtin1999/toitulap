import type {ImgHTMLAttributes} from 'react';
type Props=Omit<ImgHTMLAttributes<HTMLImageElement>,'src'> & {src:string|{src:string};fill?:boolean;priority?:boolean;unoptimized?:boolean;quality?:number};
export default function LocalImage({src,fill,priority,unoptimized,quality,style,...props}:Props){return <img {...props} src={typeof src==='string'?src:src.src} loading={priority?'eager':props.loading} style={fill?{position:'absolute',inset:0,width:'100%',height:'100%',...style}:style}/>;}
