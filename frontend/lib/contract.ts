import type { Abi } from "viem";
import { getAddress, isAddress } from "viem";

export const heartLinkAbi = [
  {
    inputs: [
      { internalType: "bytes32", name: "publicHash", type: "bytes32" },
      { internalType: "uint256", name: "minTip", type: "uint256" }
    ],
    name: "setProfile",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function"
  },
  {
    inputs: [
      { internalType: "address", name: "liker", type: "address" },
      { internalType: "address", name: "target", type: "address" }
    ],
    name: "getRequiredTip",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [{ internalType: "address", name: "target", type: "address" }],
    name: "like",
    outputs: [],
    stateMutability: "payable",
    type: "function"
  },
  {
    inputs: [],
    name: "withdrawRewards",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function"
  },
  {
    inputs: [
      { internalType: "address", name: "to", type: "address" },
      { internalType: "string", name: "conversationId", type: "string" },
      { internalType: "string", name: "irysId", type: "string" }
    ],
    name: "pushMessage",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function"
  },
  {
    inputs: [{ internalType: "address", name: "", type: "address" }],
    name: "pendingRewards",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [{ internalType: "address", name: "", type: "address" }],
    name: "profiles",
    outputs: [
      { internalType: "bytes32", name: "publicDataHash", type: "bytes32" },
      { internalType: "uint256", name: "minTip", type: "uint256" }
    ],
    stateMutability: "view",
    type: "function"
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: "address", name: "user", type: "address" },
      { indexed: false, internalType: "bytes32", name: "publicHash", type: "bytes32" },
      { indexed: false, internalType: "uint256", name: "minTip", type: "uint256" }
    ],
    name: "ProfileUpdated",
    type: "event"
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: "address", name: "liker", type: "address" },
      { indexed: true, internalType: "address", name: "creator", type: "address" },
      { indexed: false, internalType: "uint256", name: "amount", type: "uint256" },
      { indexed: false, internalType: "uint256", name: "platformFee", type: "uint256" },
      { indexed: false, internalType: "uint256", name: "rewardShare", type: "uint256" }
    ],
    name: "LikePaid",
    type: "event"
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: "address", name: "userA", type: "address" },
      { indexed: true, internalType: "address", name: "userB", type: "address" },
      { indexed: false, internalType: "uint256", name: "latestAmount", type: "uint256" }
    ],
    name: "Matched",
    type: "event"
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: "address", name: "from", type: "address" },
      { indexed: true, internalType: "address", name: "to", type: "address" },
      { indexed: false, internalType: "string", name: "conversationId", type: "string" },
      { indexed: false, internalType: "string", name: "irysId", type: "string" }
    ],
    name: "MessagePointer",
    type: "event"
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: "address", name: "user", type: "address" },
      { indexed: false, internalType: "uint256", name: "amount", type: "uint256" }
    ],
    name: "RewardsWithdrawn",
    type: "event"
  }
] as const satisfies Abi;

export const heartLinkAddress = process.env.NEXT_PUBLIC_HEARTLINK_ADDRESS as `0x${string}` | undefined;

export function assertHeartLinkAddress(): `0x${string}` {
  if (!heartLinkAddress || heartLinkAddress === "0x0000000000000000000000000000000000000000") {
    throw new Error("未配置 HeartLinkLike 合约地址，请设置 NEXT_PUBLIC_HEARTLINK_ADDRESS");
  }

  // 验证地址格式
  if (!isAddress(heartLinkAddress)) {
    throw new Error(`无效的合约地址格式: ${heartLinkAddress}`);
  }

  // 返回校验和格式的地址
  return getAddress(heartLinkAddress) as `0x${string}`;
}

// 合约常量
export const CONTRACT_CONSTANTS = {
  BASE_MIN_TIP: "0.1", // 0.1 ETH
  BONUS_MIN_TIP: "0.2", // 0.2 ETH
  DAILY_FREE_LIKES: 50,
  PLATFORM_FEE_BPS: 2000, // 20%
  BPS_DENOMINATOR: 10000,
  WITHDRAW_THRESHOLD: "1.0" // 1 ETH
} as const;

// 合约交互辅助函数
export const contractHelpers = {
  /**
   * 检查合约地址是否已配置
   */
  isContractConfigured(): boolean {
    return heartLinkAddress !== undefined && heartLinkAddress !== "0x0000000000000000000000000000000000000000";
  },

  /**
   * 格式化 ETH 金额
   */
  formatEther(value: bigint): string {
    return (Number(value) / 1e18).toFixed(4);
  },

  /**
   * 解析 ETH 金额
   */
  parseEther(value: string): bigint {
    return BigInt(Math.floor(parseFloat(value) * 1e18));
  },

  /**
   * 计算平台费用
   */
  calculatePlatformFee(amount: bigint): bigint {
    return (amount * BigInt(CONTRACT_CONSTANTS.PLATFORM_FEE_BPS)) / BigInt(CONTRACT_CONSTANTS.BPS_DENOMINATOR);
  },

  /**
   * 计算奖励份额
   */
  calculateRewardShare(amount: bigint): bigint {
    const platformFee = this.calculatePlatformFee(amount);
    return amount - platformFee;
  },

  /**
   * 生成对话 ID
   */
  generateConversationId(userA: string, userB: string): string {
    const addresses = [userA.toLowerCase(), userB.toLowerCase()].sort();
    return `${addresses[0]}-${addresses[1]}`;
  },

  /**
   * 生成消息 ID
   */
  generateMessageId(content: string, timestamp: number): string {
    return `msg-${timestamp}-${content.slice(0, 10)}`;
  },

  /**
   * 生成资料数据哈希
   */
  generateProfileHash(profileData: any): string {
    const dataString = JSON.stringify(profileData);
    // 简单的哈希函数，实际应用中应该使用更安全的哈希
    let hash = 0;
    for (let i = 0; i < dataString.length; i++) {
      const char = dataString.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return `0x${Math.abs(hash).toString(16).padStart(64, '0')}`;
  }
};
