// 블로그(한국어): /blog/ 첫 화면 · /blog/<slug>/ 글 · /blog/img/<key>.jpg 사진. 그림은 ../_blog_view.js
import { blogPage } from '../_blog_pages.js';
export const onRequestGet = c => blogPage('ko', c);
