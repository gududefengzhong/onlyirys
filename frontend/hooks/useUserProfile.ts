'use client';

import { useState, useEffect } from 'react';

interface UserProfile {
  address: string;
  displayName: string;
  tagline?: string;
  bio?: string;
  avatar?: string;
  gender?: string;
  age?: number;
  occupation?: string;
  education?: string;
  photos: string[];
}

interface UseUserProfileReturn {
  profile: UserProfile | null;
  loading: boolean;
  error: string | null;
}

/**
 * 获取用户资料的Hook
 */
export function useUserProfile(userAddress: string | null): UseUserProfileReturn {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userAddress) {
      setProfile(null);
      setLoading(false);
      setError(null);
      return;
    }

    const fetchProfile = async () => {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch(`/api/user-profile?user=${userAddress}`);
        
        if (!response.ok) {
          if (response.status === 404) {
            setError('User profile not found');
          } else {
            setError('Failed to fetch user profile');
          }
          setProfile(null);
          return;
        }

        const result = await response.json();

        if (result.data) {
          setProfile({
            address: userAddress,
            displayName: result.data.displayName || 'Unknown User',
            tagline: result.data.tagline,
            bio: result.data.bio,
            avatar: result.photos?.[0], // Use first photo as avatar
            gender: result.data.gender,
            age: result.data.age,
            occupation: result.data.occupation,
            education: result.data.education,
            photos: result.photos || []
          });
        } else {
          setError('Invalid user profile data format');
          setProfile(null);
        }
      } catch (err) {
        console.error('Failed to fetch user profile:', err);
        setError('Network error');
        setProfile(null);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [userAddress]);

  return { profile, loading, error };
}

/**
 * Format gender display
 */
export function formatGender(gender?: string): string {
  if (!gender) return '';

  switch (gender) {
    case 'male': return 'Male';
    case 'female': return 'Female';
    case 'other': return 'Other';
    case 'prefer_not_to_say': return 'Prefer not to say';
    default: return gender;
  }
}

/**
 * Format education display
 */
export function formatEducation(education?: string): string {
  if (!education) return '';

  switch (education) {
    case 'high_school': return 'High School';
    case 'college': return 'College';
    case 'bachelor': return 'Bachelor';
    case 'master': return 'Master';
    case 'phd': return 'PhD';
    case 'other': return 'Other';
    default: return education;
  }
}
