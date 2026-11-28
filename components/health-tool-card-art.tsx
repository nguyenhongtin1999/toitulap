import type {HealthTool} from '../content/health-catalog';
import {HEALTH_TOOL_ILLUSTRATIONS} from '../content/health-illustrations';

/** Shared new artwork for each home tool, matching its detail cover and ticket. */
export function HealthToolCardArt({kind}:{kind:HealthTool}){
 return <span className="health-paper-object health-tool-card-art" data-health-art={kind} aria-hidden="true"><img src={HEALTH_TOOL_ILLUSTRATIONS[kind]} alt="" width={512} height={512} loading="lazy" decoding="async" draggable={false}/></span>;
}
