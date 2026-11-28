import type {HealthGuide,HealthTool} from '../content/health-catalog';
import {HEALTH_TOOL_ILLUSTRATIONS,healthGuideIllustration} from '../content/health-illustrations';

/** Decorative illustration assets; never measurements, records or treatment results. */
export function HealthGlassArt({kind,className=''}:{kind:HealthTool;className?:string}){
 return <img className={'health-glass-art '+className} src={HEALTH_TOOL_ILLUSTRATIONS[kind]} alt="" width={512} height={512} loading="lazy" decoding="async" draggable={false} aria-hidden="true" data-health-art={kind}/>;
}

/** The sleep artwork remains the original image in both cards and the article dialog. */
export function HealthGuideArt({guide}:{guide:Pick<HealthGuide,'id'|'tool'>}){
 const size=guide.id==='sleep'?640:512;
 return <img className="health-glass-art" src={healthGuideIllustration(guide)} alt="" width={size} height={size} loading="lazy" decoding="async" draggable={false} aria-hidden="true" data-health-art={guide.tool} data-health-guide-art={guide.id}/>;
}
