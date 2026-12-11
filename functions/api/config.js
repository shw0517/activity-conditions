import { json } from '../_lib.js';
// 화면이 쓰는 공개 설정(사람 확인 공개 키 · 구글 로그인 앱 번호 · 웹 푸시 공개 키). 비밀 값은 여기 두지 않는다
export const onRequestGet = ({ env }) => json({
  sitekey: env.TURNSTILE_SITEKEY || '',
  ready: !!env.DB,
  google: env.DB && env.GOOGLE_CLIENT_ID ? env.GOOGLE_CLIENT_ID : '',
  vapid: env.VAPID_PUBLIC || '',
  alertMax: +(env.ALERT_MAX || 20),
});
