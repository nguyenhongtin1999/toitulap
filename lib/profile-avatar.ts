import { normalizeAvatarFrame } from "./avatar-frames.mjs";

export type ProfileAppearance = { avatar: string; frame: string };
export type SharedAvatar = { avatar: string; version: number; profileVersion: number; canonical: boolean };
export type AvatarProfile = { account_id: string; avatar_id?: string | null; avatar_updated_at?: number; updated_at?: number };

export function sharedAvatarFor(profile: AvatarProfile | null, legacy = ""): SharedAvatar {
  const version = Number.isSafeInteger(profile?.avatar_updated_at) ? profile!.avatar_updated_at! : 0;
  const id = typeof profile?.avatar_id === 'string' && /^[a-f0-9-]{36}$/.test(profile.avatar_id) ? profile.avatar_id : '';
  return { avatar: id ? '/api/community/media/' + id : version > 0 ? '' : isProfileAvatar(legacy) ? legacy : '', version, profileVersion: profile?.updated_at || 0, canonical: !!id || version > 0 };
}

export function authorAvatarURL(id: unknown, version = 0, publicOnly = false): string {
  return typeof id === 'string' && /^[a-f0-9-]{36}$/.test(id) ? '/api/community/avatars/' + id + '?v=' + (Number.isSafeInteger(version) && version >= 0 ? version : 0) + (publicOnly ? '&preview=public' : '') : '';
}

export function isProfileAvatar(value: unknown): value is string {
  return typeof value === "string" && ((/^data:image\/(jpeg|png|webp);base64,/.test(value) && value.length < 1_500_000) || /^\/api\/account\/avatar\?id=[a-f0-9-]{36}$/.test(value));
}

export function readStoredProfileAvatar(storage: Pick<Storage, "getItem">): string {
  return readStoredProfileAppearance(storage).avatar;
}

export function readStoredProfileAppearance(storage: Pick<Storage, "getItem">, allowPremiumFrames = false): ProfileAppearance {
  try {
    const profile = JSON.parse(storage.getItem("ttl-os-user-profile") || "null");
    return { avatar: isProfileAvatar(profile?.avatar) ? profile.avatar : "", frame: normalizeAvatarFrame(profile?.avatarFrame, allowPremiumFrames) };
  } catch {
    return { avatar: "", frame: "none" };
  }
}
