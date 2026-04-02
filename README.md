# 💘 iSwipe

<div align="center">

**去中心化 Web3 社交 DApp**

基于 Irys 永久数据存储 + 智能合约的去中心化社交平台

[Live Demo](https://iswipe.vercel.app) | [Documentation](./docs) | [Smart Contract](./contracts)

</div>

---

## ✨ 特性

🔐 **完全去中心化**
- 个人资料存储在 Irys 永久数据层
- 所有交互通过智能合约验证
- 用户完全掌控自己的数据

💰 **创新经济模型**
- Like 需支付赏金，奖励给被喜欢的用户
- 前 50 次 Like 每次 0.1 IRYS，之后翻倍至 0.2 IRYS
- 平台收取 20% 手续费，80% 归创作者

🤝 **智能匹配系统**
- 双向 Like 自动触发匹配事件
- 链上记录保证透明可信
- 即时通知匹配结果

💬 **去中心化聊天**
- 聊天消息指针存储在 Irys
- 端到端加密保护隐私
- 永久可追溯的消息历史

## 🏗️ 技术架构

### 前端技术栈
- **框架**: Next.js 14 (App Router)
- **钱包集成**: RainbowKit + Wagmi v2
- **样式**: Tailwind CSS
- **状态管理**: TanStack Query
- **数据库**: PostgreSQL (Prisma)
- **部署**: Vercel

### 智能合约
- **合约**: HeartLinkLike.sol
- **框架**: Hardhat
- **网络**: Irys Testnet (Chain ID: 1270)
- **测试**: 100% 覆盖率

### 数据层
- **永久存储**: Irys Network
- **图片压缩**: browser-image-compression (目标 100KB)
- **数据索引**: PostgreSQL + 区块链事件监听

## 📦 仓库结构

```
iswipe/
├── frontend/           # Next.js 前端应用
│   ├── app/           # App Router 页面
│   │   ├── (app)/     # 主应用路由
│   │   │   ├── dashboard/    # 仪表板
│   │   │   ├── explore/      # 探索页面
│   │   │   ├── profile/      # 个人资料
│   │   │   ├── chat/         # 聊天功能
│   │   │   └── history/      # 历史记录
│   │   ├── api/       # API 路由
│   │   └── page.tsx   # 着陆页
│   ├── components/    # React 组件
│   ├── lib/          # 工具函数
│   ├── hooks/        # 自定义 Hooks
│   ├── prisma/       # 数据库 Schema
│   └── styles/       # 全局样式
│
└── contracts/         # 智能合约
    ├── contracts/     # Solidity 合约
    ├── scripts/       # 部署脚本
    ├── test/         # 合约测试
    └── hardhat.config.js

## 🚀 快速开始

### 前置要求

- Node.js 18+
- pnpm (推荐) 或 npm
- 钱包 (MetaMask 或其他 Web3 钱包)
- Irys 测试网代币 (用于测试)

### 本地开发

#### 1. 克隆仓库

```bash
git clone https://github.com/yourusername/iswipe.git
cd iswipe
```

#### 2. 安装依赖

```bash
# 前端
cd frontend
pnpm install

# 合约
cd ../contracts
pnpm install
```

#### 3. 配置环境变量

**前端** (`frontend/.env.local`):
```bash
# 复制示例文件
cp .env.example .env.local

# 编辑 .env.local，填入以下配置：
# - NEXT_PUBLIC_HEARTLINK_ADDRESS: 合约地址
# - NEXT_PUBLIC_WALLETCONNECT_ID: WalletConnect Project ID
# - DATABASE_URL: PostgreSQL 连接字符串
# 详见 frontend/.env.example
```

**合约** (`contracts/.env`):
```bash
# 复制示例文件
cp .env.example .env

# 编辑 .env，填入：
# - DEPLOYER_KEY: 部署者私钥 (测试网)
# - IRYS_RPC_URL: Irys RPC 地址
# 详见 contracts/.env.example
```

⚠️ **安全提示**:
- 永远不要提交 `.env` 文件
- 不要在 `.env` 中使用主网私钥
- 所有 `.env*` 文件都已在 `.gitignore` 中

#### 4. 运行开发服务器

```bash
# 前端
cd frontend
pnpm dev
# 访问 http://localhost:3000

# 合约测试
cd contracts
pnpm hardhat test
```

## 📖 核心功能

### 1. 个人资料管理

- 创建和编辑个人资料
- 上传照片（自动压缩至 100KB）
- 设置最低赏金要求
- 资料哈希存储在智能合约

### 2. 探索与匹配

- 浏览其他用户资料
- 发送 Like（支付赏金）
- 双向 Like 自动匹配
- 匹配通知

### 3. 聊天系统

- 仅限匹配用户聊天
- 消息指针存储在 Irys
- 端到端加密（开发中）

### 4. 奖励系统

- 接收 Like 赚取奖励
- 实时查看待提现金额
- 达到 1 IRYS 即可提现

## 🔧 部署指南

### 前端部署 (Vercel)

1. 在 [Vercel](https://vercel.com) 创建新项目
2. 导入 GitHub 仓库
3. 设置 Root Directory 为 `frontend`
4. 配置环境变量（参考 `.env.example`）
5. 部署

### 合约部署

```bash
cd contracts

# 测试
pnpm hardhat test

# 部署到 Irys 测试网
pnpm deploy:testnet

# 验证合约（可选）
pnpm hardhat verify --network irysTestnet <CONTRACT_ADDRESS>
```

## 🧪 测试

### 前端测试

```bash
cd frontend
pnpm test              # 运行测试
pnpm test:coverage     # 生成覆盖率报告
```

### 合约测试

```bash
cd contracts
pnpm hardhat test      # 运行所有测试
pnpm hardhat coverage  # 生成覆盖率报告
```

## 📝 智能合约 API

### 核心函数

```solidity
// 设置个人资料
function setProfile(bytes32 publicHash, uint256 minTip) external

// 发送 Like
function like(address target) external payable

// 提现奖励
function withdrawRewards() external

// 发送消息指针
function pushMessage(address to, string calldata conversationId, string calldata irysId) external
```

### 事件

```solidity
event ProfileUpdated(address indexed user, bytes32 publicHash, uint256 minTip)
event LikePaid(address indexed liker, address indexed creator, uint256 amount, uint256 platformFee, uint256 rewardShare)
event Matched(address indexed userA, address indexed userB, uint256 latestAmount)
event RewardsWithdrawn(address indexed user, uint256 amount)
event MessagePointer(address indexed from, address indexed to, string conversationId, string irysId)
```

## 🤝 贡献指南

欢迎贡献！请遵循以下步骤：

1. Fork 本仓库
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 开启 Pull Request

## 📄 许可证

MIT License - 详见 [LICENSE](LICENSE) 文件

## 🔗 相关链接

- [Irys Network](https://irys.xyz)
- [RainbowKit](https://www.rainbowkit.com)
- [Wagmi](https://wagmi.sh)
- [Next.js](https://nextjs.org)

## 📧 联系方式

如有问题或建议，请：
- 提交 [Issue](https://github.com/yourusername/iswipe/issues)
- 发起 [Discussion](https://github.com/yourusername/iswipe/discussions)

---

<div align="center">
Made with ❤️ for the decentralized web
</div>
