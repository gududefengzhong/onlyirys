'use client';

import { useState, useEffect } from "react";
import { Edit, Heart, User, Calendar, MapPin, Briefcase, GraduationCap } from "lucide-react";
import { Card, CardHeader, Button, LoadingOverlay } from "./ui";
import { useHeartLink } from "../hooks/useHeartLink";
import { ProfileManager } from "../lib/profile-manager";

interface ProfileData {
  profileId: string;
  displayName: string;
  tagline: string;
  bio: string;
  minTip: string;
  images: Array<{
    id: string;
    url: string;
  }>;
  gender?: string;
  age?: string;
  occupation?: string;
  education?: string;
  createdAt: number;
  updatedAt: number;
}

interface ProfileCardProps {
  onEdit: () => void;
  compact?: boolean; // Whether to use compact mode
}

export function ProfileCard({ onEdit, compact = false }: ProfileCardProps) {
  const { address, isConnected } = useHeartLink();
  const [profileData, setProfileData] = useState<ProfileData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isConnected && address) {
      loadProfile();
    } else {
      setIsLoading(false);
    }
  }, [isConnected, address]);

  const loadProfile = async () => {
    if (!address) return;

    try {
      setIsLoading(true);
      setError(null);

      const profileManager = new ProfileManager(address);
      const profile = await profileManager.getProfile();

      if (profile) {
        // Get profileId from the profile data
        const actualProfileId = (profile as any).id || address;

        setProfileData({
          profileId: actualProfileId,
          displayName: profile.displayName,
          tagline: profile.tagline,
          bio: profile.bio,
          minTip: profile.minTip,
          images: (profile.images || []).map(img => ({ id: img.id, url: img.url })),
          gender: profile.gender,
          age: profile.age,
          occupation: profile.occupation,
          education: profile.education,
          createdAt: profile.updatedAt || Date.now(),
          updatedAt: profile.updatedAt || Date.now()
        });
      } else {
        setError("Profile not found");
      }
    } catch (err) {
      console.error('[ProfileCard] Failed to load profile:', err);
      setError("Failed to load profile");
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = () => {
    if (!profileData) return;

    // Store profile data to sessionStorage for editing
    const editData = {
      profileId: profileData.profileId,
      displayName: profileData.displayName,
      tagline: profileData.tagline,
      bio: profileData.bio,
      minTip: profileData.minTip,
      photos: profileData.images.map(img => img.url),
      gender: profileData.gender,
      age: profileData.age,
      occupation: profileData.occupation,
      education: profileData.education
    };

    sessionStorage.setItem('iswipe_edit_profile', JSON.stringify(editData));
    onEdit();
  };

  const formatGender = (gender: string) => {
    switch (gender) {
      case 'male': return 'Male';
      case 'female': return 'Female';
      case 'other': return 'Other';
      case 'prefer_not_to_say': return 'Prefer not to say';
      default: return gender;
    }
  };

  const formatEducation = (education: string) => {
    switch (education) {
      case 'high_school': return 'High School';
      case 'college': return 'College';
      case 'bachelor': return 'Bachelor';
      case 'master': return 'Master';
      case 'phd': return 'PhD';
      case 'other': return 'Other';
      default: return education;
    }
  };

  if (!isConnected) {
    return (
      <Card>
        <CardHeader>
          <div className="text-center py-8">
            <h3 className="text-xl font-semibold text-white mb-2">Please Connect Wallet</h3>
            <p className="text-white/70">Connect your wallet to view your profile</p>
          </div>
        </CardHeader>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <Card>
        <LoadingOverlay isVisible={true} message="Loading your profile..." />
      </Card>
    );
  }

  if (error || !profileData) {
    return (
      <Card>
        <CardHeader>
          <div className="text-center py-8">
            <h3 className="text-xl font-semibold text-white mb-2">No Profile Yet</h3>
            <p className="text-white/70 mb-4">Create your first profile to start your journey</p>
            <Button onClick={onEdit} className="bg-gradient-to-r from-pink-500 to-purple-600">
              <Edit className="w-4 h-4 mr-2" />
              Create Profile
            </Button>
          </div>
        </CardHeader>
      </Card>
    );
  }

  if (compact) {
    // Compact mode: simplified display
    return (
      <Card>
        <CardHeader
          title="Profile"
          description="Quick preview"
          icon={<User className="h-6 w-6" />}
          action={
            <Button variant="outline" size="sm" onClick={handleEdit}>
              <Edit className="h-4 w-4 mr-2" />
              Edit
            </Button>
          }
        />

        <div className="space-y-4">
          <div className="flex items-center gap-4">
            {profileData.images.length > 0 ? (
              <img
                src={profileData.images[0].url}
                alt={profileData.displayName}
                className="w-16 h-16 rounded-full object-cover border-2 border-white/20"
              />
            ) : (
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-pink-500/20 to-purple-500/20 border-2 border-white/20 flex items-center justify-center">
                <User className="h-8 w-8 text-white/60" />
              </div>
            )}

            <div className="flex-1">
              <h3 className="font-semibold text-white">{profileData.displayName}</h3>
              <p className="text-sm text-pink-400">"{profileData.tagline}"</p>
              {(profileData.age || profileData.occupation) && (
                <p className="text-xs text-white/60 mt-1">
                  {profileData.age && `${profileData.age} years old`}
                  {profileData.age && profileData.occupation && ' · '}
                  {profileData.occupation}
                </p>
              )}
            </div>
          </div>
        </div>
      </Card>
    );
  }

  // Full mode: detailed display
  return (
    <Card>
      <CardHeader
        title="My Profile"
        description="Your public profile information"
        icon={<Heart className="h-8 w-8" />}
        action={
          <Button variant="outline" size="sm" onClick={handleEdit}>
            <Edit className="h-4 w-4 mr-2" />
            Edit Profile
          </Button>
        }
      />

      <div className="space-y-6">
        {/* Basic Info */}
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="text-xs uppercase tracking-wide text-primary-200">Display Name</label>
            <p className="mt-1 text-white">{profileData.displayName}</p>
          </div>
          <div>
            <label className="text-xs uppercase tracking-wide text-primary-200">Tagline</label>
            <p className="mt-1 text-white">{profileData.tagline}</p>
          </div>
        </div>

        {/* Bio */}
        <div>
          <label className="text-xs uppercase tracking-wide text-primary-200">Bio</label>
          <p className="mt-1 text-white whitespace-pre-wrap">{profileData.bio}</p>
        </div>

        {/* Personal Info */}
        {(profileData.gender || profileData.age || profileData.occupation || profileData.education) && (
          <div>
            <label className="text-xs uppercase tracking-wide text-primary-200 mb-4 block">Personal Info</label>
            <div className="grid gap-4 md:grid-cols-2">
              {profileData.gender && (
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-white/60" />
                  <span className="text-sm text-white/80">{formatGender(profileData.gender)}</span>
                </div>
              )}

              {profileData.age && (
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-white/60" />
                  <span className="text-sm text-white/80">{profileData.age} years old</span>
                </div>
              )}

              {profileData.occupation && (
                <div className="flex items-center gap-2">
                  <Briefcase className="h-4 w-4 text-white/60" />
                  <span className="text-sm text-white/80">{profileData.occupation}</span>
                </div>
              )}

              {profileData.education && (
                <div className="flex items-center gap-2">
                  <GraduationCap className="h-4 w-4 text-white/60" />
                  <span className="text-sm text-white/80">{formatEducation(profileData.education)}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Photos */}
        <div>
          <label className="text-xs uppercase tracking-wide text-primary-200 mb-4 block">
            Photos ({profileData.images.length})
          </label>

          {profileData.images.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-3">
              {profileData.images.map((image, index) => (
                <div key={image.id}>
                  <img
                    src={image.url}
                    alt={`Photo ${index + 1}`}
                    className="w-full h-48 object-cover rounded-lg"
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 border-2 border-dashed border-white/20 rounded-lg">
              <Heart className="h-8 w-8 text-white/40 mx-auto mb-2" />
              <p className="text-white/60">No photos yet</p>
              <p className="text-xs text-white/40 mt-1">Click "Edit Profile" to add photos</p>
            </div>
          )}
        </div>

        {/* Technical Info */}
        <div className="grid gap-4 md:grid-cols-2 pt-4 border-t border-white/10">
          <div>
            <label className="text-xs uppercase tracking-wide text-primary-200">Minimum Tip</label>
            <p className="mt-1 text-white">{profileData.minTip} IRYS</p>
          </div>
          <div>
            <label className="text-xs uppercase tracking-wide text-primary-200">Last Updated</label>
            <p className="mt-1 text-white">{new Date(profileData.updatedAt).toLocaleDateString()}</p>
          </div>
        </div>
      </div>
    </Card>
  );
}
