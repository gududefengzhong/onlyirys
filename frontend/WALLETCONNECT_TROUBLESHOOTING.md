# WalletConnect 连接问题排查指南

## 问题描述
错误信息：`Error: Socket stalled when trying to connect to wss://relay.walletconnect.com`

## 可能的原因

### 1. WalletConnect Cloud 项目配置问题
WalletConnect v2 需要在 WalletConnect Cloud 上配置允许的域名。

#### 解决方案：
1. 访问 [WalletConnect Cloud](https://cloud.walletconnect.com/)
2. 登录并找到你的项目（Project ID: `54ad508ec0871e8504de5428b9f33a4b`）
3. 在项目设置中，添加允许的域名：
   - `onlyirys-6rl0yedei-rochestors-projects.vercel.app`
   - `*.vercel.app`（允许所有 Vercel 部署）
   - `localhost:3000`（本地开发）
4. 保存设置并等待几分钟生效

### 2. VPN/ISP 阻止问题
某些 VPN 或 ISP 可能阻止 `.com` 域名的 WebSocket 连接。

#### 解决方案：
- 尝试关闭 VPN
- 使用不同的网络连接
- 或者配置使用 `.org` relay URL（需要代码修改）

### 3. 浏览器控制台检查

打开浏览器控制台（F12），查看：

1. **检查 Project ID 是否正确加载**
   - 应该看到日志：`[Wallet] WalletConnect Project ID: 54ad508ec0871e8504de5428b9f33a4b`
   - 如果看到 `undefined` 或其他值，说明环境变量没有正确传递

2. **检查网络请求**
   - 切换到 Network 标签
   - 过滤 WS（WebSocket）
   - 查看是否有到 `relay.walletconnect.com` 的连接
   - 检查连接状态和错误信息

3. **检查控制台错误**
   - 查看是否有其他相关错误信息
   - 特别注意 CORS 或网络相关的错误

## 当前配置

### 环境变量
```
NEXT_PUBLIC_WALLETCONNECT_ID=54ad508ec0871e8504de5428b9f33a4b
```

### 代码位置
- 配置文件：`frontend/lib/wallet.ts`
- Provider：`frontend/components/providers.tsx`

## 临时解决方案

如果 WalletConnect 无法使用，可以尝试：

1. **使用 MetaMask 浏览器扩展**
   - 直接点击 MetaMask 选项
   - 不需要 WalletConnect relay

2. **使用 Coinbase Wallet 扩展**
   - 同样不依赖 WalletConnect

3. **使用 Rainbow 钱包扩展**
   - 如果安装了浏览器扩展

## 下一步调试

1. **检查 WalletConnect Cloud 项目状态**
   ```bash
   # 访问 https://cloud.walletconnect.com/
   # 检查项目是否激活
   # 检查域名白名单配置
   ```

2. **本地测试**
   ```bash
   cd frontend
   npm run dev
   # 访问 http://localhost:3000
   # 尝试连接钱包
   ```

3. **查看 Vercel 日志**
   ```bash
   vercel logs https://onlyirys-6rl0yedei-rochestors-projects.vercel.app
   ```

## 升级到最新版本（可选）

当前使用的版本：
- `@rainbow-me/rainbowkit`: 1.3.7
- `wagmi`: 1.4.13

最新版本可能修复了一些连接问题，但需要代码迁移。

## 联系支持

如果问题持续，可以：
1. 检查 [WalletConnect 文档](https://docs.walletconnect.com/)
2. 访问 [RainbowKit 文档](https://www.rainbowkit.com/docs/introduction)
3. 在 [WalletConnect Discord](https://discord.gg/walletconnect) 寻求帮助

