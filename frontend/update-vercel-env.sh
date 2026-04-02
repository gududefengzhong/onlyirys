#!/bin/bash

# 更新 Vercel 环境变量

echo "🔧 更新 Vercel 生产环境变量..."

# NEXT_PUBLIC_HEARTLINK_ADDRESS
echo "📝 设置 NEXT_PUBLIC_HEARTLINK_ADDRESS..."
printf "0xe6721569E34b53DD258E4ccA12A61C3388AA1b05\n" | vercel env add NEXT_PUBLIC_HEARTLINK_ADDRESS production

# IRYS_LIKE_FROM_BLOCK
echo "📝 设置 IRYS_LIKE_FROM_BLOCK..."
printf "32970\n" | vercel env add IRYS_LIKE_FROM_BLOCK production

# IRYS_PROFILE_FROM_BLOCK
echo "📝 设置 IRYS_PROFILE_FROM_BLOCK..."
printf "32970\n" | vercel env add IRYS_PROFILE_FROM_BLOCK production

# IRYS_MATCH_FROM_BLOCK
echo "📝 设置 IRYS_MATCH_FROM_BLOCK..."
printf "32970\n" | vercel env add IRYS_MATCH_FROM_BLOCK production

echo "✅ 环境变量更新完成！"

