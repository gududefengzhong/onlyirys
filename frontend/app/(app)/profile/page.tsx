'use client';

import { useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { ProfileForm } from "../../../components/profile-form";
import { ProfileCard } from "../../../components/profile-card";
import { useHeartLink } from "../../../hooks/useHeartLink";
import { ProfileManager } from "../../../lib/profile-manager";
import { LoadingOverlay } from "../../../components/ui";

export default function ProfilePage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { address, isConnected } = useHeartLink();

  const isEditMode = searchParams.get('edit') === 'true';
  const [hasProfile, setHasProfile] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // 检查用户是否已有资料
  useEffect(() => {
    if (!isConnected || !address) {
      setIsLoading(false);
      setHasProfile(false);
      return;
    }

    checkExistingProfile();
  }, [address, isConnected]);

  const checkExistingProfile = async () => {
    if (!address) return;

    try {
      setIsLoading(true);
      const profileManager = new ProfileManager(address);
      const profile = await profileManager.getProfile();
      setHasProfile(!!profile);
    } catch (error) {
      console.error('[ProfilePage] Failed to check profile:', error);
      setHasProfile(false);
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = () => {
    router.push('/profile?edit=true');
  };

  const handleEditComplete = (isNewProfile = false) => {
    // Refresh profile status after editing
    checkExistingProfile();

    // Navigate to profile view page after creation or editing
    router.push('/profile/view');
  };

  if (isLoading) {
    return (
      <div className="flex flex-col gap-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-white mb-2 flex items-center justify-center gap-3">
            <span className="text-5xl">👤</span>
            My Profile
          </h1>
          <p className="text-white/70 text-lg">Manage your profile, set your price, and view your stats</p>
        </div>
        <LoadingOverlay isVisible={true} message="Checking your profile..." />
      </div>
    );
  }

  // 如果用户未连接钱包
  if (!isConnected) {
    return (
      <div className="flex flex-col gap-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-white mb-2 flex items-center justify-center gap-3">
            <span className="text-5xl">👤</span>
            My Profile
          </h1>
          <p className="text-white/70 text-lg">Connect your wallet to view your profile</p>
        </div>
        <div className="max-w-2xl mx-auto w-full text-center">
          <div className="bg-white/5 backdrop-blur-sm rounded-2xl p-8 border border-white/10">
            <p className="text-white/60 mb-4">Please connect your wallet to continue</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      {/* Page Title */}
      <div className="text-center">
        <h1 className="text-4xl font-bold text-white mb-2 flex items-center justify-center gap-3">
          <span className="text-5xl">👤</span>
          My Profile
        </h1>
        <p className="text-white/70 text-lg">
          {hasProfile && !isEditMode
            ? 'Manage your profile, set your price, and view your stats'
            : 'Create your profile to start your dating journey'
          }
        </p>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto w-full">
        {hasProfile && !isEditMode ? (
          <ProfileCard onEdit={handleEdit} />
        ) : (
          <ProfileForm
            isEditMode={isEditMode}
            onComplete={handleEditComplete}
          />
        )}
      </div>
    </div>
  );
}
