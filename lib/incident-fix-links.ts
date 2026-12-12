import {FIX_INCIDENT, INCIDENT_FIXES} from '../content/incident-fix-links.ts';
import type {QuickFix} from '../content/quick-fixes.ts';
import {fixByRef} from './quick-fixes.ts';

/** Bài Gỡ rối cho một sự cố: bài đúng tình huống đang chọn trước, rồi bài dùng chung. */
export function incidentFixes(incidentId: string, caseId?: string, limit = 3): QuickFix[] {
  const links = INCIDENT_FIXES[incidentId] ?? [];
  const ordered = [...links.filter(link => link.cases && caseId && link.cases.includes(caseId)), ...links.filter(link => !link.cases)];
  const picked: QuickFix[] = [];
  for (const link of ordered) {
    const fix = fixByRef(link.ref);
    if (fix && !picked.includes(fix)) picked.push(fix);
    if (picked.length >= limit) break;
  }
  return picked;
}

/** Sự cố cùng chủ đề với một bài Gỡ rối, nếu có. */
export const fixIncident = (ref: string) => FIX_INCIDENT[ref] ?? null;
