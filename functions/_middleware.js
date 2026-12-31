/**
 * 全站中间件：旧域名 301 到新域名
 *
 * 背景（2026-12-31）：旧子域 ypage.ccwu.cc 挂在免费公共域 ccwu.cc 下，
 * 父域被 Google 安全浏览标记，子站被连坐。站点迁移到 Cloudflare Pages
 * 默认域 global-yellow-pages.pages.dev。
 *
 * 为什么不用 _redirects：Pages 的 _redirects 不支持域名级重定向
 * （官方文档 Advanced redirects 表格里 Domain-level redirects 标 ❌），
 * 写了也会被忽略（实测旧域仍返回 200）。所以改在 Functions 中间件里判断 host。
 *
 * 只对旧域生效，新域请求直接放行（context.next()）。
 */
export async function onRequest(context) {
  const url = new URL(context.request.url);
  if (url.hostname === 'ypage.ccwu.cc') {
    return Response.redirect(
      'https://global-yellow-pages.pages.dev' + url.pathname + url.search,
      301
    );
  }
  return context.next();
}
