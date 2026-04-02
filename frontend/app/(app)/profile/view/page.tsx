'use client';

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useHeartLink } from "../../../../hooks/useHeartLink";
import { Edit, Eye } from "lucide-react";
import Link from "next/link";
import { Card, CardHeader, Button, LoadingState, EmptyState } from "../../../../components/ui";
import { ProfileData as IrysProfileData } from "../../../../lib/profile-manager";
import { MatchList } from "../../../../components/match-list";
import { LikeHistory } from "../../../../components/like-history";
import { RewardPanel } from "../../../../components/reward-panel";
import { PersonalStats } from "../../../../components/personal-stats";
import { generateConversationId } from "../../../../lib/chat";

interface ProfileData {
  displayName: string;
  tagline: string;
  bio: string;
  photos: string[];
  minTip: string;
  publicHash: string;
  lastUpdated: number;
  // Personal info fields
  gender?: string;
  age?: number;
  occupation?: string;
  education?: string;
}

export default function ProfileViewPage() {
  const { address, isConnected } = useHeartLink();
  const router = useRouter();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const handleEditProfile = () => {
    if (profile) {
      // Save current profile data to sessionStorage, including profileId and personal info
      const editData = {
        displayName: profile.displayName,
        tagline: profile.tagline,
        bio: profile.bio,
        minTip: profile.minTip,
        photos: profile.photos,
        profileId: profile.publicHash,  // Use publicHash as profileId
        // Personal info fields
        gender: profile.gender,
        age: profile.age,
        occupation: profile.occupation,
        education: profile.education
      };

      sessionStorage.setItem('iswipe_edit_profile', JSON.stringify(editData));
      console.log('[ProfileView] Saved edit data to sessionStorage:', editData);

      // Navigate to edit page
      router.push('/profile?edit=true');
    }
  };

  // 处理开始聊天
  const handleStartChat = (otherUser: `0x${string}`) => {
    if (!address) return;

    const conversationId = generateConversationId(address, otherUser);
    router.push(`/chat/${conversationId}`);
  };

  const fetchProfile = async () => {
    if (!address) return;

    try {
      setLoading(true);
      setError(null);

      console.log(`[ProfileView] Getting user profile: ${address}`);

      // Use optimized API to get user profile, directly from database for better performance
      const response = await fetch(`/api/user-profile?user=${address}`, {
        next: { revalidate: 30 } // 30 seconds cache
      });

      console.log(`[ProfileView] API response status: ${response.status}`);

      if (response.ok) {
        const result = await response.json();
        console.log(`[ProfileView] API 响应数据:`, result);

        if (result.data) {
          const profileData = result.data as IrysProfileData;

          // 使用新API返回的photos字段，避免重复构造URL
          const photos = result.photos || [];

          setProfile({
            displayName: profileData.displayName || "未设置",
            tagline: profileData.tagline || "未设置",
            bio: profileData.bio || "Not set",
            photos,
            minTip: profileData.minTip || "0.10",
            publicHash: result.profileId,
            lastUpdated: profileData.updatedAt || Date.now(),
            // Personal info fields
            gender: profileData.gender,
            age: typeof profileData.age === 'string' ? parseInt(profileData.age) : profileData.age,
            occupation: profileData.occupation,
            education: profileData.education
          });
          return;
        }
      }

      // If API fails, show error (no longer using local storage)
      console.log(`[ProfileView] API failed, unable to get user profile`);

      // If everything fails, show error
      setError("No profile found");
    } catch (err) {
      console.error(`[ProfileView] Failed to get profile:`, err);
      setError(err instanceof Error ? err.message : "Failed to get profile");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isConnected) {
      fetchProfile();
    } else {
      setLoading(false);
    }
  }, [address, isConnected]);

  // Remove edit functionality, only for display

  if (!isConnected) {
    return (
      <div className="flex flex-col gap-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-white mb-2 flex items-center justify-center gap-3">
            <span className="text-5xl">👤</span>
            My Profile
          </h1>
          <p className="text-white/70 text-lg">View and manage your personal profile</p>
        </div>

        <EmptyState
          icon={<Eye className="h-10 w-10" />}
          title="Please Connect Wallet"
          description="Connect your wallet to view and edit your profile"
        />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex flex-col gap-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-white mb-2 flex items-center justify-center gap-3">
            <span className="text-5xl">👤</span>
            My Profile
          </h1>
          <p className="text-white/70 text-lg">View and manage your personal profile</p>
        </div>

        <LoadingState message="Loading your profile..." />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="flex flex-col gap-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-white mb-2 flex items-center justify-center gap-3">
            <span className="text-5xl">👤</span>
            My Profile
          </h1>
          <p className="text-white/70 text-lg">View and manage your personal profile</p>
        </div>

        <EmptyState
          icon={<Eye className="h-10 w-10" />}
          title="No Profile Found"
          description="You haven't created a profile yet. Click the button below to get started"
          action={
            <Link href="/profile">
              <Button>
                <Edit className="h-4 w-4 mr-2" />
                Create Profile
              </Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-violet-900">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        {/* Page Title */}
        <div className="text-center mb-8">
          <h1 className="text-5xl font-bold text-white mb-3 flex items-center justify-center gap-4">
            <span className="text-6xl">👤</span>
            My Profile Center
          </h1>
          <p className="text-white/70 text-xl">View your profile, like history, and match records</p>
        </div>

        {/* Main Content - Responsive Layout */}
        <div className="grid gap-8 xl:grid-cols-[2fr,1fr] lg:grid-cols-1">
          {/* Left: Profile */}
          <div className="space-y-8">
            <Card>
        <CardHeader
          title="My Profile"
          description="Your public profile information"
          icon={<Eye className="h-8 w-8" />}
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={handleEditProfile}
            >
              <Edit className="h-4 w-4 mr-2" />
              Edit Profile
            </Button>
          }
        />

        <div className="space-y-6">
          {/* Basic Information */}
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="text-xs uppercase tracking-wide text-primary-200">Display Name</label>
              <p className="mt-1 text-white">{profile.displayName}</p>
            </div>
            <div>
              <label className="text-xs uppercase tracking-wide text-primary-200">Tagline</label>
              <p className="mt-1 text-white">{profile.tagline}</p>
            </div>
          </div>

          {/* Personal Information */}
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="text-xs uppercase tracking-wide text-primary-200">Gender</label>
              <p className="mt-1 text-white">
                {profile.gender ?
                  (profile.gender === 'male' ? 'Male' :
                   profile.gender === 'female' ? 'Female' :
                   profile.gender === 'other' ? 'Other' :
                   profile.gender === 'prefer_not_to_say' ? 'Prefer not to say' :
                   profile.gender) : 'Not set'}
              </p>
            </div>
            <div>
              <label className="text-xs uppercase tracking-wide text-primary-200">Age</label>
              <p className="mt-1 text-white">{profile.age ? `${profile.age} years old` : 'Not set'}</p>
            </div>
            <div>
              <label className="text-xs uppercase tracking-wide text-primary-200">Occupation</label>
              <p className="mt-1 text-white">{profile.occupation || 'Not set'}</p>
            </div>
            <div>
              <label className="text-xs uppercase tracking-wide text-primary-200">Education</label>
              <p className="mt-1 text-white">
                {profile.education ?
                  (profile.education === 'high_school' ? 'High School or below' :
                   profile.education === 'college' ? 'College' :
                   profile.education === 'bachelor' ? 'Bachelor' :
                   profile.education === 'master' ? 'Master' :
                   profile.education === 'phd' ? 'PhD' :
                   profile.education === 'other' ? 'Other' :
                   profile.education) : 'Not set'}
              </p>
            </div>
          </div>

          {/* Bio */}
          <div>
            <label className="text-xs uppercase tracking-wide text-primary-200">Bio</label>
            <p className="mt-1 text-white whitespace-pre-wrap">{profile.bio}</p>
          </div>

          {/* Photos */}
          <div>
            <label className="text-xs uppercase tracking-wide text-primary-200 mb-4 block">
              Photos ({profile.photos.length})
            </label>

            {profile.photos.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-3">
                {profile.photos.map((photo, index) => (
                  <div key={index}>
                    <img
                      src={photo}
                      alt={`Photo ${index + 1}`}
                      className="w-full h-48 object-cover rounded-lg"
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 border-2 border-dashed border-white/20 rounded-lg">
                <Eye className="h-8 w-8 text-white/40 mx-auto mb-2" />
                <p className="text-white/60">No photos</p>
                <p className="text-xs text-white/40 mt-1">Add photos in "Create Profile" page</p>
              </div>
            )}
          </div>

          {/* Technical Information */}
          <div className="grid gap-4 md:grid-cols-2 pt-4 border-t border-white/10">
            <div>
              <label className="text-xs uppercase tracking-wide text-primary-200">Like Price</label>
              <p className="mt-1 text-white">
                {profile.minTip} IRYS
              </p>
            </div>
            <div>
              <label className="text-xs uppercase tracking-wide text-primary-200">Last Updated</label>
              <p className="mt-1 text-white">{new Date(profile.lastUpdated).toLocaleString()}</p>
            </div>
          </div>

          <div>
            <label className="text-xs uppercase tracking-wide text-primary-200">Profile Hash</label>
            <p className="mt-1 text-white/60 font-mono text-sm break-all">{profile.publicHash}</p>
          </div>
        </div>
        </Card>

            {/* Matches and Like History - Vertical Display */}
            <div className="space-y-6">
              {/* Match Records */}
              <div>
                <MatchList onStartChat={handleStartChat} layout="vertical" limit={6} />
              </div>

              {/* Like History */}
              <div>
                <LikeHistory defaultType="all" limit={10} />
              </div>
            </div>
          </div>

          {/* Right: Rewards and Stats */}
          <div className="space-y-6">
            <RewardPanel />
            <PersonalStats />
          </div>
        </div>
      </div>
    </div>
  );
}
