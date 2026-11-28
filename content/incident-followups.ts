import {INCIDENT_LIFE_GUIDES} from './incident-life-cases';
/** User-selected next tasks; a prompt is never a provider confirmation. */
export const INCIDENT_FOLLOWUPS:Record<string,{tasks:[string,string,string];contact:string;outcome:string}>=Object.fromEntries(Object.entries(INCIDENT_LIFE_GUIDES).map(([id,guide])=>[id,{tasks:guide.cases.map(c=>c.followup) as [string,string,string],contact:'Tên người, bộ phận hoặc nơi cần hỏi · số hoặc kênh liên hệ',outcome:'Mã yêu cầu · họ đã trả lời gì · còn chờ gì · ngày hỏi lại…'}]));
