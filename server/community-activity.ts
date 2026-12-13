import {bodyJson,HttpError} from './account-service.ts';
import {communityDayStart,PRESENCE_TTL_MS,validCommunityId} from '../lib/community-activity.mjs';
import {assertClean} from './community-safety.ts';

const json=(value:unknown,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store, private','Vary':'Cookie, Authorization','X-Content-Type-Options':'nosniff'}});
const requireViewer=(viewer:string)=>{if(!viewer)throw new HttpError(401,'Đăng nhập để xem vòng tròn của bạn.');};
const profileFor=(db:D1Database,viewer:string)=>db.prepare('SELECT account_id,display_name,friend_code,show_activity FROM community_profiles WHERE account_id=?').bind(viewer).first<{account_id:string;display_name:string;friend_code:string;show_activity:number}>();
export async function requireGroupMember(db:D1Database,group:string,viewer:string) {
  requireViewer(viewer);
  if(!validCommunityId(group)||!await db.prepare('SELECT id FROM community_group_members WHERE group_id=? AND account_id=?').bind(group,viewer).first())throw new HttpError(403,'Bạn cần tham gia nhóm để xem nội dung này.');
}
async function groupsFor(db:D1Database,viewer:string,now:number) {
  return (await db.prepare("SELECT g.id,g.name,g.description,g.join_code,g.owner_id,m.joined_at,(SELECT COUNT(*) FROM community_group_members allm WHERE allm.group_id=g.id) members,(SELECT COUNT(DISTINCT live.account_id) FROM community_group_members live JOIN community_profiles a ON a.account_id=live.account_id WHERE live.group_id=g.id AND a.show_activity=1 AND EXISTS(SELECT 1 FROM community_presence pr WHERE pr.account_id=live.account_id AND pr.seen_at>?)) active,(SELECT COUNT(*) FROM community_posts p WHERE p.group_id=g.id AND p.audience='group' AND p.author_id<>? AND p.created_at>COALESCE((SELECT r.seen_at FROM community_activity_reads r WHERE r.account_id=? AND r.channel='group:'||g.id),MAX(m.joined_at,?)) AND p.created_at<=?) new_posts FROM community_groups g JOIN community_group_members m ON m.group_id=g.id AND m.account_id=? ORDER BY g.created_at DESC LIMIT 50").bind(now-PRESENCE_TTL_MS,viewer,viewer,communityDayStart(now),now,viewer).all()).results;
}
export async function handleCommunityActivity(request:Request,db:D1Database,viewer:string,path:string,now=Date.now()):Promise<Response|null> {
  if(path==='/activity'&&request.method==='GET') {
    const community=await db.prepare("SELECT COUNT(*) total FROM community_posts WHERE audience='community' AND created_at>=? AND created_at<=? AND author_id<>?").bind(communityDayStart(now),now,viewer).first<{total:number}>();
    const recent=await db.prepare("SELECT p.id,p.author_id,p.body,p.topic,p.created_at,a.display_name author_name FROM community_posts p JOIN community_profiles a ON a.account_id=p.author_id WHERE p.audience='community' AND p.created_at<=? ORDER BY p.created_at DESC,p.id DESC LIMIT 2").bind(now).all();
    if(!viewer)return json({checkedAt:now,profile:null,friends:null,groups:[],groups_active:0,community:{new_posts:community?.total||0,recent:recent.results}});
    const [profile,friends,people,groups,groupsActive]=await Promise.all([
      profileFor(db,viewer),
      db.prepare("SELECT COUNT(*) total,COALESCE(SUM(CASE WHEN a.show_activity=1 AND EXISTS(SELECT 1 FROM community_presence pr WHERE pr.account_id=a.account_id AND pr.seen_at>?) THEN 1 ELSE 0 END),0) active FROM community_friends f JOIN community_profiles a ON a.account_id=CASE WHEN f.low_id=? THEN f.high_id ELSE f.low_id END WHERE (f.low_id=? OR f.high_id=?) AND f.status='accepted'").bind(now-PRESENCE_TTL_MS,viewer,viewer,viewer).first<{total:number;active:number}>(),
      db.prepare("SELECT a.account_id,a.display_name FROM community_friends f JOIN community_profiles a ON a.account_id=CASE WHEN f.low_id=? THEN f.high_id ELSE f.low_id END WHERE (f.low_id=? OR f.high_id=?) AND f.status='accepted' AND a.show_activity=1 AND EXISTS(SELECT 1 FROM community_presence pr WHERE pr.account_id=a.account_id AND pr.seen_at>?) ORDER BY a.display_name LIMIT 3").bind(viewer,viewer,viewer,now-PRESENCE_TTL_MS).all(),
      groupsFor(db,viewer,now),
      db.prepare('SELECT COUNT(DISTINCT m.account_id) total FROM community_group_members m JOIN community_profiles a ON a.account_id=m.account_id WHERE a.show_activity=1 AND EXISTS(SELECT 1 FROM community_group_members mine WHERE mine.group_id=m.group_id AND mine.account_id=?) AND EXISTS(SELECT 1 FROM community_presence pr WHERE pr.account_id=m.account_id AND pr.seen_at>?)').bind(viewer,now-PRESENCE_TTL_MS).first<{total:number}>(),
    ]);
    const fresh=await db.prepare("SELECT COUNT(*) total FROM community_posts p WHERE p.author_id<>? AND p.audience IN ('community','friends') AND p.created_at>COALESCE((SELECT seen_at FROM community_activity_reads WHERE account_id=? AND channel='friends'),?) AND p.created_at<=? AND EXISTS(SELECT 1 FROM community_friends f WHERE f.status='accepted' AND ((f.low_id=? AND f.high_id=p.author_id) OR (f.high_id=? AND f.low_id=p.author_id)))").bind(viewer,viewer,communityDayStart(now),now,viewer,viewer).first<{total:number}>();
    const pending=await db.prepare("SELECT COUNT(*) total FROM community_friends WHERE status='pending' AND requester_id<>? AND (low_id=? OR high_id=?)").bind(viewer,viewer,viewer).first<{total:number}>();
    return json({checkedAt:now,profile,friends:{total:friends?.total||0,active:friends?.active||0,new_posts:fresh?.total||0,pending:pending?.total||0,people:people.results},groups,groups_active:groupsActive?.total||0,community:{new_posts:community?.total||0,recent:recent.results}});
  }
  if(path==='/activity/presence'&&request.method==='POST') {
    requireViewer(viewer);
    const payload=await bodyJson(request,700);
    if(!validCommunityId(payload.connectionId)||typeof payload.active!=='boolean')throw new HttpError(400,'Trạng thái hoạt động chưa hợp lệ.');
    const profile=await profileFor(db,viewer);
    if(!profile)return json({enabled:false,profile:false});
    if(!payload.active||!profile.show_activity) {
      await db.prepare('DELETE FROM community_presence WHERE account_id=? AND connection_id=?').bind(viewer,payload.connectionId).run();
    } else {
      const known=await db.prepare('SELECT id FROM community_presence WHERE account_id=? AND connection_id=?').bind(viewer,payload.connectionId).first();
      if(!known) {
        const connections=await db.prepare('SELECT COUNT(*) total FROM community_presence WHERE account_id=? AND seen_at>?').bind(viewer,now-PRESENCE_TTL_MS).first<{total:number}>();
        if((connections?.total||0)>=10)throw new HttpError(429,'Đã có nhiều phiên đang hoạt động. Hãy đóng bớt cửa sổ.');
      }
      await db.batch([
        db.prepare('DELETE FROM community_presence WHERE account_id=? AND seen_at<=?').bind(viewer,now-PRESENCE_TTL_MS),
        db.prepare('INSERT INTO community_presence(id,account_id,connection_id,seen_at) SELECT ?,account_id,?,? FROM community_profiles WHERE account_id=? AND show_activity=1 ON CONFLICT(account_id,connection_id) DO UPDATE SET seen_at=excluded.seen_at').bind(crypto.randomUUID(),payload.connectionId,now,viewer),
      ]);
    }
    return json({enabled:!!profile.show_activity,profile:true,checkedAt:now});
  }
  if(path==='/activity/preferences'&&request.method==='PUT') {
    requireViewer(viewer);const payload=await bodyJson(request,500);
    if(typeof payload.enabled!=='boolean')throw new HttpError(400,'Hãy chọn trạng thái hoạt động.');
    if(!await profileFor(db,viewer))throw new HttpError(409,'Tạo tên cộng đồng trước khi thay đổi trạng thái.');
    await db.batch([
      db.prepare('UPDATE community_profiles SET show_activity=? WHERE account_id=?').bind(payload.enabled?1:0,viewer),
      ...(!payload.enabled?[db.prepare('DELETE FROM community_presence WHERE account_id=?').bind(viewer)]:[]),
    ]);
    return json({enabled:payload.enabled});
  }
  if(path==='/activity/seen'&&request.method==='PUT') {
    requireViewer(viewer);const payload=await bodyJson(request,600),channel=payload.channel;
    if(channel!=='friends'&&(typeof channel!=='string'||!channel.startsWith('group:')||!validCommunityId(channel.slice(6))))throw new HttpError(400,'Bảng tin cần đánh dấu chưa hợp lệ.');
    if(channel!=='friends')await requireGroupMember(db,channel.slice(6),viewer);
    if(!Number.isSafeInteger(payload.at)||payload.at>now||payload.at<0)throw new HttpError(400,'Mốc đã xem chưa hợp lệ.');
    await db.prepare('INSERT INTO community_activity_reads(id,account_id,channel,seen_at) VALUES(?,?,?,?) ON CONFLICT(account_id,channel) DO UPDATE SET seen_at=MAX(community_activity_reads.seen_at,excluded.seen_at)').bind(crypto.randomUUID(),viewer,channel,payload.at).run();
    return json({ok:true});
  }
  if(path==='/groups'&&request.method==='GET') {
    requireViewer(viewer);
    return json({profile:await profileFor(db,viewer),groups:await groupsFor(db,viewer,now)});
  }
  if(path==='/groups'&&request.method==='POST') {
    requireViewer(viewer);const payload=await bodyJson(request,1600);
    if(typeof payload.name!=='string'||payload.name.trim().length<2||payload.name.trim().length>60||typeof payload.description!=='string'||payload.description.trim().length>180)throw new HttpError(400,'Tên nhóm cần 2–60 ký tự, mô tả tối đa 180 ký tự.');
    assertClean(payload.name,payload.description);
    if(!await profileFor(db,viewer))throw new HttpError(409,'Tạo tên cộng đồng trước khi tạo nhóm.');
    const count=await db.prepare('SELECT COUNT(*) total FROM community_groups WHERE owner_id=?').bind(viewer).first<{total:number}>();
    const joined=await db.prepare('SELECT COUNT(*) total FROM community_group_members WHERE account_id=?').bind(viewer).first<{total:number}>();
    if((count?.total||0)>=10||(joined?.total||0)>=50)throw new HttpError(429,'Bạn đã đạt giới hạn nhóm.');
    const id=crypto.randomUUID(),code=crypto.randomUUID().replaceAll('-','').slice(0,12).toUpperCase();
    await db.batch([
      db.prepare('INSERT INTO community_groups(id,owner_id,name,description,join_code,created_at) VALUES(?,?,?,?,?,?)').bind(id,viewer,payload.name.trim(),payload.description.trim(),code,now),
      db.prepare('INSERT INTO community_group_members(id,group_id,account_id,joined_at) VALUES(?,?,?,?)').bind(crypto.randomUUID(),id,viewer,now),
    ]);
    return json({id},201);
  }
  if(path==='/groups/join'&&request.method==='POST') {
    requireViewer(viewer);const payload=await bodyJson(request,600);
    if(typeof payload.code!=='string'||! /^[A-F0-9]{12}$/.test(payload.code.trim().toUpperCase()))throw new HttpError(400,'Mã nhóm gồm 12 ký tự.');
    if(!await profileFor(db,viewer))throw new HttpError(409,'Tạo tên cộng đồng trước khi tham gia nhóm.');
    const group=await db.prepare('SELECT id FROM community_groups WHERE join_code=?').bind(payload.code.trim().toUpperCase()).first<{id:string}>();
    if(!group)throw new HttpError(404,'Chưa tìm thấy nhóm. Hãy kiểm tra lại mã.');
    const existing=await db.prepare('SELECT id FROM community_group_members WHERE group_id=? AND account_id=?').bind(group.id,viewer).first();
    if(!existing) {
      const count=await db.prepare('SELECT COUNT(*) total FROM community_group_members WHERE account_id=?').bind(viewer).first<{total:number}>();
      const members=await db.prepare('SELECT COUNT(*) total FROM community_group_members WHERE group_id=?').bind(group.id).first<{total:number}>();
      if((count?.total||0)>=50||(members?.total||0)>=150)throw new HttpError(429,'Danh sách thành viên hoặc nhóm đã đầy.');
      await db.prepare('INSERT INTO community_group_members(id,group_id,account_id,joined_at) VALUES(?,?,?,?) ON CONFLICT(group_id,account_id) DO NOTHING').bind(crypto.randomUUID(),group.id,viewer,now).run();
    }
    return json({id:group.id});
  }
  return null;
}
