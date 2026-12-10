// 날씨 자료처. 12-09부터 GONOGO 자체 예보 하나만 쓴다(ECMWF·GFS·ICON + 한국은 기상청, 바다 Copernicus Marine, 대기질 CAMS).
// 예전 Open-Meteo 어댑터(openmeteo.js)는 무료판이 비상업 조건이라 사용자 화면에서 뺐다. 내부 비교·시험용 페이지(lab/, proto/)만 그 파일을 직접 쓴다.
// app.js·ui/sharecard.js·static/live.js·sim/common.js 가 이 파일을 쓴다.
import * as gonogo from './gonogo.js?v=20261210225058';

export const ACTIVE = 'gonogo';
export const SOURCE = 'gonogo';
export const fetchConditions = gonogo.fetchConditions;
export const SOURCE_CREDIT = gonogo.SOURCE_CREDIT;
export const AIR_CREDIT = gonogo.AIR_CREDIT;
