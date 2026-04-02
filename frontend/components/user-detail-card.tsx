'use client';

import { useState } from 'react';
import { X, Heart, User, MapPin, Briefcase, GraduationCap, Calendar } from 'lucide-react';
import { useUserProfile, formatGender, formatEducation } from '../hooks/useUserProfile';
import { Button, LoadingSpinner } from './ui';

interface UserDetailCardProps {
  userAddress: string;
  onClose: () => void;
  className?: string;
}

export function UserDetailCard({ userAddress, onClose, className = "" }: UserDetailCardProps) {
  const { profile, loading, error } = useUserProfile(userAddress);

  if (loading) {
    return (
      <div className={`p-6 rounded-xl border border-white/10 bg-black/40 backdrop-blur-sm ${className}`}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-white">User Details</h3>
          <Button
            onClick={onClose}
            variant="ghost"
            size="sm"
            className="text-white/60 hover:text-white"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
        <div className="flex items-center justify-center py-8">
          <LoadingSpinner size="md" />
          <span className="ml-2 text-white/60">Loading user info...</span>
        </div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className={`p-6 rounded-xl border border-white/10 bg-black/40 backdrop-blur-sm ${className}`}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-white">User Details</h3>
          <Button
            onClick={onClose}
            variant="ghost"
            size="sm"
            className="text-white/60 hover:text-white"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
        <div className="text-center py-8">
          <User className="h-12 w-12 text-white/40 mx-auto mb-2" />
          <p className="text-white/60">{error || 'User info not found'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`p-6 rounded-xl border border-white/10 bg-black/40 backdrop-blur-sm ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-white">User Details</h3>
        <Button
          onClick={onClose}
          variant="ghost"
          size="sm"
          className="text-white/60 hover:text-white"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* User Avatar and Basic Info */}
      <div className="flex items-start gap-4 mb-6">
        {profile.avatar ? (
          <img
            src={profile.avatar}
            alt={profile.displayName}
            className="w-16 h-16 rounded-full object-cover border-2 border-white/20"
          />
        ) : (
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-pink-500/20 to-purple-500/20 border-2 border-white/20 flex items-center justify-center">
            <User className="h-8 w-8 text-white/60" />
          </div>
        )}

        <div className="flex-1">
          <h4 className="text-xl font-semibold text-white mb-1">{profile.displayName}</h4>
          {profile.tagline && (
            <p className="text-pink-400 text-sm mb-2">"{profile.tagline}"</p>
          )}
          <p className="text-xs text-white/60">
            {userAddress.slice(0, 8)}...{userAddress.slice(-6)}
          </p>
        </div>
      </div>

      {/* Personal Info */}
      <div className="space-y-4 mb-6">
        {(profile.gender || profile.age) && (
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-white/60" />
            <span className="text-sm text-white/80">
              {profile.gender && formatGender(profile.gender)}
              {profile.gender && profile.age && ' · '}
              {profile.age && `${profile.age} years old`}
            </span>
          </div>
        )}

        {profile.occupation && (
          <div className="flex items-center gap-2">
            <Briefcase className="h-4 w-4 text-white/60" />
            <span className="text-sm text-white/80">{profile.occupation}</span>
          </div>
        )}

        {profile.education && (
          <div className="flex items-center gap-2">
            <GraduationCap className="h-4 w-4 text-white/60" />
            <span className="text-sm text-white/80">{formatEducation(profile.education)}</span>
          </div>
        )}
      </div>

      {/* Bio */}
      {profile.bio && (
        <div className="mb-6">
          <h5 className="text-sm font-medium text-white mb-2">Bio</h5>
          <p className="text-sm text-white/80 leading-relaxed">{profile.bio}</p>
        </div>
      )}

      {/* Photos */}
      {profile.photos && profile.photos.length > 0 && (
        <div className="mb-6">
          <h5 className="text-sm font-medium text-white mb-3">Photos</h5>
          <div className="grid grid-cols-2 gap-2">
            {profile.photos.slice(0, 4).map((photo, index) => (
              <div key={index} className="aspect-square rounded-lg overflow-hidden">
                <img
                  src={photo}
                  alt={`${profile.displayName}'s photo ${index + 1}`}
                  className="w-full h-full object-cover"
                />
              </div>
            ))}
          </div>
          {profile.photos.length > 4 && (
            <p className="text-xs text-white/60 mt-2">
              {profile.photos.length - 4} more photos...
            </p>
          )}
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex gap-2">
        <Button
          onClick={() => window.open(`/explore?user=${userAddress}`, '_blank')}
          className="flex-1"
          variant="outline"
        >
          View Full Profile
        </Button>
        <Button
          onClick={onClose}
          variant="ghost"
          className="px-4"
        >
          Close
        </Button>
      </div>
    </div>
  );
}
