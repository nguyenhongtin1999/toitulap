"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, CheckCircle2, ChevronRight, LockKeyhole, Palette, UserRound } from "lucide-react";
import { appStorage } from "../lib/app-storage";
import { useAccount } from "./account-provider";
import { isProfileAvatar } from "../lib/profile-avatar";
import { avatarFrameFor, normalizeAvatarFrame } from "../lib/avatar-frames.mjs";
import { AvatarFrame } from "./avatar-frame";
import { AvatarFramePicker } from "./avatar-frame-picker";
import {uploadProfilePhoto} from "../lib/profile-photo";
import {CollectionsWorkspace} from "./collections-workspace";
import {ProfileHome} from './profile-home';
import type {ProfileModelDestination} from '../lib/profile-models';
import type {ProfileTab} from '../lib/profile-community';
import type {ExploreLaunch} from './home-explore';
import type {CollectionSession,CollectionSource} from "../lib/collections";
import type {PersonalTask} from "../lib/task-board";

type Identity = { name: string; bio: string; location: string; avatar: string; avatarFrame: string; cover: "aura" | "ocean" | "night" };
const initialIdentity: Identity = { name: "Khách xem thử", bio: "", location: "", avatar: "", avatarFrame: "none", cover: "aura" };
type Capture = { id: string; text: string; createdAt: string; promoted: boolean; done: boolean };

