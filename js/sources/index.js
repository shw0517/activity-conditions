// 날씨 자료처 고르기. 설정은 ACTIVE 한 줄이다: 'openmeteo'(지금) 또는 'gonogo'(자체 자료).
// 시험: 브라우저 콘솔에서 localStorage.setItem('ac:wxsrc','gonogo') 후 새로고침하면 그 기기에서만 새 자료로 본다.
// app.js·ui/sharecard.js·static/live.js 가 이 파일을 쓴다(12-09).
import * as openmeteo from './openmeteo.js?v=20261209154516';
import * as gonogo from './gonogo.js?v=20261209154516';

export const ACTIVE = 'gonogo';   // 12-09 전환: 자체 예보(ECMWF·GFS·ICON + 한국은 기상청). 서버가 없거나 범위 밖이면 gonogo.js 가 Open-Meteo 로 대신

let pick = ACTIVE;
try { const o = localStorage.getItem('ac:wxsrc'); if (o === 'gonogo' || o === 'openmeteo') pick = o; } catch { /* 저장소를 못 쓰면 기본값 */ }
const src = pick === 'gonogo' ? gonogo : openmeteo;

export const SOURCE = pick;
export const fetchConditions = src.fetchConditions;
export const SOURCE_CREDIT = src.SOURCE_CREDIT;
export const AIR_CREDIT = src.AIR_CREDIT;
