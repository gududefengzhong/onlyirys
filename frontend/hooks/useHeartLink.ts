'use client';

import { useCallback } from "react";
import { useAccount } from "wagmi";
import type { Hex } from "viem";
import { parseEther } from "viem";
import { writeContract, waitForTransactionReceipt, readContract } from "wagmi/actions";
import { wagmiConfig } from "../lib/wallet";
import { heartLinkAbi, assertHeartLinkAddress } from "../lib/contract";

interface SetProfileParams {
  publicHash: Hex;
  minTip: string;
}

interface SetProfileResult {
  success: boolean;
  message: string;
  txHash: string | null;
  error?: string;
}

interface LikeParams {
  target: `0x${string}`;
  overrideAmount?: string;
}

interface PushMessageParams {
  to: `0x${string}`;
  conversationId: string;
  irysId: string; // Irys 交易 ID
}

export function useHeartLink() {
  const { isConnected, address } = useAccount();

  const setProfile = useCallback(
    async ({ publicHash, minTip }: SetProfileParams) => {
      console.log('[useHeartLink] setProfile 调用参数:', { publicHash, minTip });

      try {
        // assertHeartLinkAddress 已经返回校验和格式的地址
        const contractAddress = assertHeartLinkAddress();
        if (!address) throw new Error("未连接钱包");
        if (!minTip) throw new Error("minTip 参数不能为空");

        console.log('[useHeartLink] 开始调用合约 setProfile...');

        const parsedMinTip = parseEther(minTip.toString());

        // 使用 wagmi 的 writeContract 进行真实的合约交互
        console.log('[useHeartLink] 合约参数:', {
          contractAddress,
          publicHash,
          minTip,
          parsedMinTip,
          address
        });

        const hash = await writeContract(wagmiConfig, {
          address: contractAddress,
          abi: heartLinkAbi,
          functionName: "setProfile",
          args: [publicHash, parsedMinTip],
          chainId: 1270 // Irys Testnet
        });

        console.log('[useHeartLink] 交易已发送，哈希:', hash);

        // 等待交易确认
        const receipt = await waitForTransactionReceipt(wagmiConfig, {
          hash
        });

        console.log('[useHeartLink] 交易已确认:', receipt);

        return {
          success: true,
          message: '资料已成功注册到合约',
          txHash: hash
        };
      } catch (error) {
        console.error('[useHeartLink] setProfile 失败:', error);

        // 详细的错误信息
        let errorMessage = '合约注册失败';
        if (error instanceof Error) {
          console.error('[useHeartLink] 错误详情:', {
            name: error.name,
            message: error.message,
            stack: error.stack
          });

          if (error.message.includes('User rejected')) {
            errorMessage = '用户取消了交易签名';
          } else if (error.message.includes('insufficient funds')) {
            errorMessage = '余额不足，请确保有足够的 ETH 支付 gas 费';
          } else if (error.message.includes('network')) {
            errorMessage = '网络连接问题，请检查网络设置';
          } else {
            errorMessage = `合约调用失败: ${error.message}`;
          }
        }

        return {
          success: false,
          message: `资料已保存到 Irys，但${errorMessage}`,
          txHash: null,
          error: errorMessage
        };
      }
    },
    [address]
  );

  const fetchRequiredTip = useCallback(
    async (target: `0x${string}`) => {
      const contractAddress = assertHeartLinkAddress();
      if (!address) throw new Error("未连接钱包");

      return (await readContract(wagmiConfig, {
        address: contractAddress,
        abi: heartLinkAbi,
        functionName: "getRequiredTip",
        args: [address, target]
      })) as bigint;
    },
    [address]
  );

  const like = useCallback(
    async ({ target, overrideAmount }: LikeParams) => {
      console.log('[useHeartLink] like 调用参数:', { target, overrideAmount });

      try {
        // assertHeartLinkAddress 已经返回校验和格式的地址
        const contractAddress = assertHeartLinkAddress();
        if (!address) throw new Error("未连接钱包");

        // 获取所需的打赏金额
        let tipAmount: bigint;
        if (overrideAmount) {
          tipAmount = parseEther(overrideAmount);
        } else {
          tipAmount = await fetchRequiredTip(target);
        }

        console.log('[useHeartLink] 开始调用合约 like...');
        console.log('[useHeartLink] 合约参数:', {
          contractAddress,
          target,
          tipAmount: tipAmount.toString(),
          address
        });

        const hash = await writeContract(wagmiConfig, {
          address: contractAddress,
          abi: heartLinkAbi,
          functionName: "like",
          args: [target],
          value: tipAmount,
          chainId: 1270 // Irys Testnet
        });

        console.log('[useHeartLink] 点赞交易已发送，哈希:', hash);

        // 等待交易确认
        const receipt = await waitForTransactionReceipt(wagmiConfig, {
          hash
        });

        console.log('[useHeartLink] 点赞交易已确认:', receipt);

        return {
          success: true,
          message: '点赞成功',
          txHash: hash
        };
      } catch (error) {
        console.error('[useHeartLink] like 失败:', error);

        let errorMessage = '点赞失败';
        if (error instanceof Error) {
          errorMessage = `点赞失败: ${error.message}`;
        }

        return {
          success: false,
          message: errorMessage,
          txHash: null,
          error: errorMessage
        };
      }
    },
    [address, fetchRequiredTip]
  );

  const withdraw = useCallback(async () => {
    console.log('[useHeartLink] withdraw 调用');

    try {
      // assertHeartLinkAddress 已经返回校验和格式的地址
      const contractAddress = assertHeartLinkAddress();
      if (!address) throw new Error("未连接钱包");

      console.log('[useHeartLink] 开始调用合约 withdrawRewards...');
      console.log('[useHeartLink] 合约参数:', {
        contractAddress,
        address
      });

      const hash = await writeContract(wagmiConfig, {
        address: contractAddress,
        abi: heartLinkAbi,
        functionName: "withdrawRewards",
        chainId: 1270 // Irys Testnet
      });

      console.log('[useHeartLink] 提现交易已发送，哈希:', hash);

      // 等待交易确认
      const receipt = await waitForTransactionReceipt(wagmiConfig, {
        hash
      });

      console.log('[useHeartLink] 提现交易已确认:', receipt);

      return {
        success: true,
        message: '提现成功',
        txHash: hash
      };
    } catch (error) {
      console.error('[useHeartLink] withdraw 失败:', error);

      let errorMessage = '提现失败';
      if (error instanceof Error) {
        errorMessage = `提现失败: ${error.message}`;
      }

      return {
        success: false,
        message: errorMessage,
        txHash: null,
        error: errorMessage
      };
    }
  }, [address]);

  const fetchPendingRewards = useCallback(async (user: `0x${string}`) => {
    const contractAddress = assertHeartLinkAddress();
    return (await readContract(wagmiConfig, {
      address: contractAddress,
      abi: heartLinkAbi,
      functionName: "pendingRewards",
      args: [user]
    })) as bigint;
  }, []);

  const pushMessage = useCallback(
    async ({ to, conversationId, irysId }: PushMessageParams): Promise<string> => {
      try {
        // assertHeartLinkAddress 已经返回校验和格式的地址
        const contractAddress = assertHeartLinkAddress();
        if (!address) throw new Error("未连接钱包");

        console.log('[useHeartLink] 开始调用合约 pushMessage...');
        console.log('[useHeartLink] 合约参数:', {
          contractAddress,
          to,
          conversationId,
          irysId,
          address
        });

        // 直接使用字符串参数 - 一个ID统一天下！
        const hash = await writeContract(wagmiConfig, {
          address: contractAddress,
          abi: heartLinkAbi,
          functionName: "pushMessage",
          args: [to, conversationId, irysId],
          chainId: 1270 // Irys Testnet
        });

        console.log('[useHeartLink] 消息指针交易已发送，哈希:', hash);

        // 等待交易确认
        const receipt = await waitForTransactionReceipt(wagmiConfig, {
          hash
        });

        console.log('[useHeartLink] 消息指针交易已确认:', receipt);
        return hash;

      } catch (error) {
        console.error('[useHeartLink] pushMessage 失败:', error);
        const errorMessage = error instanceof Error ? error.message : '发送消息指针失败';
        throw new Error(errorMessage);
      }
    },
    [address]
  );

  return {
    isConnected,
    address,
    setProfile,
    like,
    fetchRequiredTip,
    withdraw,
    fetchPendingRewards,
    pushMessage
  };
}
