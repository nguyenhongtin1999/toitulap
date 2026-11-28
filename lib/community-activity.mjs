export const PRESENCE_TTL_MS = 120000;
export const PRESENCE_HEARTBEAT_MS = 45000;
export const validCommunityId = value => typeof value === 'string' && /^[a-f0-9-]{36}$/.test(value);
export const communityDayStart = now => Math.floor((now + 25200000) / 86400000) * 86400000 - 25200000;
// Friendship grants access only to friends posts. A group's membership is checked independently.
export const COMMUNITY_POST_VISIBILITY = "(p.audience='community' OR (p.audience IN ('friends','private') AND (p.author_id=? OR (p.audience='friends' AND EXISTS(SELECT 1 FROM community_friends f WHERE f.status='accepted' AND ((f.low_id=? AND f.high_id=p.author_id) OR (f.high_id=? AND f.low_id=p.author_id)))))) OR (p.audience='group' AND EXISTS(SELECT 1 FROM community_group_members m WHERE m.group_id=p.group_id AND m.account_id=?)))";
export const COMMUNITY_FRIEND_FILTER = "(p.audience IN ('community','friends') AND (p.author_id=? OR EXISTS(SELECT 1 FROM community_friends f WHERE f.status='accepted' AND ((f.low_id=? AND f.high_id=p.author_id) OR (f.high_id=? AND f.low_id=p.author_id)))))";
export const COMMUNITY_ACTIVITY_CHANGED = 'ttl-community-activity-changed';
export function communityActivityChanged() {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(COMMUNITY_ACTIVITY_CHANGED));
}
