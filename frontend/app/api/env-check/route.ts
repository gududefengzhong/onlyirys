import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    NEXT_PUBLIC_WALLETCONNECT_ID: process.env.NEXT_PUBLIC_WALLETCONNECT_ID || 'NOT_SET',
    NEXT_PUBLIC_HEARTLINK_ADDRESS: process.env.NEXT_PUBLIC_HEARTLINK_ADDRESS || 'NOT_SET',
    NEXT_PUBLIC_IRYS_RPC_URL: process.env.NEXT_PUBLIC_IRYS_RPC_URL || 'NOT_SET',
    NODE_ENV: process.env.NODE_ENV,
  });
}

