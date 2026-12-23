'use client';
/* K2 (đợt 3 của trang Trợ lý): phần Cò Vàng tách khỏi app/page.tsx.
 * useCoachState giữ trạng thái và tham chiếu của Trợ lý; useCoachActions giữ cách gửi, sửa, lưu lịch sử,
 * menu “…”, đọc to và các bảng con. app/page.tsx chỉ nối hai phần này với phần còn lại của ứng dụng. */
import React,{useCallback,useEffect,useMemo,useRef,useState} from "react";
import {type SmartStartState} from "../components/smart-start";
import {type CoachTodaySummary,type CoachVoiceSettings} from "../components/coach-more-sheets";
import {COACH_NEWS_ID,COACH_NEWS_KEY,COACH_NOTICE_KEY,COACH_VOICE_KEY,COACH_VOICE_LANGS,coachDataUse,coachNoticeSettings,coachListenText,coachPreviousConversation,coachSpeechText,coachTodaySummary,coachVoiceSettings} from "../lib/coach-more.mjs";
import {coachBarStart} from "../lib/coach-bar.mjs";
import {speakCoach,stopCoachSpeech} from "../lib/coach-speech";
import {type CoachWorkspaceView,type CoachAnswerLength,type CoachQuickToolId} from "../components/coach-workspace";
import {coachQuickRequest} from "../lib/coach-quick-tools.mjs";
import {coachAttachableRecords,coachAttachmentQuestion,coachAttachmentReply,coachAttachToolTitle,coachThreadAttachments} from "../lib/coach-attachments.mjs";
import {coachAllowSource,coachQuestionAt,coachQuestionEditable} from "../lib/coach-turn-tools.mjs";
import {type AssistantAttachment,type AssistantAction,type AssistantMessage,type AssistantPreferences} from "../lib/assistant-types";
import {coachAnswerLength} from "../lib/coach-answer-view.mjs";
import {ASSISTANT_SCOPES} from "../lib/assistant-catalog.mjs";
import {buildAssistantContext} from "../lib/assistant-context.mjs";
import {respondAssistant} from "../lib/assistant-engine.mjs";
import {assistantFollowUpKind,assistantMessageBranch,assistantRecordSelection,assistantThreadContext} from "../lib/assistant-conversation.mjs";
import {coachDefaultMode} from "../lib/coach-mode-guide.mjs";
import {clearCoachHistory,coachConversationText,coachHistoryText,coachThreadTitle,oldCoachConversations,pinCoachConversation,removeOldCoachConversations,renameCoachConversation,appendCoachTurn,replaceCoachTurn,toggleCoachLike,COACH_HISTORY_LIMIT,COACH_WELCOME,removeCoachConversation,coachHistoryAtStart,coachReturnedAfterAway} from "../lib/coach-history.mjs";
import {coachHistoryItems as buildCoachHistoryItems} from "../lib/coach-history-view.mjs";
import {createCoachSession,readCoachSession,rememberCoachSession,clearCoachSession,latestCoachAnswerId} from "../lib/coach-session.mjs";
import {type useAssistantConnections} from "../components/use-assistant-connections";
import {type useFocusSession} from "../components/use-focus-session";
import type {IncidentTicket} from "../lib/incident-types";
import {type useLife} from "../components/life-workspace";
import {useLifeSpace} from "../components/use-life-space";
import type {PersonalTask} from "../lib/task-board";
import {type useSavedItems} from "../components/personal-menu";
import {type useMusic} from "../components/music-provider";

export type CoachMessage = AssistantMessage;
export type CoachConversation = {id:string;updatedAt:number;messages:CoachMessage[];name?:string;pinnedAt?:number};
export type CoachHistoryRecord = {conversations:CoachConversation[];activeId:string|null;drafts:Record<string,string>;preferences?:AssistantPreferences;answerLength?:CoachAnswerLength;sourcesOff?:string[];defaultMode?:string};
export type CoachSessionEntry = {view?:CoachWorkspaceView;scrollTop?:number;draft?:{id:number;state:SmartStartState}};
export const COACH_INITIAL_MESSAGES:CoachMessage[] = [{id:1,role:"assistant",text:COACH_WELCOME}];

