import { normalizeAvatarFrame } from './avatar-frames.mjs';
import { validTaskRecord } from './task-records.mjs';
import { COACH_HISTORY_KEY, validCoachHistoryRecord } from './coach-history.mjs';
import { LIFE_RECORD_GROUPS, LIFE_CONSENT_KEY, validLifeRecord } from './life-records.mjs';
import { CHECKLIST_KEY, validChecklistRecord } from './checklists.mjs';
import { HOME_APPS_KEY } from './home-apps.mjs';
import { HOME_WALLPAPER_KEY, validHomeWallpaper } from './home-wallpapers.mjs';
import { validIncidentFollowup } from './incident-followup-record.mjs';
import {normalizeIncidentCase} from './incident-context-record.mjs';
import {LAUNDRY_RECEIPTS_KEY,validLaundryReceipts} from './laundry-records.mjs';
import {COLLECTIONS_KEY,validCollectionsRecord} from './collections-records.mjs';
import {validNoticeSettings} from './notifications.mjs';

export const ACCOUNT_KEYS = new Set([
  ...Object.keys(LIFE_RECORD_GROUPS), LIFE_CONSENT_KEY,
  CHECKLIST_KEY,
  HOME_APPS_KEY,
  HOME_WALLPAPER_KEY,
  LAUNDRY_RECEIPTS_KEY,
  COLLECTIONS_KEY,
  'ttl-os-completed','ttl-os-documents','ttl-os-incident-tickets','ttl-os-widgets','ttl-os-widgets-layout-version','ttl-os-day-mode','ttl-os-calendar-checks','ttl-os-custom-reminders','ttl-os-quick-captures','ttl-os-quick-favorites','ttl-os-notification-read','ttl-os-notification-dismissed','ttl-os-notification-settings','ttl-os-notification-snoozed','ttl-os-pack-checks','ttl-os-roommate-agreements','ttl-os-action-profile','ttl-os-appearance','ttl-os-first-relief-seen-v1','ttl-os-user-profile','ttl-os-saved-items','ttl-os-offline-pack','ttl-os-reduce-motion','ttl-os-menu-large-text','ttl-os-text-size','ttl-os-saved-weekly-insight','ttl-os-tool-state',COACH_HISTORY_KEY
]);
const plainKeys = new Set(['ttl-os-widgets-layout-version','ttl-os-day-mode','ttl-os-appearance','ttl-os-first-relief-seen-v1','ttl-os-reduce-motion','ttl-os-menu-large-text','ttl-os-text-size','ttl-os-saved-weekly-insight']);
const listKeys = new Set([HOME_APPS_KEY,'ttl-os-completed','ttl-os-widgets','ttl-os-calendar-checks','ttl-os-custom-reminders','ttl-os-quick-favorites','ttl-os-notification-read','ttl-os-notification-dismissed','ttl-os-notification-snoozed','ttl-os-roommate-agreements','ttl-os-saved-items']);
export const isObject = value => !!value && typeof value === 'object' && !Array.isArray(value);
export function normalizeRecords(input, allowInlineAvatar = false, allowPremiumFrames = false) {
  if (!isObject(input)) throw new Error('Dữ liệu không đúng định dạng.');
  /** @type {Record<string, string>} */
  const result = {};
  for (const [key, raw] of Object.entries(input)) {
    if (!ACCOUNT_KEYS.has(key) || typeof raw !== 'string' || raw.length > (allowInlineAvatar && (key === 'ttl-os-user-profile'||key===HOME_WALLPAPER_KEY) ? 1_510_000 : 150_000)) continue;
    if (plainKeys.has(key)) { if (raw.length <= 1000) result[key] = raw; continue; }
    let value;
    try { value = JSON.parse(raw); } catch { continue; }
    if (key===HOME_WALLPAPER_KEY) {
      if(!validHomeWallpaper(value,allowInlineAvatar))continue;
      value={preset:value.preset,photo:value.photo};
    }
    if ((LIFE_RECORD_GROUPS[key] || key===LIFE_CONSENT_KEY) && !validLifeRecord(key,value)) continue;
    if (listKeys.has(key) && (!Array.isArray(value) || value.length > 1000 || !value.every(v => typeof v === 'string' && v.length <= 3000))) continue;
    if (['ttl-os-documents','ttl-os-pack-checks'].includes(key) && (!isObject(value) || !Object.values(value).every(v => Array.isArray(v) && v.every(x => typeof x === 'string')))) continue;
    if (['ttl-os-incident-tickets','ttl-os-action-profile','ttl-os-tool-state'].includes(key) && !isObject(value)) continue;
    if (key === 'ttl-os-notification-settings' && !validNoticeSettings(value)) continue;
    if (key === COACH_HISTORY_KEY && !validCoachHistoryRecord(value)) continue;
    if (key === LAUNDRY_RECEIPTS_KEY && !validLaundryReceipts(value)) continue;
    if (key === CHECKLIST_KEY && !validChecklistRecord(value)) continue;
    if (key === COLLECTIONS_KEY && !validCollectionsRecord(value)) continue;
    if (key === 'ttl-os-incident-tickets' && !Object.values(value).every(v => isObject(v) && typeof v.incidentId === 'string' && Array.isArray(v.completedSteps) && v.completedSteps.every(x => typeof x === 'string') && ['contact','evidence','checkpoint'].every(k => typeof v[k] === 'string') && typeof v.safe === 'boolean')) continue;
    // Keep legacy evidence/tasks even when optional follow-up or case context is malformed.
    if (key === 'ttl-os-incident-tickets') value=Object.fromEntries(Object.entries(value).map(([id,ticket])=>{
      const original=normalizeIncidentCase(ticket,ticket.incidentId);
      if(!Object.hasOwn(original,'followup'))return [id,original];
      if(validIncidentFollowup(original.followup))return [id,{...original,followup:normalizeIncidentCase(original.followup,original.incidentId)}];
      const {followup,...rest}=original;return [id,rest];
    }));
    if (key === 'ttl-os-action-profile' && (!['focusArea','timeBudget','supportStyle'].every(k => typeof value[k] === 'string') || typeof value.historyEnabled !== 'boolean')) continue;
    if (key === 'ttl-os-quick-captures' && (!Array.isArray(value) || value.length > 1000 || !value.every(validTaskRecord))) continue;
    if (key === 'ttl-os-offline-pack' && (!isObject(value) || typeof value.savedAt !== 'string' || !Array.isArray(value.guides))) continue;
    if (key === 'ttl-os-user-profile') {
      if (!isObject(value) || typeof value.name !== 'string') continue;
      const avatar = typeof value.avatar === 'string' && (/^\/api\/account\/avatar\?id=[a-f0-9-]{36}$/.test(value.avatar) || (allowInlineAvatar && /^data:image\/(jpeg|png|webp);base64,/.test(value.avatar))) ? value.avatar : '';
      value = {name:value.name.trim().slice(0,60),bio:typeof value.bio === 'string' ? value.bio.slice(0,240) : '',location:typeof value.location === 'string' ? value.location.slice(0,80) : '',avatar,avatarFrame:normalizeAvatarFrame(value.avatarFrame,allowPremiumFrames),cover:['aura','ocean','night'].includes(value.cover) ? value.cover : 'aura'};
    }
    result[key] = JSON.stringify(value);
  }
  if (JSON.stringify(result).length > (allowInlineAvatar ? 3_200_000 : 450_000)) throw new Error('Dữ liệu vượt quá dung lượng cho phép.');
  return result;
}
