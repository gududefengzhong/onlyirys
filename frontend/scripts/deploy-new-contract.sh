#!/bin/bash

# 新合约部署脚本
# 用于更新合约地址、清空数据库、重新同步数据

set -e  # 遇到错误立即退出

echo "🚀 新合约部署脚本"
echo "=================================="
echo ""

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 检查参数
if [ $# -ne 2 ]; then
    echo -e "${RED}错误: 缺少参数${NC}"
    echo ""
    echo "用法: $0 <合约地址> <部署区块号>"
    echo ""
    echo "示例: $0 0x1234567890abcdef1234567890abcdef12345678 23500"
    echo ""
    exit 1
fi

CONTRACT_ADDRESS=$1
DEPLOYMENT_BLOCK=$2

echo -e "${BLUE}新合约信息:${NC}"
echo "  合约地址: $CONTRACT_ADDRESS"
echo "  部署区块: $DEPLOYMENT_BLOCK"
echo ""

# 确认
echo -e "${YELLOW}⚠️  警告: 此操作将:${NC}"
echo "  1. 更新合约地址"
echo "  2. 清空数据库中的所有事件数据"
echo "  3. 重新从新区块开始同步"
echo ""
read -p "确认继续? (yes/no): " confirm

if [ "$confirm" != "yes" ]; then
    echo -e "${RED}已取消${NC}"
    exit 0
fi

echo ""
echo "=================================="
echo "开始部署..."
echo "=================================="
echo ""

# 步骤 1: 更新环境变量
echo -e "${BLUE}[1/5] 更新环境变量...${NC}"
npx tsx scripts/update-contract-config.ts "$CONTRACT_ADDRESS" "$DEPLOYMENT_BLOCK"
echo -e "${GREEN}✓ 环境变量已更新${NC}"
echo ""

# 步骤 2: 清空数据库
echo -e "${BLUE}[2/5] 清空数据库...${NC}"
npx tsx scripts/clear-database.ts
echo -e "${GREEN}✓ 数据库已清空${NC}"
echo ""

# 步骤 3: 重新生成 Prisma 客户端
echo -e "${BLUE}[3/5] 重新生成 Prisma 客户端...${NC}"
npx prisma generate
echo -e "${GREEN}✓ Prisma 客户端已生成${NC}"
echo ""

# 步骤 4: 首次同步区块链数据
echo -e "${BLUE}[4/5] 首次同步区块链数据...${NC}"
npx tsx scripts/sync-blockchain-events.ts
echo -e "${GREEN}✓ 区块链数据已同步${NC}"
echo ""

# 步骤 5: 运行安全检查
echo -e "${BLUE}[5/5] 运行安全检查...${NC}"
./scripts/pre-deploy-check.sh || true
echo ""

echo "=================================="
echo -e "${GREEN}✅ 部署完成！${NC}"
echo "=================================="
echo ""
echo "下一步:"
echo "  1. 测试本地开发环境: npm run dev"
echo "  2. 提交代码: git add . && git commit -m 'chore: update contract'"
echo "  3. 部署到 Vercel: vercel --prod"
echo ""

