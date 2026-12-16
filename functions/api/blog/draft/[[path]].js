// 블로그 초안 열쇠 API(12-16): Authorization: Bearer <BLOG_DRAFT_TOKEN>. 초안 만들기·고치기·사진만(발행·취소·삭제·되돌리기 불가).
// 서버 비밀값 BLOG_DRAFT_TOKEN(16자 이상)이 없으면 모두 거부. 로컬 도구: tools/blog_draft.py
import { bad } from '../../../_lib.js';
import { blogApi, tokenOk } from '../../../_blog_admin.js';
export async function onRequest(c) {
  if (!(await tokenOk(c.request, c.env))) return bad('forbidden', 403);
  return blogApi('token', c);
}
