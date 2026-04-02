# 🚀 Vercel 部署指南

## 前置准备

### 1. 安装 Vercel CLI

```bash
npm install -g vercel
```

### 2. 登录 Vercel

```bash
vercel login
```

### 3. 准备环境变量

你需要准备以下信息：
- ✅ 智能合约地址
- ✅ 合约部署区块号
- ✅ WalletConnect Project ID
- ✅ PostgreSQL 数据库 URL
- ✅ Irys 私钥（用于上传数据）

## 部署步骤

### 方法 1: 使用 Vercel CLI（推荐）

#### 1. 进入项目目录

```bash
cd frontend
```

#### 2. 首次部署

```bash
vercel
```

按照提示操作：
- Set up and deploy? **Yes**
- Which scope? 选择你的账号
- Link to existing project? **No**
- What's your project's name? **onlyIrys**
- In which directory is your code located? **./**
- Want to override the settings? **No**

#### 3. 设置环境变量

**方法 A: 通过 Vercel Dashboard（推荐）**

1. 访问 https://vercel.com/dashboard
2. 选择你的项目 `onlyIrys`
3. 进入 **Settings** → **Environment Variables**
4. 添加以下环境变量：

**公开变量（可以在代码中看到）**：
```
NEXT_PUBLIC_IRYS_NETWORK=devnet
NEXT_PUBLIC_IRYS_RPC_URL=https://testnet-rpc.irys.xyz/v1/execution-rpc
NEXT_PUBLIC_IRYS_CHAIN_ID=1270
NEXT_PUBLIC_IRYS_EXPLORER_URL=https://testnet-explorer.irys.xyz
NEXT_PUBLIC_IRYS_UPLOAD_TOKEN=ethereum
NEXT_PUBLIC_IRYS_GATEWAY_URL=https://gateway.irys.xyz
NEXT_PUBLIC_IRYS_GRAPHQL_URL=https://uploader.irys.xyz/graphql
NEXT_PUBLIC_HEARTLINK_ADDRESS=你的合约地址
NEXT_PUBLIC_WALLETCONNECT_ID=你的WalletConnect项目ID
NEXT_PUBLIC_MASTER_INDEX_ID=你的主索引ID（可选）
```

**私密变量（⚠️ 绝对不能泄漏）**：
```
IRYS_PRIVATE_KEY=你的私钥
DATABASE_URL=你的数据库URL
DIRECT_URL=你的直连数据库URL
HEARTLINK_ADDRESS=你的合约地址
IRYS_PROFILE_FROM_BLOCK=13730
IRYS_MATCH_FROM_BLOCK=13730
```

**方法 B: 通过 CLI**

```bash
# 公开变量
vercel env add NEXT_PUBLIC_HEARTLINK_ADDRESS production
# 输入你的合约地址

vercel env add NEXT_PUBLIC_WALLETCONNECT_ID production
# 输入你的 WalletConnect Project ID

# 私密变量（⚠️ 小心输入）
vercel env add IRYS_PRIVATE_KEY production
# 输入你的私钥

vercel env add DATABASE_URL production
# 输入你的数据库 URL

vercel env add DIRECT_URL production
# 输入你的直连数据库 URL
```

#### 4. 部署到生产环境

```bash
vercel --prod
```

### 方法 2: 通过 GitHub 自动部署

#### 1. 推送代码到 GitHub

```bash
# 初始化 git（如果还没有）
git init

# 添加所有文件
git add .

# 提交
git commit -m "Initial commit"

# 添加远程仓库
git remote add origin https://github.com/你的用户名/iswipe.git

# 推送
git push -u origin main
```

#### 2. 连接 Vercel 和 GitHub

1. 访问 https://vercel.com/new
2. 选择 **Import Git Repository**
3. 选择你的 GitHub 仓库 `onlyIrys`
4. 配置项目：
   - **Framework Preset**: Next.js
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `.next`
5. 添加环境变量（同上）
6. 点击 **Deploy**

## 数据库设置

### 使用 Vercel Postgres

#### 1. 创建数据库

1. 在 Vercel Dashboard 中，进入你的项目
2. 点击 **Storage** 标签
3. 点击 **Create Database**
4. 选择 **Postgres**
5. 选择区域（建议选择离用户最近的）
6. 点击 **Create**

#### 2. 获取数据库连接信息

创建完成后，Vercel 会自动添加以下环境变量：
- `POSTGRES_URL`
- `POSTGRES_PRISMA_URL`
- `POSTGRES_URL_NON_POOLING`

#### 3. 更新环境变量

将以下环境变量设置为：
```
DATABASE_URL=${POSTGRES_PRISMA_URL}
DIRECT_URL=${POSTGRES_URL_NON_POOLING}
```

#### 4. 运行数据库迁移

```bash
# 本地连接到 Vercel 数据库
vercel env pull .env.production

# 运行 Prisma 迁移
npx prisma db push

# 首次同步区块链数据
npx tsx scripts/sync-blockchain-events.ts
```

## 后台同步服务

⚠️ **重要**：Vercel 的 Serverless Functions 不支持长时间运行的后台服务。

### 解决方案 1: 使用 Vercel Cron Jobs

创建 `app/api/cron/sync/route.ts`：

```typescript
import { NextResponse } from 'next/server';
import { syncBlockchainEvents } from '@/lib/sync-events';

export async function GET(request: Request) {
  // 验证 Cron Secret
  const authHeader = request.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    await syncBlockchainEvents();
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Sync failed' }, { status: 500 });
  }
}
```

在 `vercel.json` 中添加：

```json
{
  "crons": [{
    "path": "/api/cron/sync",
    "schedule": "*/5 * * * *"
  }]
}
```

### 解决方案 2: 使用外部服务

使用 Railway、Render 或 Fly.io 运行后台同步服务。

## 验证部署

### 1. 检查网站是否可访问

```bash
# 获取部署 URL
vercel ls