/** Trạng thái và tham chiếu của Trợ lý (trước đây khai báo thẳng trong app/page.tsx). */
export function useCoachState(navigationOwner:string,navigationOwnerRef:React.MutableRefObject<string>){
  const [coachHistory, setCoachHistory] = useState<CoachHistoryRecord>({conversations:[],activeId:null,drafts:{}});
  const [coachHistoryOpen, setCoachHistoryOpen] = useState(false);
  const [coachMode,setCoachMode]=useState("help");
  const [activeQuickId, setActiveQuickId] = useState<number | null>(null);
  const [coachScrollRequest,setCoachScrollRequest]=useState(0);
  const [coachWorkspaceReset,setCoachWorkspaceReset]=useState(0);
  const [coachToolbarHost,setCoachToolbarHost]=useState<HTMLDivElement|null>(null);
  // N5: hàng công cụ thu lại khi cuộn xuống đọc, hiện lại khi cuộn lên (lib/coach-bar.mjs).
  const [coachBarHidden,setCoachBarHidden]=useState(false);
  const coachBarRef=useRef(coachBarStart());
  // N4: câu trả lời đang được đọc bằng nút “Nghe”.
  const [coachSpeakingId,setCoachSpeakingId]=useState<number|null>(null);
  const [coachContextHost,setCoachContextHost]=useState<HTMLDivElement|null>(null);
  const [coachSuggestHost,setCoachSuggestHost]=useState<HTMLDivElement|null>(null);
  // Mẫu 212: mã câu trả lời vừa gửi, để Trò chuyện hiện thẻ “đang xem dữ liệu” khoảng một giây trước câu trả lời.
  const [coachReveal,setCoachReveal]=useState<number|null>(null);
  // Mẫu 243: chỗ đặt nút nổi trên ô nhắn. Mẫu 244: câu hỏi đang sửa. Mẫu 254: nguồn vừa bật và câu chờ hỏi lại.
  const [coachFloatHost,setCoachFloatHost]=useState<HTMLDivElement|null>(null);
  const [coachEditing,setCoachEditing]=useState<{id:number;previous:string}|null>(null);
  // Mẫu 263: đoạn trích từ một câu trả lời, gửi kèm câu hỏi tiếp theo.
  const [coachQuote,setCoachQuote]=useState<{text:string;answerId:number}|null>(null);
  const [coachAllowNote,setCoachAllowNote]=useState<{sourceId:string;after:number;previous:{preferences?:AssistantPreferences;sourcesOff?:string[]}}|null>(null);
  const [coachPendingAsk,setCoachPendingAsk]=useState<{text:string;sourceId:string;after:number}|null>(null);
  const [coachStartHost,setCoachStartHost]=useState<HTMLDivElement|null>(null);
  const [isListening, setIsListening] = useState(false);
  // Trò chuyện riêng tư: kept only in memory, never written to history or the account,
  // and answered without reading the user's data. Cleared when the user leaves Cò Vàng.
  const [coachPrivate,setCoachPrivate]=useState(false);
  // Menu “…” của Trợ lý và các bảng con (mẫu 352, 354, 356, 359, 360, 362, 364, 384).
  const [coachMoreOpen,setCoachMoreOpen]=useState(false);
  const [coachSheet,setCoachSheet]=useState<null|"tips"|"notices"|"voice"|"news"|"today"|"data"|"cleanup"|"rename"|"delete">(null);
  const [coachTourOn,setCoachTourOn]=useState(false);
  const [coachNoticePrefs,setCoachNoticePrefs]=useState<Record<string,boolean>>(()=>coachNoticeSettings(null));
  const [coachVoice,setCoachVoice]=useState<CoachVoiceSettings>(()=>coachVoiceSettings(null) as CoachVoiceSettings);
  const [coachNewsSeen,setCoachNewsSeen]=useState<string>(COACH_NEWS_ID);
  const [coachDataRequest,setCoachDataRequest]=useState(0);
  const coachSendLatestRef=useRef<((value:string)=>void)|null>(null);
  const coachSelectLatestRef=useRef<((id:string)=>void)|null>(null);
  const [coachAttached,setCoachAttached]=useState<AssistantAttachment[]>([]);
  const [coachQuick,setCoachQuick]=useState<CoachQuickToolId|null>(null);
  const [coachPrivateMessages,setCoachPrivateMessages]=useState<CoachMessage[]|null>(null);
  const [coachPrivateDraft,setCoachPrivateDraft]=useState("");
  const coachMessages=coachPrivate?coachPrivateMessages??COACH_INITIAL_MESSAGES:coachHistory.conversations.find(thread=>thread.id===coachHistory.activeId)?.messages??COACH_INITIAL_MESSAGES;
  const coachInput=coachPrivate?coachPrivateDraft:coachHistory.drafts[coachHistory.activeId??"new"]??"";
  const coachHistoryItems=useMemo(()=>buildCoachHistoryItems(coachHistory.conversations),[coachHistory.conversations]);
  const setCoachInput=(update:React.SetStateAction<string>)=>coachPrivate?setCoachPrivateDraft(current=>(typeof update==="function"?update(current):update).slice(0,500)):setCoachHistory(current=>{const key=current.activeId??"new",value=typeof update==="function"?update(current.drafts[key]??""):update;return {...current,drafts:{...current.drafts,[key]:value.slice(0,500)}};});
  const coachInputRef = useRef<HTMLTextAreaElement>(null);
  const coachScrollRef = useRef<HTMLDivElement>(null);
  const coachScrollTargetRef = useRef<number | null>(null);
  const coachShouldScrollRef = useRef(false);
  const coachNextMessageIdRef = useRef(1);
  const coachHistoryStoredRef = useRef(false);
  const coachSessionRef=useRef<{owner:string;entries:Record<string,CoachSessionEntry>}>(createCoachSession(navigationOwner));
  if(coachSessionRef.current.owner!==navigationOwner)coachSessionRef.current=createCoachSession(navigationOwner);
  const rememberCoachView=(owner:string,id:string|null,patch:Partial<CoachSessionEntry>)=>{
    if(navigationOwnerRef.current!==owner)return;
    coachSessionRef.current=rememberCoachSession(coachSessionRef.current,owner,id,patch);
  };
  const requestCoachMessageScroll=(id:number|null)=>{
    coachScrollTargetRef.current=id;coachShouldScrollRef.current=true;
    setCoachScrollRequest(current=>current+1);
  };
  const speechRecognitionRef = useRef<{start:()=>void;stop:()=>void;cancel:()=>void} | null>(null);
  // useCallback giữ hàm ổn định qua các lần vẽ, để trang chính có thể ghi nó vào danh sách phụ thuộc mà không chạy lại hiệu ứng.
  const cancelCoachDictation=useCallback((updateListening=true)=>{const session=speechRecognitionRef.current;speechRecognitionRef.current=null;session?.cancel();if(updateListening)setIsListening(false);},[]);
  return {coachHistory,setCoachHistory,coachHistoryOpen,setCoachHistoryOpen,coachMode,setCoachMode,activeQuickId,setActiveQuickId,coachScrollRequest,setCoachScrollRequest,coachWorkspaceReset,setCoachWorkspaceReset,coachToolbarHost,setCoachToolbarHost,coachBarHidden,setCoachBarHidden,coachBarRef,coachSpeakingId,setCoachSpeakingId,coachContextHost,setCoachContextHost,coachSuggestHost,setCoachSuggestHost,coachReveal,setCoachReveal,coachFloatHost,setCoachFloatHost,coachEditing,setCoachEditing,coachQuote,setCoachQuote,coachAllowNote,setCoachAllowNote,coachPendingAsk,setCoachPendingAsk,coachStartHost,setCoachStartHost,isListening,setIsListening,coachPrivate,setCoachPrivate,coachMoreOpen,setCoachMoreOpen,coachSheet,setCoachSheet,coachTourOn,setCoachTourOn,coachNoticePrefs,setCoachNoticePrefs,coachVoice,setCoachVoice,coachNewsSeen,setCoachNewsSeen,coachDataRequest,setCoachDataRequest,coachSendLatestRef,coachSelectLatestRef,coachAttached,setCoachAttached,coachQuick,setCoachQuick,coachPrivateMessages,setCoachPrivateMessages,coachPrivateDraft,setCoachPrivateDraft,coachMessages,coachInput,coachHistoryItems,setCoachInput,coachInputRef,coachScrollRef,coachScrollTargetRef,coachShouldScrollRef,coachNextMessageIdRef,coachHistoryStoredRef,coachSessionRef,rememberCoachView,requestCoachMessageScroll,speechRecognitionRef,cancelCoachDictation};
}
export type CoachState=ReturnType<typeof useCoachState>;

