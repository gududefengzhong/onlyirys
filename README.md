# iSwipe

去中心化 Web3 交友 DApp，基于 Irys programmable data 链。MVP 聚焦公开资料发布、心动赏金分配、链上匹配事件与聊天消息指针存证。

## 仓库结构

- `frontend/` – Next.js + wagmi 前端，部署到 Vercel 免费层。
  - `app/` – App Router 页面结构（含着陆页、MVP 原型 `/dashboard`）。
  - `components/` – UI 组件、toast Provider、交互示例（ProfileForm、ExploreGrid、RewardPanel 等）。
   - `/api/profiles` 使用 viem 读取 `ProfileUpdated` 日志，可通过 `IRYS_PROFILE_FROM_BLOCK` 环境变量控制起始区块，默认为最近 5000 个区块。
  - `lib/` – 钱包/链配置、Irys 上传、事件解析等工具函数。
  - `styles/` – tailwind 样式入口。
- `contracts/` – Hardhat 工程，包含 `HeartLinkLike` 合约、部署脚本与测试。

## 前端说明

- 采用 Next.js App Router，Tailwind 构建移动优先界面，`sonner` 提供所有 toast 提示。
- 资料表单在浏览器端自动压缩头像（目标 100KB），并通过 Irys SDK + 钱包签名真实上传数据。
- 首页用于对外展示最新机制；`/dashboard` 集成资料提交、心动广场、奖励面板、匹配会话示例。
- Like 前调用链上 `getRequiredTip` 计算当日最低赏金（前 50 次 0.1 IRYS，之后翻倍），再触发 `like` 支付。
- 奖励面板定时读取 `pendingRewards`，金额达到 1 IRYS 时可一键提现。

## 合约说明

- `HeartLinkLike.sol` 负责：
  - 资料指针存证（仅存公开数据哈希与自定义最低赏金）。
  - Like 支付：按 20% 平台费 / 80% 用户奖励拆分，平台费直接转给所有者，奖励累积到 `pendingRewards`。
  - 每日 Like 计数：同一天内前 50 次最低 0.1 IRYS，之后自动提升至 0.2 IRYS。
  - 双向 Like 触发 `Matched` 事件；聊天消息通过 `pushMessage` 事件写入 Irys 指针。
- `withdrawRewards` 要求余额 ≥ 1 IRYS，全部提现给被 Like 用户。
- 完整测试覆盖支付拆分、翻倍门槛、匹配事件与提现流程。

## 部署与运行

### 前端（Vercel）

1. 在 Vercel 创建项目并指向 `frontend`。
2. 配置 Node 版本 18+，设置 `NEXT_PUBLIC_IRYS_RPC`、`NEXT_PUBLIC_IRYS_NETWORK`、`NEXT_PUBLIC_IRYS_TOKEN`、`NEXT_PUBLIC_HEARTLINK_ADDRESS`、`NEXT_PUBLIC_WALLETCONNECT_ID`、`IRYS_RPC`、`HEARTLINK_ADDRESS` 等环境变量（参见 `frontend/.env.example`）。
3. `pnpm install && pnpm dev` 本地调试；生产环境可利用 Edge Function 或 KV 缓存 `/api/profiles` 的链上数据。

### 合约（Hardhat）

1. 在 `contracts/.env` 填写节点 RPC 与部署私钥（示例：`DEPLOYER_KEY=0x1234567890abcdef...`，请确保该文件不被提交仓库）。
2. 运行 `pnpm install`，执行 `pnpm hardhat test` 通过所有单测后，再 `pnpm deploy:testnet` 部署至 Irys 测试网。
3. 事件监听可复用 `/api/profiles` 的逻辑，后续可新增 Matched/RewardsWithdrawn 订阅做通知或统计。

## 后续任务列表

- [ ] 为 `/api/profiles` 增加 KV 缓存或增量抓取，降低 RPC 开销。
- [ ] 构建聊天消息的 Irys 写入/读取实际示例，并落地 UI。 
- [ ] 提供匹配列表、Like 记录等历史数据检索页面。
- [ ] 设计平台治理与费用分配方案，完善运营面板。
- [ ] 准备产品演示文档与 Irys 官方汇报材料。

如需继续完善，请告诉我你希望先推进的模块。
