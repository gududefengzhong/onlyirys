import { decodeEventLog, Hex, zeroAddress } from "viem";
import { heartLinkAbi } from "./contract";

export interface ProfileEvent {
  user: `0x${string}`;
  publicHash: Hex;
  minTip: bigint;
  blockNumber: bigint;
  transactionHash: Hex;
}

export interface LikeEvent {
  liker: `0x${string}`;
  target: `0x${string}`;
  amount: bigint;
  blockNumber: bigint;
  transactionHash: Hex;
}

export interface MatchEvent {
  user1: `0x${string}`;
  user2: `0x${string}`;
  blockNumber: bigint;
  transactionHash: Hex;
}

export function parseProfileLogs(logs: Array<{ data: Hex; topics: readonly Hex[]; address: `0x${string}`; blockNumber: bigint; transactionHash: Hex }>): ProfileEvent[] {
  const result: ProfileEvent[] = [];

  for (const log of logs) {
    try {
      const decoded = decodeEventLog({
        abi: heartLinkAbi,
        data: log.data,
        topics: log.topics as [`0x${string}`, ...`0x${string}`[]],
        eventName: "ProfileUpdated"
      });

      if (!decoded.args || decoded.eventName !== "ProfileUpdated") continue;

      const user = (decoded.args.user ?? zeroAddress) as `0x${string}`;
      const publicHash = decoded.args.publicHash as Hex;
      const minTip = decoded.args.minTip as bigint;

      result.push({
        user,
        publicHash,
        minTip,
        blockNumber: log.blockNumber,
        transactionHash: log.transactionHash
      });
    } catch (error) {
      console.warn("[iSwipe] 解析 ProfileUpdated 日志失败", error);
    }
  }

  return result;
}

export function parseLikeLogs(logs: Array<{ data: Hex; topics: readonly Hex[]; address: `0x${string}`; blockNumber: bigint; transactionHash: Hex }>): LikeEvent[] {
  const result: LikeEvent[] = [];

  for (const log of logs) {
    try {
      const decoded = decodeEventLog({
        abi: heartLinkAbi,
        data: log.data,
        topics: log.topics as [`0x${string}`, ...`0x${string}`[]],
        eventName: "LikePaid"
      });

      if (!decoded.args || decoded.eventName !== "LikePaid") continue;

      const liker = (decoded.args.liker ?? zeroAddress) as `0x${string}`;
      const target = (decoded.args.creator ?? zeroAddress) as `0x${string}`;
      const amount = decoded.args.amount as bigint;

      result.push({
        liker,
        target,
        amount,
        blockNumber: log.blockNumber,
        transactionHash: log.transactionHash
      });
    } catch (error) {
      console.warn("[iSwipe] 解析 LikeSent 日志失败", error);
    }
  }

  return result;
}

export function parseMatchLogs(logs: Array<{ data: Hex; topics: readonly Hex[]; address: `0x${string}`; blockNumber: bigint; transactionHash: Hex }>): MatchEvent[] {
  const result: MatchEvent[] = [];

  for (const log of logs) {
    try {
      const decoded = decodeEventLog({
        abi: heartLinkAbi,
        data: log.data,
        topics: log.topics as [`0x${string}`, ...`0x${string}`[]],
        eventName: "Matched"
      });

      if (!decoded.args || decoded.eventName !== "Matched") continue;

      const user1 = (decoded.args.userA ?? zeroAddress) as `0x${string}`;
      const user2 = (decoded.args.userB ?? zeroAddress) as `0x${string}`;

      result.push({
        user1,
        user2,
        blockNumber: log.blockNumber,
        transactionHash: log.transactionHash
      });
    } catch (error) {
      console.warn("[iSwipe] 解析 Matched 日志失败", error);
    }
  }

  return result;
}
