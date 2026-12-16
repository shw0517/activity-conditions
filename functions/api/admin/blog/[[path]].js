// 블로그 관리자 API(12-16): Cloudflare Access(/api/admin*) 잠금 뒤 두 번째 잠금 isAdmin(). 처리는 ../../../_blog_admin.js
import { bad, isAdmin } from '../../../_lib.js';
import { blogApi } from '../../../_blog_admin.js';
export async function onRequest(c) {
  if (!(await isAdmin(c.request, c.env))) return bad('forbidden', 403);
  return blogApi('admin', c);
}