/** Những phần của ứng dụng mà Trợ lý cần dùng: dữ liệu, giờ, tài khoản, nhạc, Focus và thông báo nhỏ. */
export type CoachAppDeps={actionProfile:{focusArea:string;timeBudget:string;supportStyle:string;historyEnabled:boolean};activeApp:string|null;assistantConnections:ReturnType<typeof useAssistantConnections>;assistantMinute:number;assistantOwner:string;clockReady:boolean;commitCoachHistory:(next:CoachHistoryRecord)=>boolean;focusController:ReturnType<typeof useFocusSession>;focusRunning:ReturnType<typeof useFocusSession>["running"];focusSeconds:ReturnType<typeof useFocusSession>["seconds"];focusSound:ReturnType<typeof useFocusSession>["record"]["sound"];hydrated:boolean;incidentTickets:Record<string,IncidentTicket>;isLocked:boolean;laundryRunning:boolean;laundrySeconds:number;life:ReturnType<typeof useLife>;music:ReturnType<typeof useMusic>;navigationOwnerRef:React.MutableRefObject<string>;now:Date;quickCaptures:PersonalTask[];roommateAgreements:string[];savedIds:ReturnType<typeof useSavedItems>["savedIds"];setAssistantMusicLaunch:React.Dispatch<React.SetStateAction<number>>;setToast:(text:string)=>void};

