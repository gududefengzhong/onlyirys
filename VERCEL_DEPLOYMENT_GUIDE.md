# 🚀 OnlyIrys Vercel 部署指南

## 前提条件

1. ✅ 新合约已部署到 Irys 测试网
2. ✅ 知道新合约地址和部署区块号
3. ✅ 有 Vercel 账号
4. ✅ 代码已推送到 GitHub

## 快速部署流程

### 步骤 1: 更新合约配置并清空旧数据

```bash
cd frontend

# 运行部署脚本（替换为你的实际值）
./scripts/deploy-new-contract.sh <新合约地址> <部署区块号>

# 示例:
# ./scripts/deploy-new-contract.sh 0x1234567890abcdef1234567890abcdef12345678 23500
```

这个脚本会自动：
- ✅ 更新 `.env.local` 中的合约地址和起始区块
- ✅ 清空数据库中的旧数据
- ✅ 重新同步新合约的数据
- ✅ 运行安全检查

### 步骤 2: 测试本地环境

```bash
# 启动开发服务器
npm run dev

# 在浏览器中测试
open http://localhost:3000
```

确认：
- ✅ 合约地址已更新
- ✅ 数据正确显示
- ✅ 没有错误

### 步骤 3: 提交代码到 GitHub

```bash
# 检查状态
git status

# 添加所有更改
git add .

# 提交（注意：不要提交 .env.local）
git commit -m "chore: deploy new contract for onlyIrys"

# 推送到 GitHub
git push origin main
```

### 步骤 4: 部署到 Vercel

#### 方法 A: 使用 Vercel CLI（推荐）

```bash
# 安装 Vercel CLI（如果还没有）
npm install -g vercel

# 登录 Vercel
vercel login

# 首次部署
vercel

# 按照提示操作：
# - Set up and deploy? Yes
# - Which scope? 选择你的账号
# - Link to existing project? No
# - What's your project's name? onlyIrys
# - In which directory is your code located? ./
# - Want to override the settings? No

# 部署到生产环境
vercel --prod
```

#### 方法 B: 通过 Vercel Dashboard

1. 访问 https://vercel.com/new
2. 点击 **Import Git Repository**
3. 选择你的 GitHub 仓库
4. 配置项目：
   - **Project Name**: `onlyIrys`
   - **Framework Preset**: Next.js
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `.next`
5. 点击 **Deploy**

### 步骤 5: 配置环境变量

⚠️ **重要**：在 Vercel Dashboard 中设置环境变量

1. 进入 Vercel Dashboard
2. 选择项目 `onlyIrys`
3. 进入 **Settings** → **Environment Variables**
4. 添加以下变量：

#### 公开变量（Production, Preview, Development 都勾选）

```bash
NEXT_PUBLIC_IRYS_NETWORK=devnet
NEXT_PUBLIC_IRYS_RPC_URL=https://testnet-rpc.irys.xyz/v1/execution-rpc
NEXT_PUBLIC_IRYS_CHAIN_ID=1270
NEXT_PUBLIC_IRYS_EXPLORER_URL=https://testnet-explorer.irys.xyz
NEXT_PUBLIC_IRYS_UPLOAD_TOKEN=ethereum
NEXT_PUBLIC_IRYS_GATEWAY_URL=https://gateway.irys.xyz
NEXT_PUBLIC_IRYS_GRAPHQL_URL=https://uploader.irys.xyz/graphql

# 替换为你的新合约地址
NEXT_PUBLIC_HEARTLINK_ADDRESS=你的新合约地址

# WalletConnect Project ID
NEXT_PUBLIC_WALLETCONNECT_ID=onlyIrys

# 主索引 ID（可选，初始化后设置）
NEXT_PUBLIC_MASTER_INDEX_ID=
```

#### 私密变量（⚠️ 只勾选 Production）

```bash
# 替换为你的新合约地址
HEARTLINK_ADDRESS=你的新合约地址

# 替换为你的新合约部署区块号
IRYS_PROFILE_FROM_BLOCK=你的部署区块号
IRYS_MATCH_FROM_BLOCK=你的部署区块号

# ⚠️ 私钥（绝对不要泄漏！）
IRYS_PRIVATE_KEY=你的私钥

# ⚠️ 数据库连接（从 Vercel Postgres 获取）
DATABASE_URL=你的数据库URL
DIRECT_URL=你的直连数据库URL
```

### 步骤 6: 设置 Vercel Postgres 数据库

