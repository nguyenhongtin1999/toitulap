// Isolated current-account Calendar for controller tests. No application storage.
let context:any;
export function setReminderLife(value:any){context=value;}
export function useLife(){return context;}
export function LifeSaveStatus(){return null;}
