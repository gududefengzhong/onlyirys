# iSwipe 功能需求（MVP）

## 核心概念
- **公开资料**：用户上传头像、昵称、标签、简介等完全公开内容，存储于 Irys 数据链，合约仅保存资料哈希与最低赏金。
- **心动赏金**：用户对他人发送 Like 时支付的费用，合约自动抽取 20% 平台费（转给部署者），其余 80% 记账给被 Like 用户，当累计 ≥ 1 IRYS 时可提现。
- **每日 Like 机制**：同一钱包每天前 50 次 Like 至少支付 0.1 IRYS，从第 51 次起最低金额翻倍为 0.2 IRYS；用户可自主支付更高赏金（须 ≥ 对方设置的 `minTip`）。
- **匹配事件**：当双方互相 Like 时，合约触发 `Matched` 事件，表明可以开启聊天。
- **聊天记录**：目前不做端到端加密，消息以 JSON 形式上传至 Irys；合约 `pushMessage` 事件仅存储会话指针。

## 合约功能（HeartLinkLike）
1. `setProfile(bytes32 publicHash, uint256 minTip)`
   - 写入公开资料哈希与最低赏金，若 `minTip < 0.1 IRYS` 自动提升到 0.1。
2. `getRequiredTip(address liker, address target) view`
   - 返回当前 Like 所需最低赏金（考虑每日 Like 次数与目标用户 `minTip`）。
3. `like(address target)` `payable`
   - 收取赏金、即时分成（20% 平台费 -> owner，80% 加入 target 的待领取余额）。
   - 更新每日 Like 计数；记录 `hasLiked`；若对方已 Like，自发 `Matched` 事件。
4. `pendingRewards(address) view` & `withdrawRewards()`
   - 累积并提现 80% 奖励（需 ≥ 1 IRYS）。
5. `pushMessage(address to, bytes32 conversationId, bytes32 messageId)`
   - 记录聊天指针，供前端/Irys 查询。

## 前端需求
- **资料表单**
  - 浏览器端压缩头像（目标 ≤100KB），上传公开资料 JSON/图片至 Irys。
  - 调用 `setProfile` 写入资料哈希与最低赏金，默认 0.1 IRYS，可自定义更高金额。
- **心动广场**
  - 拉取 `/api/profiles`（合约事件聚合）展示公开资料。
  - 点击 Like 前调用 `getRequiredTip` 计算当前应付费用；支付成功后提示并刷新列表。
  - Dislike 为本地操作，不写链。
- **奖励面板**
  - 定时读取 `pendingRewards`，显示待领取金额，≥1 IRYS 时允许提现。
- **匹配会话**
  - 展示匹配状态（示例数据），未来接入真实聊天记录与 message 指针。

## API & 后台
- `/api/profiles`：使用 viem 获取 `ProfileUpdated` 日志，聚合最新资料信息，建议后续加入 KV 缓存或增量同步。
- 后续可扩展监听 `Matched`、`LikePaid`、`RewardsWithdrawn` 事件用于通知和统计。

## 待办事项
- 完善聊天模块：实际写入消息至 Irys 并实现 UI 读取。
- 优化 `/api/profiles` 缓存策略，减少重复扫描。
- 引入匹配列表、Like 历史、治理面板等高级功能。

