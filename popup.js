// popup.js - 白名单管理界面

const whitelistBox = document.getElementById('whitelistBox');
const domainInput = document.getElementById('domainInput');
const addBtn = document.getElementById('addBtn');

let currentWhitelist = [];

// 加载白名单
function loadWhitelist() {
  chrome.runtime.sendMessage({ action: 'getWhitelist' }, (whitelist) => {
    currentWhitelist = whitelist || [];
    renderWhitelist();
  });
}

// 渲染白名单列表
function renderWhitelist() {
  if (currentWhitelist.length === 0) {
    whitelistBox.innerHTML = '<div class="empty-hint">白名单为空，添加域名以启用自动跳转</div>';
    return;
  }

  whitelistBox.innerHTML = currentWhitelist.map((domain, index) => `
    <div class="whitelist-item">
      <span class="domain">${escapeHtml(domain)}</span>
      <button class="delete-btn" data-index="${index}">&times;</button>
    </div>
  `).join('');
}

// HTML 转义防止 XSS
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// 添加域名
function addDomain() {
  const domain = domainInput.value.trim().toLowerCase();

  if (!domain) return;

  // 简单验证域名格式
  if (!/^[a-z0-9]+(-[a-z0-9]+)*(\.[a-z0-9]+(-[a-z0-9]+)*)+$/.test(domain)) {
    alert('请输入有效的域名');
    return;
  }

  // 避免重复
  if (currentWhitelist.includes(domain)) {
    alert('该域名已在白名单中');
    return;
  }

  currentWhitelist.push(domain);
  saveWhitelist();
  domainInput.value = '';
}

// 删除域名
function deleteDomain(index) {
  currentWhitelist.splice(index, 1);
  saveWhitelist();
}

// 保存白名单
function saveWhitelist() {
  chrome.runtime.sendMessage({ action: 'setWhitelist', whitelist: currentWhitelist }, () => {
    renderWhitelist();
  });
}

// 事件绑定
addBtn.addEventListener('click', addDomain);

domainInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    addDomain();
  }
});

whitelistBox.addEventListener('click', (e) => {
  if (e.target.classList.contains('delete-btn')) {
    const index = parseInt(e.target.dataset.index, 10);
    deleteDomain(index);
  }
});

// 初始化
loadWhitelist();
