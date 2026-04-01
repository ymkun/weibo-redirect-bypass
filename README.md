# 微博外链直通车

🚀 一键跳过微博外链中间页，直接打开目标链接的浏览器扩展。

## 问题

在微博点击外链时，微博会先跳转到中间页（如 `weibo.cn/sinaurl?u=...`），需要手动点击"复制链接"才能继续访问外链。体验非常割裂。

本扩展完美解决这一痛点：**点击即达，无中间页**。

## 功能

- ✅ **点击即跳转** - 在微博页面点击外链，直接新标签页打开目标网站
- ✅ **完全绕过中间页** - 不经过微博中间页，无需等待
- ✅ **白名单控制** - 仅对指定域名自动跳转，安全可控
- ✅ **实时生效** - 修改白名单后立即生效，无需刷新页面
- ✅ **子域名匹配** - `github.com` 会匹配 `foo.github.com`
- ✅ **支持双版** - Chrome、Edge、Firefox 均可使用

## 安装

### Chrome / Edge

1. 打开扩展管理页面：
   - Chrome: `chrome://extensions/`
   - Edge: `edge://extensions/`
2. 开启右上角「开发者模式」
3. 点击「加载已解压的扩展程序」
4. 选择本项目文件夹

### Firefox

1. 打开 `about:debugging#/runtime/this-firefox`
2. 点击「临时加载附加组件」
3. 选择 `manifest.json` 文件

## 使用方法

### 基本使用

1. 安装扩展后，点击浏览器工具栏的扩展图标
2. 在白名单中添加你想自动跳转的域名（如 `github.com`、`x.com`）
3. 在微博中点击外链 → 自动新标签页打开目标网站

### 白名单管理

- 点击扩展图标查看当前白名单
- 输入域名并点击「添加」可新增域名
- 点击「×」可删除已有域名
- 支持子域名匹配（如添加 `github.com` 后，`api.github.com` 也会自动跳转）

### 默认白名单

扩展内置默认白名单：
- `github.com`
- `x.com`

## 工作原理

扩展在微博页面注入内容脚本，拦截所有外链点击事件：

1. 检测链接是否指向 `weibo.cn/sinaurl?u=...` 或 `t.cn/xxx`
2. 解析出真实的目标 URL
3. 检查目标域名是否在白名单中
4. 如果在白名单 → 新标签页直接打开外链
5. 如果不在白名单 → 允许默认行为（访问中间页）

## 源码结构

```
weibo-redirect-bypass/
├── manifest.json      # 扩展配置文件
├── content.js         # 内容脚本（拦截点击、处理跳转）
├── background.js      # 后台脚本（白名单存储）
├── popup.html         # 弹窗界面
├── popup.js           # 弹窗脚本
├── icons/             # 图标资源
└── README.md
```

## 技术栈

- Manifest V3
- Chrome Extension APIs
- 纯 JavaScript，无外部依赖

## License

MIT
