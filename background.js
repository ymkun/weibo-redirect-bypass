// 微博外链直通车 - Service Worker
// 监听 webNavigation 事件，检测微博中间页并自动跳转

// 配置：是否在当前标签页跳转（false=新标签页打开并关闭中间页）
const REDIRECT_IN_CURRENT_TAB = true;

// 默认白名单域名
const DEFAULT_WHITELIST = ['github.com', 'x.com'];

// 获取白名单
function getWhitelist() {
  return new Promise((resolve) => {
    chrome.storage.local.get(['whitelist'], (result) => {
      resolve(result.whitelist || DEFAULT_WHITELIST);
    });
  });
}

// 设置白名单
function setWhitelist(whitelist) {
  return new Promise((resolve) => {
    chrome.storage.local.set({ whitelist }, resolve);
  });
}

// 检查目标域名是否在白名单中
async function isDomainWhitelisted(targetUrl) {
  try {
    const target = new URL(targetUrl);
    const whitelist = await getWhitelist();

    // 检查域名是否匹配（支持子域名）
    return whitelist.some(domain => {
      // 完全匹配
      if (target.hostname === domain) return true;
      // 子域名匹配（如 github.com 匹配 foo.github.com）
      if (target.hostname.endsWith('.' + domain)) return true;
      return false;
    });
  } catch (e) {
    console.error('[Weibo Redirect] 域名检查错误:', e);
    return false;
  }
}

// 检测是否为微博中间页 URL
function isWeiboRedirectUrl(url) {
  try {
    const urlObj = new URL(url);

    // 匹配 weibo.cn/sinaurl?u=... 模式
    if (urlObj.hostname === 'weibo.cn' && urlObj.pathname === '/sinaurl') {
      return { type: 'sinaurl', targetUrl: urlObj.searchParams.get('u') };
    }

    // 匹配 t.cn/xxx 短链接模式
    if (urlObj.hostname === 't.cn') {
      return { type: 'shortlink', targetUrl: url };
    }

    return null;
  } catch (e) {
    console.error('[Weibo Redirect] URL 解析错误:', e);
    return null;
  }
}

// 解码可能的双重编码 URL
function decodeTargetUrl(encodedUrl) {
  if (!encodedUrl) return null;

  try {
    // 尝试解码
    let decoded = decodeURIComponent(encodedUrl);

    // 如果解码后仍然是编码的（以 % 开头），再解码一次
    if (decoded !== decodeURIComponent(decoded) && decoded.includes('%')) {
      decoded = decodeURIComponent(decoded);
    }

    // 验证是否是有效 URL
    try {
      new URL(decoded);
      return decoded;
    } catch {
      // 如果解码后不是有效 URL，可能需要进一步处理
      return decoded;
    }
  } catch (e) {
    console.error('[Weibo Redirect] URL 解码错误:', encodedUrl, e);
    return encodedUrl;
  }
}

// 执行跳转
function performRedirect(navigationDetails, targetUrl) {
  const tabId = navigationDetails.tabId;

  console.log('[Weibo Redirect] 检测到微博中间页');
  console.log('[Weibo Redirect] 目标 URL:', targetUrl);

  if (REDIRECT_IN_CURRENT_TAB) {
    // 在当前标签页跳转
    chrome.tabs.update(tabId, { url: targetUrl, openInReaderMode: false });
  } else {
    // 新标签页打开，然后关闭当前中间页
    chrome.tabs.create({ url: targetUrl, active: true }, (newTab) => {
      // 关闭中间页
      setTimeout(() => {
        chrome.tabs.remove(tabId);
        // 激活新标签页
        chrome.tabs.update(newTab.id, { active: true });
      }, 100);
    });
  }
}

// 主导航事件处理
async function handleNavigation(details) {
  // 只处理主框架的导航
  if (details.frameId !== 0) return;

  const url = details.url;
  const redirectInfo = isWeiboRedirectUrl(url);

  if (redirectInfo && redirectInfo.targetUrl) {
    const targetUrl = decodeTargetUrl(redirectInfo.targetUrl);
    if (targetUrl) {
      // 检查白名单
      const isWhitelisted = await isDomainWhitelisted(targetUrl);
      if (isWhitelisted) {
        console.log('[Weibo Redirect] 域名在白名单中，执行跳转:', targetUrl);
        performRedirect(details, targetUrl);
      } else {
        console.log('[Weibo Redirect] 域名不在白名单中，跳过跳转:', targetUrl);
      }
    }
  }
}

// 监听标签页 URL 变化（主要处理方式）
chrome.webNavigation.onCommitted.addListener(handleNavigation);

// 监听 tabs 更新的 URL 变化（备用处理方式）
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (!changeInfo.url) return;

  const redirectInfo = isWeiboRedirectUrl(changeInfo.url);
  if (redirectInfo && redirectInfo.targetUrl) {
    const targetUrl = decodeTargetUrl(redirectInfo.targetUrl);
    if (targetUrl) {
      console.log('[Weibo Redirect] Tab 更新检测到跳转:', targetUrl);
      // 避免重复跳转（tabs.onUpdated 可能会触发多次）
      if (!tab.url.startsWith(targetUrl)) {
        const isWhitelisted = await isDomainWhitelisted(targetUrl);
        if (isWhitelisted) {
          performRedirect({ tabId }, targetUrl);
        }
      }
    }
  }
});

// 处理来自 popup 的消息
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'getWhitelist') {
    getWhitelist().then(sendResponse);
    return true;
  }
  if (message.action === 'setWhitelist') {
    setWhitelist(message.whitelist).then(() => sendResponse({ success: true }));
    return true;
  }
});

console.log('[Weibo Redirect] 扩展已加载');