/** Cách gửi, sửa, lưu lịch sử, menu “…”, đọc to và các bảng con của Trợ lý. */
export function useCoachActions(state:CoachState,app:CoachAppDeps){
  const {coachHistory,setCoachHistory,setCoachHistoryOpen,coachMode,setCoachMode,activeQuickId,setActiveQuickId,coachScrollRequest,setCoachWorkspaceReset,coachSpeakingId,setCoachSpeakingId,setCoachReveal,coachEditing,setCoachEditing,coachQuote,setCoachQuote,coachAllowNote,setCoachAllowNote,coachPendingAsk,setCoachPendingAsk,coachPrivate,setCoachPrivate,setCoachMoreOpen,setCoachSheet,setCoachTourOn,setCoachNoticePrefs,coachVoice,setCoachVoice,setCoachNewsSeen,setCoachDataRequest,coachSendLatestRef,coachSelectLatestRef,coachAttached,setCoachAttached,coachQuick,setCoachQuick,setCoachPrivateMessages,setCoachPrivateDraft,coachMessages,coachInput,setCoachInput,coachInputRef,coachScrollRef,coachScrollTargetRef,coachShouldScrollRef,coachNextMessageIdRef,coachSessionRef,rememberCoachView,requestCoachMessageScroll,cancelCoachDictation}=state;
  const {actionProfile,activeApp,assistantConnections,assistantMinute,assistantOwner,clockReady,commitCoachHistory,focusController,focusRunning,focusSeconds,focusSound,hydrated,incidentTickets,isLocked,laundryRunning,laundrySeconds,life,music,navigationOwnerRef,now,quickCaptures,roommateAgreements,savedIds,setAssistantMusicLaunch,setToast}=app;
  const ledger=useLifeSpace('money').items,kitchen=useLifeSpace('kitchen').items;
  const buildCoachContext=(at:number,messages:CoachMessage[]=coachMessages,query="",selected?:AssistantAction,privateMode=coachPrivate)=>privateMode?buildAssistantContext({
    at,values:{},tasks:[],ready:hydrated&&clockReady,conflicts:{},historyEnabled:false,
    preferences:Object.fromEntries(ASSISTANT_SCOPES.map(scope=>[scope.id,false])),communityFresh:false,communityLoading:false,runtime:{},roommateAgreements:[],incidentTickets:{},savedIds:[],
    query:assistantFollowUpKind(query)?assistantThreadContext(messages)?.topic:query,
  }):buildAssistantContext({
    at,values:life.values,ledger,kitchen,tasks:quickCaptures,checklists:assistantConnections.checklists,profile:actionProfile,
    ready:hydrated&&clockReady&&life.ready&&assistantConnections.ready,conflicts:life.conflicts,historyEnabled:actionProfile.historyEnabled,
    preferences:coachHistory.preferences,sourcesOff:coachHistory.sourcesOff,community:assistantConnections.community.data,communityFresh:assistantConnections.community.fresh,communityLoading:assistantConnections.community.loading,
    runtime:{focusRunning,focusSeconds,focusObjective:focusController.ready?focusController.record.session?.objective:undefined,focusState:focusController.ready?focusController.record.session?.state:undefined,focusSound:focusController.ready?focusSound:undefined,laundryRunning,laundrySeconds,musicPlaying:music.playing,musicTracks:music.tracks.length},
    roommateAgreements,incidentTickets,savedIds,focusTaskId:selected?.recordKind==="task"?selected.recordId:assistantThreadContext(messages)?.focus?.recordId,
    query:assistantFollowUpKind(query)?assistantThreadContext(messages)?.topic:query,
    focusRecord:selected||(assistantFollowUpKind(query)?assistantThreadContext(messages)?.record:undefined),
  });
  const coachContext=useMemo(()=>buildCoachContext(now.getTime()),[assistantMinute,life.values,ledger,kitchen,life.ready,life.conflicts,quickCaptures,assistantConnections.checklists,assistantConnections.ready,assistantConnections.community.data,assistantConnections.community.fresh,assistantConnections.community.loading,actionProfile,coachHistory.preferences,coachHistory.sourcesOff,coachMessages,hydrated,clockReady,focusRunning,focusSound,focusController.record.session?.objective,focusController.record.session?.state,Math.ceil(focusSeconds/60),laundryRunning,Math.ceil(laundrySeconds/60),music.playing,music.tracks.length,roommateAgreements,incidentTickets,savedIds,coachPrivate]);
  useEffect(()=>{setAssistantMusicLaunch(0);setActiveQuickId(null);coachShouldScrollRef.current=false;},[assistantOwner,coachShouldScrollRef,setActiveQuickId,setAssistantMusicLaunch]);
  const setCoachPreferences=(preferences:AssistantPreferences)=>{commitCoachHistory({...coachHistory,preferences});};
  const setCoachSourcesOff=(sourcesOff:string[])=>{commitCoachHistory({...coachHistory,sourcesOff});};
  // Mẫu 244: Sửa rồi hỏi lại đưa câu cũ vào ô nhắn; câu cũ và câu trả lời cũ vẫn giữ, câu đã sửa được hỏi ở cuối cuộc.
  const editCoachQuestion=(message:{id:number;text:string})=>{
    cancelCoachDictation();
    setCoachEditing(current=>({id:message.id,previous:current?current.previous:coachInput}));
    setCoachInput(message.text.slice(0,500));
    // iPhone chỉ mở bàn phím khi focus ngay trong cú chạm, nên focus luôn rồi mới đặt con trỏ cuối câu.
    coachInputRef.current?.focus({preventScroll:true});
    window.setTimeout(()=>{const input=coachInputRef.current;if(input)input.setSelectionRange(input.value.length,input.value.length);},0);
  };
  const quoteCoachAnswer=(quote:{text:string;answerId:number})=>{setCoachQuote(quote);coachInputRef.current?.focus({preventScroll:true});};
  const cancelCoachEdit=()=>{if(coachEditing)setCoachInput(coachEditing.previous);setCoachEditing(null);coachInputRef.current?.focus();};
  const coachEditingMessage=coachEditing?coachMessages.find(message=>message.id===coachEditing.id&&message.role==="user"):undefined;
  const coachEditingAt=coachEditingMessage?coachQuestionAt(coachMessages,coachEditingMessage.id):null;
  // Mẫu 254: chỉ bật đúng công cụ được hỏi, rồi hỏi lại câu đó; Hoàn tác trả lại cài đặt cũ.
  const allowCoachSource=(sourceId:string,question:string|null,after:number)=>{
    const next=coachAllowSource({preferences:coachContext.preferences,sourcesOff:coachHistory.sourcesOff||[]},sourceId) as {preferences:AssistantPreferences;sourcesOff:string[]}|null;
    if(!next)return;
    const previous={preferences:coachHistory.preferences,sourcesOff:coachHistory.sourcesOff};
    if(!commitCoachHistory({...coachHistory,preferences:next.preferences,sourcesOff:next.sourcesOff}))return;
    if(question){setCoachAllowNote({sourceId,after,previous});setCoachPendingAsk({text:question,sourceId,after});}
    else{setCoachAllowNote(null);setToast("Đã bật "+coachAttachToolTitle(sourceId)+". Hỏi lại để Cò Vàng xem dữ liệu mới nhé.");}
  };
  const undoCoachAllow=()=>{
    if(!coachAllowNote)return;
    const restored:CoachHistoryRecord={...coachHistory};delete restored.preferences;delete restored.sourcesOff;
    const {preferences,sourcesOff}=coachAllowNote.previous;
    if(!commitCoachHistory({...restored,...(preferences?{preferences}:{}),...(sourcesOff?{sourcesOff}:{})}))return;
    setToast("Đã tắt lại "+coachAttachToolTitle(coachAllowNote.sourceId)+".");setCoachAllowNote(null);
  };
  const coachLength=coachAnswerLength(coachHistory.answerLength) as CoachAnswerLength;
  // Mặc định khi mở chat: chọn sẵn khi mở Trợ lý (mỗi tài khoản) và khi bắt đầu chat mới.
  const coachDefault=coachDefaultMode(coachHistory.defaultMode);
  const coachModeOwner=useRef<string|null>(null);
  useEffect(()=>{if(!hydrated||coachModeOwner.current===assistantOwner)return;coachModeOwner.current=assistantOwner;setCoachMode(coachDefault);},[hydrated,assistantOwner,coachDefault,setCoachMode]);
  const setCoachDefault=(defaultMode:string)=>{commitCoachHistory({...coachHistory,defaultMode});};
  const setCoachLength=(answerLength:CoachAnswerLength)=>{commitCoachHistory({...coachHistory,answerLength});};
  const clearCoachPrivate=useCallback(()=>{setCoachPrivateMessages(null);setCoachPrivateDraft("");},[setCoachPrivateMessages,setCoachPrivateDraft]);
  const likeCoachAnswer=(messageId:number)=>{
    const liked=!coachMessages.find(message=>message.id===messageId)?.liked;
    if(coachPrivate){setCoachPrivateMessages(current=>current?current.map(message=>message.id!==messageId?message:liked?{...message,liked:true}:(({liked:_,...rest})=>rest)(message)):current);}
    else if(coachHistory.activeId){if(!commitCoachHistory(toggleCoachLike(coachHistory,coachHistory.activeId,messageId) as CoachHistoryRecord))return;}
    else return;
    setToast(liked?"Đã đánh dấu câu trả lời hữu ích.":"Đã bỏ đánh dấu.");
  };
  const setCoachPrivateMode=(on:boolean)=>{
    cancelCoachDictation();clearCoachPrivate();setCoachPrivate(on);setActiveQuickId(null);
    coachShouldScrollRef.current=false;setCoachWorkspaceReset(current=>current+1);
    setToast(on?"Đã bật trò chuyện riêng tư: không lưu lịch sử, không xem dữ liệu.":"Đã tắt trò chuyện riêng tư.");
  };
  useEffect(()=>{if(activeApp!=="coach"||isLocked)clearCoachPrivate();},[activeApp,isLocked,clearCoachPrivate]);
  useEffect(()=>{setCoachAttached([]);setCoachQuick(null);setCoachEditing(null);setCoachAllowNote(null);setCoachPendingAsk(null);setCoachQuote(null);},[assistantOwner,coachHistory.activeId,coachPrivate,isLocked,setCoachAllowNote,setCoachAttached,setCoachEditing,setCoachPendingAsk,setCoachQuick,setCoachQuote]);
  const coachAttachables=useMemo(()=>activeApp==="coach"&&!coachPrivate&&!isLocked?coachAttachableRecords({values:life.values,tasks:quickCaptures,sources:coachContext.sources,today:coachContext.day}):undefined,[activeApp,coachPrivate,isLocked,life.values,quickCaptures,coachContext.sources,coachContext.day]);
  useEffect(()=>{setCoachPrivate(false);clearCoachPrivate();},[assistantOwner,clearCoachPrivate,setCoachPrivate]);

  // Vào lại ứng dụng sau khi chạy nền từ 15 phút: Trợ lý về màn bắt đầu như khi mở mới.
  const coachHiddenAtRef=useRef<number|null>(null);
  useEffect(()=>{
    const onVisibility=()=>{
      if(document.hidden){coachHiddenAtRef.current=Date.now();return;}
      const hiddenAt=coachHiddenAtRef.current;coachHiddenAtRef.current=null;
      if(hiddenAt===null||!coachReturnedAfterAway(hiddenAt,Date.now()))return;
      setCoachHistory(current=>coachHistoryAtStart(current) as CoachHistoryRecord);
      setCoachPrivate(false);clearCoachPrivate();setActiveQuickId(null);
      coachShouldScrollRef.current=false;
      coachScrollRef.current?.scrollTo({top:0,behavior:"instant"});
    };
    document.addEventListener('visibilitychange',onVisibility);
    return()=>document.removeEventListener('visibilitychange',onVisibility);
  },[clearCoachPrivate,coachScrollRef,coachShouldScrollRef,setActiveQuickId,setCoachHistory,setCoachPrivate]);

  const startNewCoachConversation = () => {
    if(coachPrivate){cancelCoachDictation();clearCoachPrivate();setCoachMode(coachDefault);setActiveQuickId(null);setCoachHistoryOpen(false);coachShouldScrollRef.current=false;setCoachWorkspaceReset(current=>current+1);coachScrollRef.current?.scrollTo({top:0,behavior:"instant"});window.setTimeout(()=>coachInputRef.current?.focus(),0);return;}
    if(coachHistory.conversations.length>=COACH_HISTORY_LIMIT) {setCoachHistoryOpen(true);setToast("Lịch sử đã đầy. Xóa bớt một cuộc trò chuyện để bắt đầu cuộc mới.");return;}
    if(!commitCoachHistory({...coachHistory,activeId:null,drafts:{...coachHistory.drafts,new:""}}))return;
    cancelCoachDictation();setCoachMode(coachDefault);
    coachSessionRef.current=clearCoachSession(coachSessionRef.current,assistantOwner,null);
    setCoachWorkspaceReset(current=>current+1);
    coachShouldScrollRef.current=false;
    setActiveQuickId(null);setCoachHistoryOpen(false);
    coachScrollRef.current?.scrollTo({top:0,behavior:"instant"});
    window.setTimeout(()=>coachInputRef.current?.focus(),0);
  };

  const selectCoachConversation = (id:string) => {
    const conversation=coachHistory.conversations.find(thread=>thread.id===id);
    if(!conversation)return;
    if(!commitCoachHistory({...coachHistory,activeId:id}))return;
    if(coachPrivate){setCoachPrivate(false);clearCoachPrivate();}
    cancelCoachDictation();
    const retained=readCoachSession(coachSessionRef.current,assistantOwner,id) as CoachSessionEntry|undefined;
    setActiveQuickId(conversation.messages.some(message=>message.id===retained?.draft?.id&&message.quickRequest)?retained!.draft!.id:null);
    setCoachHistoryOpen(false);
    requestCoachMessageScroll(latestCoachAnswerId(conversation.messages));
  };

  const deleteCoachConversation = (id:string) => {
    const next=removeCoachConversation(coachHistory,id) as CoachHistoryRecord;
    if(!commitCoachHistory(next))return false;
    coachSessionRef.current=clearCoachSession(coachSessionRef.current,assistantOwner,id);
    if(coachHistory.activeId===id){cancelCoachDictation();coachShouldScrollRef.current=false;setActiveQuickId(null);coachScrollRef.current?.scrollTo({top:0,behavior:"instant"});}
    return true;
  };

  // Lịch sử: ghim (mẫu 175), đổi tên (mẫu 179), tải bản sao, dọn cuộc cũ và xóa tất cả (mẫu 194).
  const pinCoachThread=(id:string,pinned:boolean)=>commitCoachHistory(pinCoachConversation(coachHistory,id,pinned,Date.now()) as CoachHistoryRecord);
  const renameCoachThread=(id:string,name:string)=>commitCoachHistory(renameCoachConversation(coachHistory,id,name) as CoachHistoryRecord);
  const coachThreadText=(id?:string)=>{if(!id)return coachHistoryText(coachHistory,Date.now());const thread=coachHistory.conversations.find(item=>item.id===id);return thread?coachConversationText(thread):'';};
  const clearOldCoachThreads=()=>{const {history,removed}=removeOldCoachConversations(coachHistory,Date.now()) as {history:CoachHistoryRecord;removed:number};if(!removed||!commitCoachHistory(history))return 0;const kept=new Set(history.conversations.map(item=>item.id));for(const item of coachHistory.conversations)if(!kept.has(item.id))coachSessionRef.current=clearCoachSession(coachSessionRef.current,assistantOwner,item.id);return removed;};
  const clearAllCoachThreads=()=>{const ids=coachHistory.conversations.map(item=>item.id);if(!commitCoachHistory(clearCoachHistory(coachHistory) as CoachHistoryRecord))return false;for(const id of ids)coachSessionRef.current=clearCoachSession(coachSessionRef.current,assistantOwner,id);cancelCoachDictation();coachShouldScrollRef.current=false;setActiveQuickId(null);coachScrollRef.current?.scrollTo({top:0,behavior:"instant"});return true;};

  useEffect(()=>{if(activeApp!=="coach"){setCoachHistoryOpen(false);setCoachMoreOpen(false);setCoachSheet(null);setCoachTourOn(false);stopCoachSpeech();}},[activeApp,setCoachHistoryOpen,setCoachMoreOpen,setCoachSheet,setCoachTourOn]);
  // Menu “…” của Trợ lý (mẫu 352, 354, 356, 359, 360, 362, 364, 384).
  const saveCoachLocal=(key:string,value:string)=>{try{localStorage.setItem(key,value);}catch{/* Không lưu được thì vẫn dùng trong lần mở này. */}};
  const changeCoachNotices=(next:Record<string,boolean>)=>{setCoachNoticePrefs(next);saveCoachLocal(COACH_NOTICE_KEY,JSON.stringify(next));};
  const changeCoachVoice=(next:CoachVoiceSettings)=>{setCoachVoice(next);saveCoachLocal(COACH_VOICE_KEY,JSON.stringify(next));if(!next.readAloud)stopCoachSpeech();};
  const coachPrevious=coachPreviousConversation(coachHistory) as {id:string;title:string;updatedAt:number}|null;
  // N3: cuộc đang mở (đã lưu) cho nhóm “Cuộc này” trong menu “…”. Cuộc riêng tư không lưu nên không có nhóm này.
  const coachOpenConversation=!coachPrivate&&coachHistory.activeId?coachHistory.conversations.find(item=>item.id===coachHistory.activeId&&item.messages.length>0)||null:null;
  const coachOpenThread=coachOpenConversation?{id:coachOpenConversation.id,title:coachThreadTitle(coachOpenConversation),pinned:!!coachOpenConversation.pinnedAt}:null;
  const copyCoachThread=async(thread:CoachConversation,quiet=false)=>{const text=coachConversationText(thread);if(!text)return false;try{await navigator.clipboard.writeText(text);if(!quiet)setToast("Đã sao chép cả cuộc");return true;}catch{if(!quiet)setToast("Chưa sao chép được. Bạn có thể dùng “Tải bản sao tất cả”.");return false;}};
  const coachOldCount=oldCoachConversations(coachHistory,coachContext.at).length;
  const coachTodayInfo=coachTodaySummary(coachContext) as CoachTodaySummary;
  const coachDataInfo=coachDataUse(coachContext);
  const coachVoiceLabel=(COACH_VOICE_LANGS.find(item=>item.id===coachVoice.lang)?.label||"Tiếng Việt")+(coachVoice.readAloud?" · đọc to":"")+(coachVoice.autoSend?" · tự gửi":"");
  const closeCoachMore=()=>{setCoachMoreOpen(false);document.querySelector<HTMLButtonElement>(".mini-app-screen.app-coach .app-header-more")?.focus({preventScroll:true});};
  const downloadCoachHistory=()=>{
    const text=coachHistoryText(coachHistory,coachContext.at);if(!coachHistory.conversations.length||!text)return;
    try{const url=URL.createObjectURL(new Blob([text],{type:"text/plain;charset=utf-8"}));const anchor=document.createElement("a");anchor.href=url;anchor.download="lich-su-tro-chuyen-"+coachContext.day+".txt";document.body.appendChild(anchor);anchor.click();anchor.remove();window.setTimeout(()=>URL.revokeObjectURL(url),30_000);setToast("Đã tải bản sao lịch sử");}
    catch{setToast("Chưa tải được bản sao. Bạn thử lại nhé.");}
  };
  // Hướng dẫn nhanh chạy trên màn bắt đầu: cuộc đang mở vẫn nằm trong Lịch sử, chữ đang soạn được giữ.
  const showCoachStart=()=>{
    if(coachPrivate){cancelCoachDictation();clearCoachPrivate();setCoachPrivate(false);}
    else if(coachHistory.activeId!==null){if(!commitCoachHistory({...coachHistory,activeId:null}))return;coachSessionRef.current=clearCoachSession(coachSessionRef.current,assistantOwner,null);}
    cancelCoachDictation();setActiveQuickId(null);coachShouldScrollRef.current=false;
    coachScrollRef.current?.scrollTo({top:0,behavior:"instant"});
  };
  const coachMoreActions={
    onRenameThread:()=>{setCoachMoreOpen(false);setCoachSheet("rename");},
    onPinThread:()=>{setCoachMoreOpen(false);if(coachOpenThread&&commitCoachHistory(pinCoachConversation(coachHistory,coachOpenThread.id,!coachOpenThread.pinned,coachContext.at) as CoachHistoryRecord))setToast(coachOpenThread.pinned?"Đã bỏ ghim cuộc này":"Đã ghim cuộc này lên đầu Lịch sử");},
    onCopyThread:()=>{setCoachMoreOpen(false);if(coachOpenConversation)void copyCoachThread(coachOpenConversation);},
    onDeleteThread:()=>{setCoachMoreOpen(false);setCoachSheet("delete");},
    onReopen:()=>{setCoachMoreOpen(false);if(coachPrevious)selectCoachConversation(coachPrevious.id);},
    onToday:()=>{setCoachMoreOpen(false);setCoachSheet("today");},
    onNews:()=>{setCoachMoreOpen(false);setCoachSheet("news");setCoachNewsSeen(COACH_NEWS_ID);saveCoachLocal(COACH_NEWS_KEY,COACH_NEWS_ID);},
    onTour:()=>{setCoachMoreOpen(false);showCoachStart();setCoachTourOn(true);},
    onTips:()=>{setCoachMoreOpen(false);setCoachSheet("tips");},
    onData:()=>{setCoachMoreOpen(false);setCoachSheet("data");},
    onNotices:()=>{setCoachMoreOpen(false);setCoachSheet("notices");},
    onVoice:()=>{setCoachMoreOpen(false);setCoachSheet("voice");},
    onDownload:()=>{setCoachMoreOpen(false);downloadCoachHistory();},
    onCleanup:()=>{setCoachMoreOpen(false);setCoachSheet("cleanup");},
  };
  const closeCoachSheet=()=>setCoachSheet(null);
  const askCoachFromSheet=(prompt:string)=>{setCoachSheet(null);sendCoach(prompt);};
  const openCoachDataPanel=()=>{setCoachSheet(null);setCoachDataRequest(current=>current+1);};

  // Mẫu 244: câu đang sửa được thay tại chỗ, cùng câu trả lời ngay sau nó; các lượt sau giữ nguyên.
  // Mẫu 360: đọc to câu trả lời mới khi bạn bật “Đọc to câu trả lời”.
  const speakCoachAnswer=(message:CoachMessage)=>{if(coachVoice.readAloud&&speakCoach(coachSpeechText(message),coachVoice.voice,()=>setCoachSpeakingId(current=>current===message.id?null:current)))setCoachSpeakingId(message.id);};
  // N4: “Nghe” đọc lại một câu trả lời; bấm lần nữa để dừng.
  const listenCoachAnswer=(message:CoachMessage)=>{
    if(coachSpeakingId===message.id){stopCoachSpeech();setCoachSpeakingId(null);return;}
    if(speakCoach(coachListenText(message),coachVoice.voice,()=>setCoachSpeakingId(current=>current===message.id?null:current)))setCoachSpeakingId(message.id);
    else setToast("Máy này chưa đọc được câu trả lời.");
  };
  const resendEditedCoachQuestion=(edited:CoachMessage,value:string)=>{
    const index=coachMessages.findIndex(message=>message.id===edited.id&&message.role==="user");
    const previousAnswer=index>=0?coachMessages[index+1]:undefined;
    if(index<0||previousAnswer?.role!=="assistant")return false;
    const messages=coachMessages.slice(0,index);
    const quick=edited.tool??null;
    const attached=!coachPrivate&&!quick?edited.attachments||[]:[];
    const text=(value.normalize("NFC").trim()||coachAttachmentQuestion(attached)).slice(0,500);
    if(!text)return true;
    if(!coachContext.ready){setToast("Dữ liệu đang mở. Bạn đợi một chút rồi gửi lại nhé.");return true;}
    const request=quick?coachQuickRequest(quick,text):edited.quote?text+" (về “"+edited.quote+"”)":text;
    const at=Date.now();
    const followAttached=!coachPrivate&&!quick&&!edited.quote&&!attached.length&&assistantFollowUpKind(text)?coachThreadAttachments(messages,(question:string)=>!!assistantFollowUpKind(question)):null;
    const attachInput={values:life.values,tasks:quickCaptures,today:coachContext.day,time:coachContext.time,at,sources:coachContext.sources};
    const reply=coachPrivate?respondAssistant(request,buildCoachContext(at,messages,request,undefined,true),{mode:coachMode,messages}):attached.length?coachAttachmentReply(text,attached,attachInput):followAttached?coachAttachmentReply(followAttached.text+' '+text,followAttached.attachments,attachInput):respondAssistant(request,buildCoachContext(at,messages,request),{mode:coachMode,messages});
    const user:CoachMessage={id:edited.id,role:"user",text,...(edited.replyTo?{replyTo:edited.replyTo}:{}),...(attached.length?{attachments:structuredClone(attached)}:{}),...(quick?{tool:quick}:{}),...(edited.quote?{quote:edited.quote}:{}),edited:true};
    const answer:CoachMessage={id:previousAnswer.id,role:"assistant",...reply};
    if(coachPrivate){
      setCoachPrivateMessages(current=>current?current.map(message=>message.id===user.id?user:message.id===answer.id?answer:message):current);
      setCoachPrivateDraft("");
    }else{
      const next=coachHistory.activeId?replaceCoachTurn(coachHistory,coachHistory.activeId,user,answer,at) as CoachHistoryRecord|null:null;
      if(!next)return false;
      if(!commitCoachHistory(next))return true;
    }
    cancelCoachDictation();setCoachEditing(null);
    if(reply.quickRequest)setActiveQuickId(answer.id);else if(activeQuickId===answer.id)setActiveQuickId(null);
    if(index+1===coachMessages.length-1&&!(document.documentElement.dataset.reduceMotion==="true"||window.matchMedia("(prefers-reduced-motion: reduce)").matches))setCoachReveal(answer.id);
    requestCoachMessageScroll(answer.id);
    speakCoachAnswer(answer);
    return true;
  };
  const sendCoach = (value: string,fromMessageId?:number,selectedChoice?:number) => {
    if(fromMessageId===undefined&&selectedChoice===undefined&&coachEditingMessage&&coachQuestionEditable(coachEditingMessage)&&resendEditedCoachQuestion(coachEditingMessage,value))return;
    // Mẫu 263: câu hỏi kèm đoạn trích là câu hỏi tiếp của đúng câu trả lời đó.
    const quote=fromMessageId===undefined&&selectedChoice===undefined&&coachQuote&&coachMessages.some(message=>message.id===coachQuote.answerId&&message.role==="assistant")?coachQuote:null;
    if(quote)fromMessageId=quote.answerId;
    const messages=assistantMessageBranch(coachMessages,fromMessageId);
    const selection=selectedChoice===undefined?null:assistantRecordSelection(messages,fromMessageId,selectedChoice);
    if(selectedChoice!==undefined&&!selection){setToast("Chưa chọn được mục này. Tìm lại tên mục rồi thử nhé.");return;}
    const quick=fromMessageId===undefined&&selectedChoice===undefined?coachQuick:null;
    const attached=!coachPrivate&&!quick&&fromMessageId===undefined&&selectedChoice===undefined?coachAttached:[];
    const text = ((selection?.query||value).normalize("NFC").trim()||coachAttachmentQuestion(attached)).slice(0,500);
    if (!text) return;
    const request=quick?coachQuickRequest(quick,text):quote?text+" (về “"+quote.text+"”)":text;
    if(!coachContext.ready){setToast("Dữ liệu đang mở. Bạn đợi một chút rồi gửi lại nhé.");return;}
    const followAttached=!coachPrivate&&!quick&&!quote&&!attached.length&&!selection&&assistantFollowUpKind(text)?coachThreadAttachments(messages,(question:string)=>!!assistantFollowUpKind(question)):null;
    if(coachPrivate){
      const at=Date.now();
      const reply=respondAssistant(request,buildCoachContext(at,messages,request,undefined,true),{mode:coachMode,messages});
      const id=Math.max(at,coachNextMessageIdRef.current+2,(coachMessages.at(-1)?.id??0)+1);
      coachNextMessageIdRef.current=id+1;
      const answer:CoachMessage={id:id+1,role:"assistant",...reply};
      const replyTo=fromMessageId!==undefined&&messages.at(-1)?.role==="assistant"?messages.at(-1)!.id:undefined;
      const user:CoachMessage={id,role:"user",text,...(replyTo?{replyTo}:{}),...(quick?{tool:quick}:{}),...(quote?{quote:quote.text}:{})};
      setCoachPrivateMessages(current=>[...(current??COACH_INITIAL_MESSAGES),user,answer].slice(-100));
      setCoachPrivateDraft("");cancelCoachDictation();if(quick)setCoachQuick(null);if(quote)setCoachQuote(null);
      if(reply.quickRequest)setActiveQuickId(answer.id);
      if(!(document.documentElement.dataset.reduceMotion==="true"||window.matchMedia("(prefers-reduced-motion: reduce)").matches))setCoachReveal(answer.id);
      setCoachEditing(null);
      requestCoachMessageScroll(answer.id);
      speakCoachAnswer(answer);
      return;
    }
    if(!coachHistory.activeId && coachHistory.conversations.length>=COACH_HISTORY_LIMIT) {setCoachHistoryOpen(true);setToast("Lịch sử đã đầy. Xóa bớt một cuộc trò chuyện để tiếp tục.");return;}
    const at = Date.now();
    const attachInput={values:life.values,tasks:quickCaptures,today:coachContext.day,time:coachContext.time,at,sources:coachContext.sources};
    const reply=attached.length?coachAttachmentReply(text,attached,attachInput):followAttached?coachAttachmentReply(followAttached.text+' '+text,followAttached.attachments,attachInput):respondAssistant(request,buildCoachContext(at,messages,request,selection?.record),{mode:coachMode,messages});
    const hasDraft=!!reply.quickRequest;
    const id = Math.max(at, coachNextMessageIdRef.current + 2, (coachMessages.at(-1)?.id ?? 0) + 1);
    coachNextMessageIdRef.current = id + 1;
    const answer: CoachMessage = {id:id+1,role:"assistant",...reply};
    const threadId=coachHistory.activeId??`coach-${id}`;
    const replyTo=fromMessageId!==undefined&&messages.at(-1)?.role==="assistant"?messages.at(-1)!.id:undefined;
    const next=appendCoachTurn(coachHistory,threadId,{id,role:"user",text,...(replyTo?{replyTo}:{}),...(selection?{selectedChoice}:{}),...(attached.length?{attachments:structuredClone(attached)}:{}),...(quick?{tool:quick}:{}),...(quote?{quote:quote.text}:{})},answer,at) as CoachHistoryRecord;
    if(!commitCoachHistory(next))return;
    if(attached.length)setCoachAttached([]);
    if(quick)setCoachQuick(null);
    if(quote)setCoachQuote(null);
    if(coachHistory.activeId===null){
      const retained=readCoachSession(coachSessionRef.current,assistantOwner,null) as CoachSessionEntry|undefined;
      if(retained?.view)rememberCoachView(assistantOwner,threadId,{view:retained.view});
      coachSessionRef.current=clearCoachSession(coachSessionRef.current,assistantOwner,null);
    }
    cancelCoachDictation();
    if(hasDraft)setActiveQuickId(answer.id);
    if(!(document.documentElement.dataset.reduceMotion==="true"||window.matchMedia("(prefers-reduced-motion: reduce)").matches))setCoachReveal(answer.id);
    setCoachEditing(null);
    requestCoachMessageScroll(answer.id);
    speakCoachAnswer(answer);
  };
  // Gửi từ việc đọc giọng nói xong và mở cuộc từ thông báo luôn dùng bản hàm mới nhất.
  useEffect(()=>{coachSendLatestRef.current=sendCoach;coachSelectLatestRef.current=selectCoachConversation;});
  // Mẫu 254: hỏi lại sau khi nguồn vừa bật đã có trong dữ liệu Cò Vàng xem.
  useEffect(()=>{
    if(!coachPendingAsk)return;
    if(coachContext.sources.find(source=>source.id===coachPendingAsk.sourceId)?.state==="disabled")return;
    const {text,after}=coachPendingAsk;setCoachPendingAsk(null);sendCoach(text,after);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[coachPendingAsk,coachContext]);

  useEffect(() => {
    if (activeApp !== "coach" || !coachShouldScrollRef.current) return;
    const owner=assistantOwner,target=coachScrollTargetRef.current;
    const frame = requestAnimationFrame(() => {
      if(navigationOwnerRef.current!==owner||!coachShouldScrollRef.current||coachScrollTargetRef.current!==target)return;
      coachShouldScrollRef.current=false;
      const pane = coachScrollRef.current;
      if(pane&&target===null){pane.scrollTo({top:0,behavior:"instant"});return;}
      const latest = pane?.querySelector<HTMLElement>(`[data-coach-message="${target}"]`);
      if (!pane || !latest) return;
      const offset = latest.getBoundingClientRect().top - pane.getBoundingClientRect().top;
      const reduceMotion=document.documentElement.dataset.reduceMotion==="true"||window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      pane.scrollTo({top:pane.scrollTop+offset-138,behavior:reduceMotion?"instant":"smooth"});
    });
    return () => cancelAnimationFrame(frame);
  }, [activeApp, activeQuickId, coachMessages,coachScrollRequest,assistantOwner,coachHistory.activeId,coachScrollRef,coachScrollTargetRef,coachShouldScrollRef,navigationOwnerRef]);
  return {buildCoachContext,coachContext,setCoachPreferences,setCoachSourcesOff,editCoachQuestion,quoteCoachAnswer,cancelCoachEdit,coachEditingMessage,coachEditingAt,allowCoachSource,undoCoachAllow,coachLength,coachDefault,coachModeOwner,setCoachDefault,setCoachLength,clearCoachPrivate,likeCoachAnswer,setCoachPrivateMode,coachAttachables,coachHiddenAtRef,startNewCoachConversation,selectCoachConversation,deleteCoachConversation,pinCoachThread,renameCoachThread,coachThreadText,clearOldCoachThreads,clearAllCoachThreads,saveCoachLocal,changeCoachNotices,changeCoachVoice,coachPrevious,coachOpenConversation,coachOpenThread,copyCoachThread,coachOldCount,coachTodayInfo,coachDataInfo,coachVoiceLabel,closeCoachMore,downloadCoachHistory,showCoachStart,coachMoreActions,closeCoachSheet,askCoachFromSheet,openCoachDataPanel,speakCoachAnswer,listenCoachAnswer,resendEditedCoachQuestion,sendCoach};
}
