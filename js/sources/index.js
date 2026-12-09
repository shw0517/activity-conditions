// 날씨 자료처 고르기. 설정은 ACTIVE 한 줄이다: 'openmeteo'(지금) 또는 'gonogo'(자체 자료).
// 시험: 브라우저 콘솔에서 localStorage.setItem('ac:wxsrc','gonogo') 후 새로고침하면 그 기기에서만 새 자료로 본다.
// 사이트에 끼우는 법(아직 안 함): app.js·ui/sharecard.js·static/live.js 의 import 를 './sources/openmeteo.js' → './sources/index.js' 로.
import * as openmeteo from './openmeteo.js?v=20261209132433';
import * as gonogo from './gonogo.js?v=20261209132433';

export const ACTIVE = 'openmeteo';

let pick = ACTIVE;
try { const o = localStorage.getItem('ac:wxsrc'); if (o === 'gonogo' || o === 'openmeteo') pick = o; } catch { /* 저장소를 못 쓰면 기본값 */ }
const src = pick === 'gonogo' ? gonogo : openmeteo;

export const SOURCE = pick;
export const fetchConditions = src.fetchConditions;
export const SOURCE_CREDIT = src.SOURCE_CREDIT;
export const AIR_CREDIT = src.AIR_CREDIT;
