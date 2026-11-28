/** Subscription grants are server-owned configuration, shared with the existing Plus/Pro AI service. */
export function membershipFromGrants(raw,accountId,at=Date.now()){
 try{
  const all=JSON.parse(raw||'{}'),grant=all&&typeof all==='object'&&!Array.isArray(all)&&Object.hasOwn(all,accountId)?all[accountId]:null;
  if(grant&&typeof grant==='object'&&!Array.isArray(grant)&&grant.status==='active'&&['plus','pro'].includes(grant.plan)&&Number.isSafeInteger(grant.expiresAt)&&grant.expiresAt>at)return {plan:grant.plan,expiresAt:grant.expiresAt};
 }catch{}
 return {plan:'free',expiresAt:0};
}
/** Consume only the authenticated session's grant; profile fields and role never grant pet designs. */
export function membershipPlan(session,at=Date.now()){
 const m=session?.membership;
 return session?.kind==='member'&&session.account?.id&&m&&['plus','pro'].includes(m.plan)&&Number.isSafeInteger(m.expiresAt)&&m.expiresAt>at?m.plan:'free';
}
