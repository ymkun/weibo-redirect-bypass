// content.js - 微博外链直通车
// 在微博页面拦截外链点击，直接打开外链

(function() {
  'use strict';

  // 默认白名单域名
  const DEFAULT_WHITELIST = ['github.com', 'x.com'];

  // 缓存白名单，避免每次都读存储
  let cachedWhitelist = null;

  // 获取白名单（带缓存）
  function getWhitelist(callback) {
    if (cachedWhitelist) {
      callback(cachedWhitelist);
      return;
    }

    chrome.storage.local.get(['whitelist'], (result) => {
      cachedWhitelist = result.whitelist || DEFAULT_WHITELIST;
      callback(cachedWhitelist);
    });
  }

  // 监听白名单变化，更新缓存
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.whitelist) {
      cachedWhitelist = changes.whitelist.newValue || DEFAULT_WHITELIST;
      console.log('[Weibo Redirect] 白名单已更新:', cachedWhitelist);
    }
  });

  // 检查域名是否在白名单中
  function isDomainWhitelisted(targetUrl, whitelist) {
    if (!whitelist || !targetUrl) return false;

    try {
      const target = new URL(targetUrl);

      return whitelist.some(domain => {
        if (target.hostname === domain) return true;
        if (target.hostname.endsWith('.' + domain)) return true;
        return false;
      });
    } catch (e) {
      return false;
    }
  }

  // 解码 URL（处理双重编码）
  function decodeTargetUrl(encodedUrl) {
    if (!encodedUrl) return null;

    try {
      let decoded = decodeURIComponent(encodedUrl);
      // 双重编码处理
      if (decoded.includes('%') && decoded !== decodeURIComponent(decoded)) {
        decoded = decodeURIComponent(decoded);
      }
      return decoded;
    } catch (e) {
      return encodedUrl;
    }
  }

  // 检测链接是否指向微博中间页
  function isWeiboRedirectLink(href) {
    if (!href) return null;

    try {
      // weibo.cn/sinaurl?u=... 模式
      if (href.includes('weibo.cn/sinaurl?u=')) {
        const url = new URL(href);
        const targetUrl = url.searchParams.get('u');
        if (targetUrl) {
          return { type: 'sinaurl', targetUrl: decodeTargetUrl(targetUrl) };
        }
      }

      // t.cn 短链接
      if (href.includes('t.cn/')) {
        return { type: 'shortlink', targetUrl: href };
      }
    } catch (e) {
      console.error('[Weibo Redirect] URL 解析错误:', e);
    }

    return null;
  }

  // 处理微博主站页面的链接点击
  function setupLinkInterceptor() {
    // 预加载白名单
    getWhitelist(() => {});

    document.addEventListener('click', (e) => {
      const link = e.target.closest('a');
      if (!link) return;

      const href = link.href;
      const redirectInfo = isWeiboRedirectLink(href);

      if (!redirectInfo || !redirectInfo.targetUrl) return;

      // 同步检查缓存的白名单
      if (cachedWhitelist && !isDomainWhitelisted(redirectInfo.targetUrl, cachedWhitelist)) {
        return; // 不在白名单，允许默认行为
      }

      // 阻止默认行为
      e.preventDefault();
      e.stopPropagation();

      // 修改链接属性，让浏览器后续处理时直接跳到真实外链
      // 保存原始属性
      const originalHref = link.href;
      const originalTarget = link.target || '_self';

      // 设置为直接跳转到真实外链
      link.href = redirectInfo.targetUrl;
      link.target = '_blank'; // 强制新标签页打开

      // 创建一个新的点击事件来触发浏览器默认行为
      // 使用 setTimeout 确保 preventDefault 已生效
      setTimeout(() => {
        // 恢复原始属性
        link.href = originalHref;
        link.target = originalTarget;

        // 打开真实外链
        window.open(redirectInfo.targetUrl, '_blank');
      }, 10);
    }, true); // 捕获阶段

    console.log('[Weibo Redirect] 链接拦截已启用');
  }

  // 处理中间页（fallback）
  function handleRedirectPage() {
    const url = window.location.href;

    if (url.includes('weibo.cn/sinaurl?u=')) {
      try {
        const urlParams = new URL(url);
        const targetUrl = urlParams.searchParams.get('u');

        if (targetUrl) {
          const decodedUrl = decodeTargetUrl(targetUrl);

          getWhitelist((whitelist) => {
            if (isDomainWhitelisted(decodedUrl, whitelist)) {
              console.log('[Weibo Redirect] 中间页跳转:', decodedUrl);
              setTimeout(() => {
                window.location.href = decodedUrl;
              }, 100);
            }
          });
        }
      } catch (e) {
        console.error('[Weibo Redirect] 解析错误:', e);
      }
    }
  }

  // 判断页面类型
  const currentUrl = window.location.href;
  const isRedirectPage = currentUrl.includes('weibo.cn/sinaurl?u=');
  const isMainSite = window.location.hostname === 'weibo.com' ||
                     window.location.hostname === 'weibo.cn';

  if (isRedirectPage) {
    handleRedirectPage();
  } else if (isMainSite) {
    setupLinkInterceptor();
  }

  console.log('[Weibo Redirect] Content script loaded');
})();
