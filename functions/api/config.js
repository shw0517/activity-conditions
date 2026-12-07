import { json } from '../_lib.js';
// 화면이 쓰는 공개 설정(사람 확인 공개 키)
export const onRequestGet = ({ env }) => json({ sitekey: env.TURNSTILE_SITEKEY || '', ready: !!env.DB });