# 访问网站
open https://你的项目.vercel.app
```

### 2. 检查 API

```bash
# 测试 Matches API (替换为实际用户地址)
curl "https://你的项目.vercel.app/api/matches-optimized?user=YOUR_USER_ADDRESS"

# 测试 Likes API (替换为实际用户地址)
curl "https://你的项目.vercel.app/api/likes-optimized?user=YOUR_USER_ADDRESS&type=all"
```

### 3. 检查数据库

```bash
# 连接到生产数据库
vercel env pull .env.production

# 打开 Prisma Studio
npx prisma studio
```

## 常见问题

### 问题 1: 构建失败

**错误**: `Module not found: Can't resolve '@/lib/prisma'`

**解决**:
```bash
# 确保 Prisma 客户端已生成
npx prisma generate
```

### 问题 2: 数据库连接失败

**错误**: `Can't reach database server`

**解决**:
1. 检查 `DATABASE_URL` 是否正确
2. 确保数据库允许来自 Vercel 的连接
3. 检查 SSL 设置

### 问题 3: 环境变量未生效

**解决**:
1. 确保环境变量已在 Vercel Dashboard 中设置
2. 重新部署项目：`vercel --prod`
3. 清除缓存：在 Vercel Dashboard 中点击 **Redeploy**

### 问题 4: API 超时

**错误**: `Function execution timed out`

**解决**:
1. 在 `vercel.json` 中增加超时时间
2. 优化 API 性能
3. 使用数据库缓存而不是扫链

## 安全检查清单

部署前请确认：

- [ ] `.env.local` 已添加到 `.gitignore`
- [ ] 没有在代码中硬编码私钥
- [ ] 没有在代码中硬编码数据库密码
- [ ] 所有敏感环境变量都在 Vercel Dashboard 中设置
- [ ] GitHub 仓库中没有 `.env.local` 文件
- [ ] 检查 git 历史中没有泄漏的密钥

## 回滚部署

如果部署出现问题：

```bash
# 查看部署历史
vercel ls

# 回滚到上一个版本
vercel rollback
```

或在 Vercel Dashboard 中：
1. 进入 **Deployments**
2. 找到之前的成功部署
3. 点击 **Promote to Production**

## 监控和日志

### 查看实时日志

```bash
vercel logs
```

### 在 Dashboard 中查看

1. 访问 https://vercel.com/dashboard
2. 选择你的项目
3. 点击 **Logs** 标签

## 性能优化

### 1. 启用 Edge Caching

在 API 路由中添加：

```typescript
export const runtime = 'edge';
export const revalidate = 60; // 缓存 60 秒
```

### 2. 使用 Vercel KV

用于缓存频繁访问的数据：

```bash
# 创建 KV 存储
vercel kv create

# 获取环境变量
vercel env pull
```

## 成本估算

Vercel 免费计划限制：
- ✅ 100 GB 带宽/月
- ✅ 100 次部署/天
- ✅ 无限 API 请求
- ⚠️ Serverless Function 执行时间：10 秒
- ⚠️ Serverless Function 内存：1024 MB

如果超出限制，考虑升级到 Pro 计划（$20/月）。

## 下一步

部署成功后：
1. ✅ 配置自定义域名
2. ✅ 设置 SSL 证书（Vercel 自动配置）
3. ✅ 配置 CDN 加速
4. ✅ 设置监控和告警
5. ✅ 配置备份策略

