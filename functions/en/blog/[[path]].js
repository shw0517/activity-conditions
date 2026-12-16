// 블로그(영어): /en/blog/ · /en/blog/<slug>/
import { blogPage } from '../../_blog_pages.js';
export const onRequestGet = c => blogPage('en', c);
