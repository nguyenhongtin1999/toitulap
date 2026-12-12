/**
 * Nối Sự Cố với Gỡ rối nhanh.
 * - INCIDENT_FIXES: bài Gỡ rối đọc thêm ở cuối mỗi sự cố. `cases` trống = hợp mọi tình huống.
 * - FIX_INCIDENT: bài Gỡ rối có chủ đề trùng một sự cố (việc lớn hơn thì mở Sự Cố).
 */
export type IncidentFixLink = {ref: string; cases?: string[]};

export const INCIDENT_FIXES: Record<string, IncidentFixLink[]> = {
  scam: [{ref: 'R11-04', cases: ['money-sent', 'credentials']}, {ref: 'R02-01', cases: ['suspicious']}, {ref: 'R14-05'}],
  key: [{ref: 'R07-04', cases: ['inside', 'missing']}, {ref: 'R15-04', cases: ['locksmith']}],
  money: [{ref: 'R06-01', cases: ['bridge']}, {ref: 'N003', cases: ['bridge', 'food']}, {ref: 'R02-02', cases: ['food']}, {ref: 'N014', cases: ['bills']}, {ref: 'R02-01', cases: ['bills']}, {ref: 'R01-01'}],
  overload: [{ref: 'R02-05'}, {ref: 'R20-03', cases: ['right-now', 'too-many']}, {ref: 'R21-03', cases: ['lasting']}],
  power: [{ref: 'R19-01', cases: ['gas']}, {ref: 'R21-02', cases: ['gas']}, {ref: 'R15-04', cases: ['gas']}, {ref: 'R11-02', cases: ['electric']}, {ref: 'R18-03', cases: ['electric']}, {ref: 'R17-02', cases: ['electric']}, {ref: 'R12-02', cases: ['water']}, {ref: 'R10-02', cases: ['water']}, {ref: 'R21-05', cases: ['water']}],
  late: [{ref: 'N038', cases: ['not-left']}, {ref: 'R18-01', cases: ['missed']}, {ref: 'R06-04'}, {ref: 'R01-06'}],
  phone: [{ref: 'R09-02', cases: ['unavailable']}, {ref: 'R16-01'}, {ref: 'R14-05'}],
  'lost-documents': [{ref: 'R14-05', cases: ['identity', 'licence']}, {ref: 'N027', cases: ['other']}, {ref: 'R18-01', cases: ['other']}, {ref: 'N030'}, {ref: 'N026'}],
  vehicle: [{ref: 'R17-03', cases: ['bike', 'car']}, {ref: 'R06-03', cases: ['bike', 'service']}, {ref: 'R15-04', cases: ['bike', 'service']}],
  rent: [{ref: 'N014', cases: ['before-due']}, {ref: 'R06-05', cases: ['overdue']}, {ref: 'N004', cases: ['overdue']}, {ref: 'N015', cases: ['bill-error']}, {ref: 'R03-02', cases: ['bill-error']}, {ref: 'R12-02', cases: ['bill-error']}],
  'fire-flood': [{ref: 'R20-05', cases: ['flood']}, {ref: 'R18-03', cases: ['flood', 'after']}, {ref: 'R09-03', cases: ['flood', 'after']}, {ref: 'R17-02', cases: ['fire']}],
  'sick-alone': [{ref: 'R11-03', cases: ['alone']}, {ref: 'R06-04', cases: ['alone']}, {ref: 'R09-04'}],
};

/** Bài Gỡ rối → sự cố cùng chủ đề (và tình huống gần nhất, nếu có). */
export const FIX_INCIDENT: Record<string, {incident: string; caseId?: string}> = {
  'R11-04': {incident: 'scam', caseId: 'money-sent'},
  'R07-04': {incident: 'key', caseId: 'missing'},
  'N003': {incident: 'money', caseId: 'food'},
  'R01-01': {incident: 'money', caseId: 'bridge'},
  'R02-05': {incident: 'overload', caseId: 'too-many'},
  'R19-01': {incident: 'power', caseId: 'gas'},
  'R11-02': {incident: 'power', caseId: 'electric'},
  'R17-02': {incident: 'power', caseId: 'electric'},
  'R12-02': {incident: 'power', caseId: 'water'},
  'R10-02': {incident: 'power', caseId: 'water'},
  'R21-05': {incident: 'power', caseId: 'water'},
  'N038': {incident: 'late', caseId: 'not-left'},
  'R09-02': {incident: 'phone', caseId: 'unavailable'},
  'N027': {incident: 'lost-documents', caseId: 'other'},
  'R17-03': {incident: 'vehicle', caseId: 'car'},
  'R06-03': {incident: 'vehicle', caseId: 'bike'},
  'N014': {incident: 'rent', caseId: 'before-due'},
  'R06-05': {incident: 'rent', caseId: 'overdue'},
  'N004': {incident: 'rent', caseId: 'overdue'},
  'N015': {incident: 'rent', caseId: 'bill-error'},
  'R03-02': {incident: 'rent', caseId: 'bill-error'},
  'R20-05': {incident: 'fire-flood', caseId: 'flood'},
  'R09-04': {incident: 'sick-alone', caseId: 'mild'},
};