export function PrivateProfile({ captures, completedTasks, focusArea, timeBudget, supportStyle, onCapture, onPreferences, onOpenTasks, onSaved, onBackChange, notify, collectionSession, onCollectionSession, allTasks, onTasks, onOpenCollectionSource, onOpenCommunity, initialTab='posts', onTabChange, onOpenModelTool }: {
  captures: Capture[]; completedTasks: { id: string; title: string }[]; focusArea: string; timeBudget: string; supportStyle: string;
  onCapture: () => void; onPreferences: () => void; onOpenTasks: () => void; onSaved:()=>void; notify: (text: string) => void;
  onBackChange?: (back: (() => void) | null, disabled?: boolean) => void;
  collectionSession?:CollectionSession;onCollectionSession?:(value:CollectionSession)=>void;allTasks:PersonalTask[];onTasks:(tasks:PersonalTask[])=>boolean;onOpenCollectionSource:(source:CollectionSource)=>void;
  onOpenModelTool:(destination:ProfileModelDestination)=>void;onOpenCommunity:(launch:Omit<ExploreLaunch,'nonce'>)=>void;initialTab?:ProfileTab;onTabChange?:(tab:ProfileTab)=>void;
}) {
  const account = useAccount();
  const admin = account.session.account?.role === "admin";
  const saveScope=useRef(account.session.account?.id||"guest");saveScope.current=account.session.account?.id||"guest";
  useEffect(()=>{saveScope.current=account.session.account?.id||"guest";return()=>{saveScope.current="";imageRead.current++;};},[account.session.account?.id]);
  const [collectionView,setCollectionView]=useState<CollectionSession>(collectionSession||{open:false,selectedId:null});
  const sessionCallback=useRef(onCollectionSession);sessionCallback.current=onCollectionSession;
  const updateCollectionView=useCallback((value:CollectionSession)=>{setCollectionView(value);sessionCallback.current?.(value);},[]);
  const closeCollection=useCallback(()=>updateCollectionView({open:!!collectionView.selectedId,selectedId:null}),[collectionView.selectedId,updateCollectionView]);
  const startingIdentity = { ...initialIdentity, name: account.session.account?.name || initialIdentity.name };
  const [identity, setIdentity] = useState(startingIdentity);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState(initialIdentity);
  const [editing, setEditing] = useState(false);
  const [choosingFrame, setChoosingFrame] = useState(false);
  const [frameSaving, setFrameSaving] = useState(false);
  const [tab, setTab] = useState<ProfileTab>(initialTab);
  const chooseTab=(value:ProfileTab)=>{setTab(value);onTabChange?.(value);};
  const [error, setError] = useState("");
  const [loadingImage, setLoadingImage] = useState(false);
  const upload = useRef<HTMLInputElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const profileReturnScroll = useRef<number|null>(null);
  const openCollections = useCallback((id?:string) => {
    profileReturnScroll.current=root.current?.closest<HTMLElement>('.mini-app-scroll')?.scrollTop||0;
    updateCollectionView({open:true,selectedId:id||null});
  },[updateCollectionView]);
  useEffect(()=>{
    if(collectionView.open||profileReturnScroll.current===null)return;
    const position=profileReturnScroll.current;
    const frame=requestAnimationFrame(()=>{
      root.current?.closest<HTMLElement>('.mini-app-scroll')?.scrollTo({top:position,behavior:'instant'});
      profileReturnScroll.current=null;
    });
    return()=>cancelAnimationFrame(frame);
  },[collectionView.open]);
  const imageRead = useRef(0);
  const frameEntry = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    try {
      const value = JSON.parse(appStorage.getItem("ttl-os-user-profile") || "null");
      if (value && typeof value.name === "string") setIdentity({
        name: value.name.trim().slice(0, 60) || initialIdentity.name,
        bio: typeof value.bio === "string" ? value.bio.slice(0, 240) : "",
        location: typeof value.location === "string" ? value.location.slice(0, 80) : "",
        avatar: isProfileAvatar(value.avatar) ? value.avatar : "",
        avatarFrame: normalizeAvatarFrame(value.avatarFrame, admin),
        cover: ["aura", "ocean", "night"].includes(value.cover) ? value.cover : "aura",
      });
    } catch { notify("Chưa đọc được hồ sơ đã lưu."); }
  // The profile is loaded on mount, and written only after an explicit Save.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const visibleIdentity={...identity,avatar:account.appearance.avatar,avatarFrame:account.appearance.frame};
  const startEditing = () => { setDraft(visibleIdentity); setError(""); setEditing(true); root.current?.closest(".mini-app-scroll")?.scrollTo({ top: 0 }); };
  const cancelEditing = useCallback(() => { imageRead.current++; setLoadingImage(false); setEditing(false); setError(""); }, []);
  const initials = identity.name.split(/\s+/).slice(-2).map(word => word[0]).join("");
  const openFrames = () => { setChoosingFrame(true); root.current?.closest(".mini-app-scroll")?.scrollTo({ top: 0 }); };
  const closeFrames = useCallback(() => { setChoosingFrame(false); requestAnimationFrame(() => frameEntry.current?.focus({ preventScroll: true })); }, []);
  useEffect(() => {
    onBackChange?.(choosingFrame ? closeFrames : editing ? cancelEditing : collectionView.open ? closeCollection : null, choosingFrame ? frameSaving : saving);
    return () => onBackChange?.(null);
  }, [choosingFrame, editing, frameSaving, saving, closeFrames, cancelEditing, onBackChange, collectionView.open, closeCollection]);
  const saveIdentity = async (value: Identity) => {
    const owner=account.session.account?.id||'';
    const scope=owner||"guest",assertScope=()=>{if(saveScope.current!==scope)throw new Error("Phiên tài khoản đã thay đổi.");};
    let avatar=identity.avatar;
    if(account.isMember){
      if(value.avatar!==account.appearance.avatar){
        let id:string|null=null;
        if(value.avatar){const file=await (await fetch(value.avatar)).blob();id=await uploadProfilePhoto(new File([file],'avatar',{type:file.type}),owner,true);}
        assertScope();await account.saveProfileAvatar(id);assertScope();avatar='';
      }
    }else avatar=value.avatar;
    assertScope();
    setDraft(current => ({ ...current, avatar }));
    const next = { ...value, avatar, avatarFrame: normalizeAvatarFrame(value.avatarFrame, admin), name: value.name.trim(), bio: value.bio.trim(), location: value.location.trim() };
    if(!appStorage.setItem("ttl-os-user-profile", JSON.stringify(next)))throw new Error("Chưa lưu được hồ sơ trên thiết bị. Giữ bản đang chỉnh và thử lại.");
    await account.flush();
    assertScope();setIdentity(next);
  };

  if(collectionView.open)return <CollectionsWorkspace selectedId={collectionView.selectedId} onSelect={id=>updateCollectionView({open:true,selectedId:id})} tasks={allTasks} onTasks={onTasks} onOpenSource={onOpenCollectionSource} notify={notify}/>;

  return <div className="mini-app-content private-profile pr-workspace" ref={root} onKeyDown={event => { if (editing && !saving && event.key === "Escape") { event.stopPropagation(); cancelEditing(); } }}>
    {choosingFrame ? <AvatarFramePicker avatar={(editing ? draft : visibleIdentity).avatar} name={(editing ? draft : visibleIdentity).name} value={(editing ? draft : visibleIdentity).avatarFrame} isMember={account.isMember} isAdmin={admin} inEditor={editing} onCancel={closeFrames} onSavingChange={setFrameSaving} onApply={async frame => {
      if (editing) { setDraft(current => ({ ...current, avatarFrame: frame })); closeFrames(); return; }
      await saveIdentity({ ...visibleIdentity, avatarFrame: frame });
      closeFrames(); notify(frame === "none" ? "Đã dùng Avatar nguyên bản" : "Đã cập nhật khung Avatar");
    }} /> : editing ? <form className="identity-editor" onSubmit={async event => {
      event.preventDefault();
      if (!draft.name.trim()) { setError("Hãy nhập tên hiển thị của bạn."); return; }
      setSaving(true); setError("");
      try {
        await saveIdentity(draft); setEditing(false);
        notify(account.isMember ? "Đã lưu hồ sơ vào tài khoản" : "Đã lưu hồ sơ xem thử trên trình duyệt");
      } catch (failure) { setError(failure instanceof Error ? failure.message : "Chưa lưu được hồ sơ. Hãy thử lại."); }
      finally { setSaving(false); }
    }}>
      <h2>Chỉnh sửa hồ sơ</h2><p>Thông tin dành cho không gian riêng của bạn.</p>
      <div className="identity-photo-editor"><span className="identity-avatar identity-framed-avatar" role="img" aria-label="Ảnh đại diện xem trước"><AvatarFrame avatar={draft.avatar} frame={draft.avatarFrame}><UserRound size={36} /></AvatarFrame></span><div><button type="button" disabled={saving} onClick={() => upload.current?.click()}><Camera size={16} /> Chọn ảnh đại diện</button><small>JPG, PNG hoặc WebP · tối đa 1 MB</small>{draft.avatar && <button type="button" disabled={saving} onClick={() => { imageRead.current++; setLoadingImage(false); setDraft(current => ({ ...current, avatar: "" })); }}>Dùng chữ viết tắt</button>}</div></div>
      <button type="button" className="identity-frame-entry" onClick={openFrames} ref={frameEntry} disabled={saving || loadingImage}><span className="identity-frame-entry-icon"><Palette size={20} /></span><span><strong>Trang trí Avatar</strong><small>{avatarFrameFor(draft.avatarFrame).name} · Chọn khung của bạn</small></span><ChevronRight size={18} /></button>
      <input className="identity-file-input" type="file" accept="image/jpeg,image/png,image/webp" aria-label="Chọn tệp ảnh đại diện" ref={upload} onChange={event => {
        const file = event.target.files?.[0]; event.target.value = ""; if (!file) return;
        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 1_000_000) { setError("Chọn ảnh JPG, PNG hoặc WebP không quá 1 MB."); return; }
        const request = ++imageRead.current; setLoadingImage(true); setError("");
        const reader = new FileReader(); reader.onload = () => { if (request !== imageRead.current) return; setDraft(current => ({ ...current, avatar: String(reader.result) })); setLoadingImage(false); }; reader.onerror = () => { if (request === imageRead.current) { setError("Không đọc được ảnh. Hãy chọn tệp khác."); setLoadingImage(false); } }; reader.readAsDataURL(file);
      }} />
      <label>Tên hiển thị<input required maxLength={60} autoFocus value={draft.name} onChange={event => setDraft(current => ({ ...current, name: event.target.value }))} /></label>
      <label>Giới thiệu<textarea rows={3} maxLength={240} placeholder="Một vài dòng về bạn…" value={draft.bio} onChange={event => setDraft(current => ({ ...current, bio: event.target.value }))} /><small>{draft.bio.length}/240</small></label>
      <label>Nơi sống <span>· Không bắt buộc</span><input maxLength={80} placeholder="Ví dụ: Cần Thơ" value={draft.location} onChange={event => setDraft(current => ({ ...current, location: event.target.value }))} /></label>
      <fieldset><legend>Màu ảnh bìa</legend><div className="identity-cover-choices">{([{ id: "aura", name: "Ánh sắc" }, { id: "ocean", name: "Đại dương" }, { id: "night", name: "Đêm" }] as const).map(item => <button type="button" key={item.id} className={`identity-cover-${item.id}`} aria-pressed={draft.cover === item.id} onClick={() => setDraft(current => ({ ...current, cover: item.id }))}>{item.name}{draft.cover === item.id && <CheckCircle2 size={16} />}</button>)}</div></fieldset>
      <p className="identity-local-note"><LockKeyhole size={15} /> {account.isMember ? "Hồ sơ và ảnh lưu riêng theo tài khoản, không đăng công khai." : "Hồ sơ xem thử chỉ lưu trong trình duyệt này."}</p>
      {error && <p className="identity-error" role="alert">{error}</p>}
      <div className="identity-editor-actions"><button type="button" disabled={saving} onClick={cancelEditing}>Hủy</button><button type="submit" disabled={loadingImage || saving}>{saving ? "Đang lưu…" : loadingImage ? "Đang đọc ảnh…" : "Lưu hồ sơ"}</button></div>
    </form> : <ProfileHome identity={visibleIdentity} captures={captures} completedTasks={completedTasks} focusArea={focusArea} timeBudget={timeBudget} supportStyle={supportStyle} tab={tab} onTab={chooseTab} onEdit={startEditing} onFrames={openFrames} frameEntry={frameEntry} onCollections={openCollections} onSaved={onSaved} onCapture={onCapture} onOpenTasks={onOpenTasks} onPreferences={onPreferences} onOpenCommunity={onOpenCommunity} onOpenModelTool={onOpenModelTool}/>}
  </div>;
}
