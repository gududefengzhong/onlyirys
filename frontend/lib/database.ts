import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

// 导出类型
export type { User, UserImage } from '@prisma/client';
export type { ContractStatus as PrismaContractStatus } from '@prisma/client';

// 合约状态枚举
export const ContractStatus = {
  PENDING: 'PENDING',
  PROCESSING: 'PROCESSING',
  SUCCESS: 'SUCCESS',
  FAILED: 'FAILED',
  RETRY: 'RETRY'
} as const;

export type ContractStatusType = typeof ContractStatus[keyof typeof ContractStatus];
