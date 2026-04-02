#!/bin/bash

# 部署前安全检查脚本
# 用于检查是否有敏感信息泄漏

echo "🔍 开始部署前安全检查..."
echo ""

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 错误计数
ERRORS=0
WARNINGS=0

# 检查 1: .env.local 是否在 .gitignore 中
echo "📋 检查 1: .env.local 是否在 .gitignore 中..."
if grep -q "\.env\.local" .gitignore 2>/dev/null || grep -q "\.env\*\.local" .gitignore 2>/dev/null; then
    echo -e "${GREEN}✓ .env.local 已在 .gitignore 中${NC}"
else
    echo -e "${RED}✗ .env.local 未在 .gitignore 中！${NC}"
    ERRORS=$((ERRORS + 1))
fi
echo ""

# 检查 2: .env.local 是否被 git 追踪
echo "📋 检查 2: .env.local 是否被 git 追踪..."
if git ls-files --error-unmatch .env.local 2>/dev/null; then
    echo -e "${RED}✗ .env.local 被 git 追踪！请立即移除！${NC}"
    echo -e "${YELLOW}  运行: git rm --cached .env.local${NC}"
    ERRORS=$((ERRORS + 1))
else
    echo -e "${GREEN}✓ .env.local 未被 git 追踪${NC}"
fi
echo ""

# 检查 3: 代码中是否有硬编码的私钥
echo "📋 检查 3: 检查代码中是否有硬编码的私钥..."
if grep -r "IRYS_PRIVATE_KEY.*=.*[0-9a-fA-F]\{64\}" --include="*.ts" --include="*.tsx" --include="*.js" --include="*.jsx" . 2>/dev/null | grep -v "node_modules" | grep -v ".env"; then
    echo -e "${RED}✗ 发现硬编码的私钥！${NC}"
    ERRORS=$((ERRORS + 1))
else
    echo -e "${GREEN}✓ 未发现硬编码的私钥${NC}"
fi
echo ""

# 检查 4: 代码中是否有硬编码的数据库密码
echo "📋 检查 4: 检查代码中是否有硬编码的数据库密码..."
if grep -r "DATABASE_URL.*=.*postgres://" --include="*.ts" --include="*.tsx" --include="*.js" --include="*.jsx" . 2>/dev/null | grep -v "node_modules" | grep -v ".env" | grep -v ".env.example"; then
    echo -e "${RED}✗ 发现硬编码的数据库密码！${NC}"
    ERRORS=$((ERRORS + 1))
else
    echo -e "${GREEN}✓ 未发现硬编码的数据库密码${NC}"
fi
echo ""

# 检查 5: git 历史中是否有敏感文件
echo "📋 检查 5: 检查 git 历史中是否有 .env.local..."
if git log --all --full-history -- .env.local 2>/dev/null | grep -q "commit"; then
    echo -e "${YELLOW}⚠ .env.local 曾经被提交过！${NC}"
    echo -e "${YELLOW}  建议: 使用 git filter-branch 或 BFG Repo-Cleaner 清理历史${NC}"
    WARNINGS=$((WARNINGS + 1))
else
    echo -e "${GREEN}✓ .env.local 未在 git 历史中${NC}"
fi
echo ""

# 检查 6: 是否有 console.log
echo "📋 检查 6: 检查代码中是否有 console.log..."
CONSOLE_LOGS=$(grep -r "console\.log" --include="*.ts" --include="*.tsx" --include="*.js" --include="*.jsx" app/ lib/ 2>/dev/null | grep -v "node_modules" | wc -l)
if [ "$CONSOLE_LOGS" -gt 0 ]; then
    echo -e "${YELLOW}⚠ 发现 $CONSOLE_LOGS 个 console.log${NC}"
    echo -e "${YELLOW}  建议在生产环境前移除调试日志${NC}"
    WARNINGS=$((WARNINGS + 1))
else
    echo -e "${GREEN}✓ 未发现 console.log${NC}"
fi
echo ""

# 检查 7: package.json 中是否有必要的依赖
echo "📋 检查 7: 检查必要的依赖..."
if grep -q "@prisma/client" package.json && grep -q "prisma" package.json; then
    echo -e "${GREEN}✓ Prisma 依赖已安装${NC}"
else
    echo -e "${RED}✗ 缺少 Prisma 依赖！${NC}"
    ERRORS=$((ERRORS + 1))
fi
echo ""

# 检查 8: .env.example 是否存在
echo "📋 检查 8: 检查 .env.example 是否存在..."
if [ -f ".env.example" ]; then
    echo -e "${GREEN}✓ .env.example 存在${NC}"
else
    echo -e "${YELLOW}⚠ .env.example 不存在${NC}"
    echo -e "${YELLOW}  建议创建 .env.example 作为模板${NC}"
    WARNINGS=$((WARNINGS + 1))
fi
echo ""

# 检查 9: vercel.json 是否存在
echo "📋 检查 9: 检查 vercel.json 是否存在..."
if [ -f "vercel.json" ]; then
    echo -e "${GREEN}✓ vercel.json 存在${NC}"
else
    echo -e "${YELLOW}⚠ vercel.json 不存在${NC}"
    echo -e "${YELLOW}  建议创建 vercel.json 配置文件${NC}"
    WARNINGS=$((WARNINGS + 1))
fi
echo ""

# 检查 10: node_modules 是否在 .gitignore 中
echo "📋 检查 10: 检查 node_modules 是否在 .gitignore 中..."
if grep -q "node_modules" .gitignore 2>/dev/null; then
    echo -e "${GREEN}✓ node_modules 已在 .gitignore 中${NC}"
else
    echo -e "${RED}✗ node_modules 未在 .gitignore 中！${NC}"
    ERRORS=$((ERRORS + 1))
fi
echo ""

# 总结
echo "=================================="
echo "📊 检查完成！"
echo "=================================="
echo -e "错误: ${RED}$ERRORS${NC}"
echo -e "警告: ${YELLOW}$WARNINGS${NC}"
echo ""

if [ $ERRORS -gt 0 ]; then
    echo -e "${RED}❌ 发现 $ERRORS 个错误，请修复后再部署！${NC}"
    exit 1
elif [ $WARNINGS -gt 0 ]; then
    echo -e "${YELLOW}⚠️  发现 $WARNINGS 个警告，建议修复后再部署${NC}"
    echo -e "${YELLOW}是否继续部署？(y/n)${NC}"
    read -r response
    if [[ "$response" =~ ^([yY][eE][sS]|[yY])$ ]]; then
        echo -e "${GREEN}✓ 继续部署...${NC}"
        exit 0
    else
        echo -e "${RED}✗ 取消部署${NC}"
        exit 1
    fi
else
    echo -e "${GREEN}✅ 所有检查通过，可以安全部署！${NC}"
    exit 0
fi

