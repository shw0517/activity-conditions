// 장소 화면(es): /es/w/<장소 id> → 검색 엔진이 읽는 화면(12-26). 언어마다 파일을 따로 둠 — [lang] 폴더로 묶으면 모든 주소가 함수를 거쳐 하루 요청 한도를 씀
import { langPage } from '../../_wlang.js';
export const onRequestGet = c => langPage('es', c);
export const onRequestHead = onRequestGet;