1. 在 Vercel Dashboard 中，进入项目 `onlyIrys`
2. 点击 **Storage** 标签
3. 点击 **Create Database**
4. 选择 **Postgres**
5. 选择区域（建议选择离用户最近的）
6. 点击 **Create**

Vercel 会自动添加以下环境变量：
- `POSTGRES_URL`
- `POSTGRES_PRISMA_URL`
- `POSTGRES_URL_NON_POOLING`

7. 更新环境变量：
   - `DATABASE_URL` = `${POSTGRES_PRISMA_URL}`
   - `DIRECT_URL` = `${POSTGRES_URL_NON_POOLING}`

### 步骤 7: 初始化生产数据库

```bash
# 拉取生产环境变量
vercel env pull .env.production

# 运行数据库迁移
npx prisma db push

# 首次同步区块链数据
npx tsx scripts/sync-blockchain-events.ts
```

### 步骤 8: 重新部署

环境变量设置完成后，需要重新部署：

```bash
vercel --prod
```

或在 Vercel Dashboard 中点击 **Redeploy**。

### 步骤 9: 验证部署

```bash
# 获取部署 URL
vercel ls

# 测试 API
curl "https://onlyirys.vercel.app/api/matches-optimized?user=你的地址"

# 在浏览器中测试
open https://onlyirys.vercel.app
```

## 配置后台同步服务

### 方案 1: Vercel Cron Jobs（推荐，需要 Pro 计划）

1. 创建 `app/api/cron/sync/route.ts`：

```typescript
import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { publicClient } from '@/lib/publicClient';
import { heartLinkAbi, heartLinkAddress } from '@/lib/contract';

const prisma = new PrismaClient();

export async function GET(request: Request) {
  // 验证 Cron Secret
  const authHeader = request.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    // 同步逻辑（从 sync-blockchain-events.ts 复制）
    // ...

    return NextResponse.json({ 
      success: true,
      message: 'Sync completed'
    });
  } catch (error) {
    console.error('Sync failed:', error);
    return NextResponse.json({ 
      error: 'Sync failed' 
    }, { status: 500 });
  }
}
```

2. 在 Vercel Dashboard 中：
   - 进入 **Settings** → **Cron Jobs**
   - 添加新的 Cron Job：
     - **Path**: `/api/cron/sync`
     - **Schedule**: `*/5 * * * *`（每 5 分钟）

3. 添加环境变量：
   ```bash
   CRON_SECRET=生成一个随机字符串
   ```

### 方案 2: 使用外部服务

使用 Railway、Render 或 Fly.io 运行后台同步服务。

## 自定义域名（可选）

1. 在 Vercel Dashboard 中，进入项目 `onlyIrys`
2. 进入 **Settings** → **Domains**
3. 添加你的域名
4. 按照提示配置 DNS

## 监控和日志

### 查看实时日志

```bash
vercel logs
```

### 在 Dashboard 中查看

1. 访问 https://vercel.com/dashboard
2. 选择项目 `onlyIrys`
3. 点击 **Logs** 标签

## 常见问题

### 问题 1: 构建失败

**错误**: `Module not found`

**解决**:
```bash
# 确保所有依赖已安装
npm install

# 重新生成 Prisma 客户端
npx prisma generate
```

### 问题 2: 数据库连接失败

**错误**: `Can't reach database server`

**解决**:
1. 检查 `DATABASE_URL` 是否正确
2. 确保使用 `POSTGRES_PRISMA_URL`
3. 检查数据库是否允许来自 Vercel 的连接

### 问题 3: 环境变量未生效

**解决**:
1. 确保环境变量已在 Vercel Dashboard 中设置
2. 重新部署：`vercel --prod`
3. 清除缓存：在 Dashboard 中点击 **Redeploy**

## 安全检查清单

部署前请确认：

- [ ] `.env.local` 已添加到 `.gitignore`
- [ ] 没有在代码中硬编码私钥
- [ ] 没有在代码中硬编码数据库密码
- [ ] 所有敏感环境变量都在 Vercel Dashboard 中设置
- [ ] GitHub 仓库中没有 `.env.local` 文件
- [ ] 运行了 `./scripts/pre-deploy-check.sh`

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

## 总结

部署流程：
1. ✅ 运行 `./scripts/deploy-new-contract.sh`
2. ✅ 测试本地环境
3. ✅ 提交代码到 GitHub
4. ✅ 部署到 Vercel
5. ✅ 配置环境变量
6. ✅ 设置数据库
7. ✅ 初始化数据库
8. ✅ 重新部署
9. ✅ 验证部署

🎉 完成！你的 OnlyIrys 项目已成功部署到 Vercel！

