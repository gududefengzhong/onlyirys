'use client';

import { useEffect, useState, useCallback } from "react";
import { formatEther } from "viem";
import { toast } from "sonner";
import { PiggyBank, RefreshCw } from "lucide-react";
import { useHeartLink } from "../hooks/useHeartLink";
import { Card, CardHeader, Button, LoadingState, ErrorState } from "./ui";

// Remove withdrawal threshold limit, can withdraw if amount > 0
const WITHDRAW_THRESHOLD = BigInt(0);

export function RewardPanel() {
  const { address, fetchPendingRewards, withdraw } = useHeartLink();
  const [pending, setPending] = useState<bigint>(BigInt(0));
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadRewards = useCallback(async () => {
    if (!address) {
      setPending(BigInt(0));
      setError(null);
      return;
    }

    try {
      setFetchLoading(true);
      setError(null);
      const value = await fetchPendingRewards(address);
      setPending(value);
    } catch (error) {
      console.warn("[OnlyIrys] Failed to fetch pending rewards", error);
      const errorMessage = error instanceof Error ? error.message : "Failed to fetch rewards";
      setError(errorMessage);
      setPending(BigInt(0));
    } finally {
      setFetchLoading(false);
    }
  }, [address, fetchPendingRewards]);

  useEffect(() => {
    loadRewards();
    const timer = setInterval(loadRewards, 15_000);
    return () => clearInterval(timer);
  }, [loadRewards]);

  const canWithdraw = pending >= WITHDRAW_THRESHOLD;
  const formatted = formatEther(pending);

  const handleWithdraw = async () => {
    setLoading(true);

    try {
      await withdraw();
      toast.success("Rewards sent to wallet");
      setPending(BigInt(0));
    } catch (error) {
      console.error('Withdraw error:', error);

      // Check if it's a "no rewards" error
      const errorMessage = error instanceof Error ? error.message : String(error);
      if (errorMessage.includes('no rewards')) {
        toast.error("No rewards available", {
          description: "Currently no withdrawable reward amount"
        });
      } else if (errorMessage.includes('below threshold')) {
        toast.error("Insufficient reward amount", {
          description: "Need to reach minimum withdrawal amount"
        });
      } else {
        toast.error("Withdrawal failed", {
          description: errorMessage || "Please try again later"
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const renderContent = () => {
    if (error) {
      return (
        <ErrorState
          variant="inline"
          message={error}
          onRetry={loadRewards}
        />
      );
    }

    if (fetchLoading && pending === BigInt(0)) {
      return <LoadingState message="Fetching reward info..." size="sm" />;
    }

    return (
      <>
        <div className="mt-6 rounded-2xl border border-white/10 bg-black/30 p-4">
          <p className="text-xs uppercase tracking-wide text-primary-200">Pending Amount</p>
          <p className="mt-2 text-2xl font-semibold text-white">{Number(formatted).toFixed(4)} IRYS</p>
          <p className="mt-1 text-xs text-white/50">Can withdraw if you have rewards.</p>
        </div>

        <Button
          onClick={handleWithdraw}
          disabled={!canWithdraw}
          loading={loading}
          className="mt-5 w-full"
        >
          Claim Rewards
        </Button>
      </>
    );
  };

  return (
    <Card className="text-sm text-white/70">
      <CardHeader
        title="Reward Pool"
        description="80% of like payments accumulate here, withdraw anytime you have rewards."
        icon={<PiggyBank className="h-7 w-7" />}
        action={
          <Button
            variant="ghost"
            size="sm"
            onClick={loadRewards}
            loading={fetchLoading}
            icon={<RefreshCw className="h-4 w-4" />}
          >
            Refresh
          </Button>
        }
      />
      {renderContent()}
    </Card>
  );
}
