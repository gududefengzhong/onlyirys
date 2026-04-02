'use client';

import { FormEvent, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Lock, ShieldCheck, Upload } from "lucide-react";
import { useHeartLink } from "../hooks/useHeartLink";
import { ProfileManager } from "../lib/profile-manager";
import { Card, CardHeader, Button, LoadingOverlay } from "./ui";

const MIN_BASE_TIP = 0.1;

interface ProfileFormProps {
  initialData?: {
    displayName?: string;
    tagline?: string;
    bio?: string;
    minTip?: string;
    photos?: string[];
    profileId?: string;  // 添加 profileId 用于编辑模式
    // 新增个人信息字段
    gender?: string;
    age?: string;
    occupation?: string;
    education?: string;
  };
  isEditMode?: boolean;
  onComplete?: (isNewProfile?: boolean) => void;  // 完成回调，传递是否为新资料
}

export function ProfileForm({ initialData, isEditMode = false, onComplete }: ProfileFormProps) {
  const { isConnected, setProfile, address } = useHeartLink();

  const [displayName, setDisplayName] = useState(initialData?.displayName || "OnlyIrys User");
  const [tagline, setTagline] = useState(initialData?.tagline || "Love Web3, Looking for Connection");
  const [minTip, setMinTip] = useState(initialData?.minTip || "0.10");
  const [publicPhotoPreviews, setPublicPhotoPreviews] = useState<string[]>(initialData?.photos || []);
  const [publicPhotoFiles, setPublicPhotoFiles] = useState<File[]>([]);
  const [originalPhotosCount, setOriginalPhotosCount] = useState(initialData?.photos?.length || 0);
  const [deletedPhotoUrls, setDeletedPhotoUrls] = useState<string[]>([]);
  const [bio, setBio] = useState(initialData?.bio || "Contact: @onlyirys_demo");

  // 新增个人信息字段
  const [gender, setGender] = useState(initialData?.gender || "");
  const [age, setAge] = useState(initialData?.age || "");
  const [occupation, setOccupation] = useState(initialData?.occupation || "");
  const [education, setEducation] = useState(initialData?.education || "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [photoInfo, setPhotoInfo] = useState<string | null>(
    initialData?.photos?.length ? `${initialData.photos.length} photos uploaded` : null
  );

  // 存储从 sessionStorage 读取的编辑数据
  const [editProfileId, setEditProfileId] = useState<string | null>(null);

  // 从 sessionStorage 读取编辑数据并更新状态
  useEffect(() => {
    const storedEditData = sessionStorage.getItem('iswipe_edit_profile');
    if (storedEditData) {
      try {
        const parsed = JSON.parse(storedEditData);
        console.log('[ProfileForm] Reading edit data from sessionStorage:', parsed);

        // Update all related states
        if (parsed.displayName) setDisplayName(parsed.displayName);
        if (parsed.tagline) setTagline(parsed.tagline);
        if (parsed.bio) setBio(parsed.bio);
        if (parsed.minTip) setMinTip(parsed.minTip);
        if (parsed.profileId) setEditProfileId(parsed.profileId); // Save profileId

        // Update personal info fields
        if (parsed.gender) setGender(parsed.gender);
        if (parsed.age) setAge(parsed.age.toString());
        if (parsed.occupation) setOccupation(parsed.occupation);
        if (parsed.education) setEducation(parsed.education);

        if (parsed.photos && parsed.photos.length > 0) {
          // Directly set existing photos, new photos will be added when user uploads
          setPublicPhotoPreviews(parsed.photos);
          setOriginalPhotosCount(parsed.photos.length);
          setPhotoInfo(`${parsed.photos.length} photos uploaded`);
        }

        console.log('[ProfileForm] 已更新表单状态:', {
          displayName: parsed.displayName,
          tagline: parsed.tagline,
          bio: parsed.bio,
          minTip: parsed.minTip,
          profileId: parsed.profileId,
          photosCount: parsed.photos?.length || 0
        });

        // Clear sessionStorage data to avoid reuse
        sessionStorage.removeItem('iswipe_edit_profile');
      } catch (error) {
        console.error('[ProfileForm] Failed to parse edit data:', error);
      }
    }
  }, []);

  useEffect(() => {
    return () => {
      publicPhotoPreviews.forEach(preview => {
        URL.revokeObjectURL(preview);
      });
    };
  }, [publicPhotoPreviews]);

  const previewText = useMemo(() => {
    return `${displayName || "Anonymous"} · Minimum like price ${minTip || "0"} IRYS`;
  }, [displayName, minTip]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    if (!isConnected) {
      toast.error("Please connect wallet first", { description: "Click Connect in the top right corner to connect your Irys Testnet wallet" });
      return;
    }

    try {
      setIsSubmitting(true);

      // Form validation: check required fields
      const requiredFields = [
        { value: displayName.trim(), name: 'Display Name' },
        { value: tagline.trim(), name: 'Tagline' },
        { value: bio.trim(), name: 'Bio' },
        { value: gender, name: 'Gender' },
        { value: age, name: 'Age' },
        { value: occupation.trim(), name: 'Occupation' },
        { value: education, name: 'Education' }
      ];

      const emptyFields = requiredFields.filter(field => !field.value);

      if (emptyFields.length > 0) {
        const fieldNames = emptyFields.map(field => field.name).join(', ');
        toast.error(`Please fill required fields`, {
          description: `The following fields are required: ${fieldNames}`
        });
        return;
      }

      // Age range validation
      const ageNum = parseInt(age);
      if (isNaN(ageNum) || ageNum < 18 || ageNum > 100) {
        toast.error('Age must be between 18-100 years old');
        return;
      }

      // 确定是否为编辑模式：检查 URL 参数和 sessionStorage 中的 profileId
      const actualProfileId = initialData?.profileId || editProfileId;
      const isActualEditMode = isEditMode && actualProfileId;

      const uploadPromise = (async () => {
        if (!address) {
          throw new Error("Wallet address not obtained");
        }

        const profileManager = new ProfileManager(address);
        let result;

        if (isActualEditMode) {
          // Edit mode: update existing profile (including images)
          console.log(`[ProfileForm] Edit mode: updating profile ${actualProfileId}`);
          console.log(`[ProfileForm] Current new image files: ${publicPhotoFiles.length}`);
          console.log(`[ProfileForm] Current preview images count: ${publicPhotoPreviews.length}`);
          console.log(`[ProfileForm] Original images count: ${originalPhotosCount}`);

          result = await profileManager.updateProfileWithImages(actualProfileId, {
            displayName,
            tagline,
            bio,
            minTip,
            gender,
            age,
            occupation,
            education,
            imageFiles: publicPhotoFiles.length > 0 ? publicPhotoFiles : undefined,
            deletedPhotoUrls: deletedPhotoUrls.length > 0 ? deletedPhotoUrls : undefined
          });
        } else {
          // Create mode: create new profile
          console.log(`[ProfileForm] Create mode: creating new profile`);
          result = await profileManager.createProfile({
            displayName,
            tagline,
            bio,
            minTip,
            gender,
            age,
            occupation,
            education,
            imageFiles: publicPhotoFiles
          });
        }

        // For compatibility with existing contract calls, we still need to return publicHash
        const publicHash = result.publicHash;

        return {
          publicHash
        };
      })();

      const uploadingToast = toast.loading("Uploading profile to Irys...");

      try {
        const { publicHash } = await uploadPromise;
        toast.dismiss(uploadingToast);
        toast.success("Profile upload completed");

        // Submit to blockchain
        const minTipFormatted = Number.parseFloat(minTip || "0");
        const minTipToSend = Math.max(minTipFormatted, MIN_BASE_TIP).toFixed(2);

        try {
          const setProfileResult = await setProfile({
            publicHash: publicHash as `0x${string}`,
            minTip: minTipToSend
          });

          if (setProfileResult?.success) {
            toast.success("Profile successfully registered to contract!", {
              description: `Transaction hash: ${setProfileResult.txHash?.slice(0, 10)}...`
            });
          } else {
            // Contract registration failed, but profile saved to Irys
            toast.warning("Profile saved, but contract registration failed", {
              description: setProfileResult?.error || "Other users temporarily cannot send you like payments"
            });
          }
        } catch (setProfileError) {
          console.warn('[ProfileForm] setProfile failed:', setProfileError);
          // Profile successfully saved to Irys, but contract registration failed
          toast.warning("Profile saved, but contract registration failed", {
            description: "Other users temporarily cannot send you like payments"
          });
        }

        // Call completion callback
        if (onComplete) {
          setTimeout(() => {
            // Pass information about whether it's a new profile
            const isNewProfile = !isActualEditMode;
            onComplete(isNewProfile);
          }, 1500); // Delay 1.5 seconds to let user see success message
        }

        return publicHash;
      } catch (error) {
        toast.dismiss(uploadingToast);
        throw error;
      }
    } catch (error) {
      const description = error instanceof Error ? error.message : "Unknown error occurred";
      toast.error("Submission failed", { description });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <LoadingOverlay isVisible={isSubmitting} message="Processing profile upload..." />
      <Card>
        <CardHeader
          title="Create / Update Profile"
          description="Avatar and bio will be uploaded to Irys, visible to all users. Likes require payment, system automatically takes 20% platform fee."
          icon={<ShieldCheck className="h-8 w-8" />}
        />

      <form onSubmit={handleSubmit} className="mt-8 grid gap-6 lg:grid-cols-[2fr,1fr]">
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-white mb-3">Display Name <span className="text-red-400">*</span></label>
            <input
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-4 text-sm text-white outline-none transition focus:border-primary-400 focus:ring-2 focus:ring-primary-500/40"
              placeholder="Your attractive nickname"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-white mb-3">Tagline <span className="text-red-400">*</span></label>
            <input
              value={tagline}
              onChange={(event) => setTagline(event.target.value)}
              className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-4 text-sm text-white outline-none transition focus:border-primary-400 focus:ring-2 focus:ring-primary-500/40"
              placeholder="Interests / Personality tags"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-white mb-3">Minimum Like Price (IRYS)</label>
            <input
              value={minTip}
              onChange={(event) => setMinTip(event.target.value)}
              type="number"
              step="0.01"
              min="0.1"
              className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-4 text-sm text-white outline-none transition focus:border-primary-400 focus:ring-2 focus:ring-primary-500/40"
            />
            <p className="mt-2 text-xs text-white/50">System requires minimum 0.1 IRYS, automatically doubles after 50 likes.</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-white mb-3">Bio / Contact Info <span className="text-red-400">*</span></label>
            <textarea
              value={bio}
              onChange={(event) => setBio(event.target.value)}
              rows={4}
              className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-4 text-sm text-white outline-none transition focus:border-primary-400 focus:ring-2 focus:ring-primary-500/40"
              placeholder="Public introduction, social accounts, etc."
              required
            />
            <p className="mt-2 flex items-center gap-1 text-xs text-white/50">
              <Lock className="h-3 w-3" />
              Information will be publicly displayed, do not include content you don't want exposed.
            </p>
          </div>

          {/* Personal Information Fields */}
          <div className="grid gap-6 md:grid-cols-2">
            {/* Gender */}
            <div>
              <label className="block text-sm font-medium text-white mb-3">Gender <span className="text-red-400">*</span></label>
              <select
                value={gender}
                onChange={(event) => setGender(event.target.value)}
                className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm text-white outline-none transition focus:border-primary-400 focus:ring-2 focus:ring-primary-500/40"
                required
              >
                <option value="">Please select</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
                <option value="prefer_not_to_say">Prefer not to say</option>
              </select>
            </div>

            {/* Age */}
            <div>
              <label className="block text-sm font-medium text-white mb-3">Age <span className="text-red-400">*</span></label>
              <input
                type="number"
                value={age}
                onChange={(event) => setAge(event.target.value)}
                min="18"
                max="100"
                className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm text-white outline-none transition focus:border-primary-400 focus:ring-2 focus:ring-primary-500/40"
                placeholder="Enter your age"
                required
              />
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {/* Occupation */}
            <div>
              <label className="block text-sm font-medium text-white mb-3">Occupation <span className="text-red-400">*</span></label>
              <input
                type="text"
                value={occupation}
                onChange={(event) => setOccupation(event.target.value)}
                className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm text-white outline-none transition focus:border-primary-400 focus:ring-2 focus:ring-primary-500/40"
                placeholder="e.g.: Software Engineer, Designer, etc."
                required
              />
            </div>

            {/* Education */}
            <div>
              <label className="block text-sm font-medium text-white mb-3">Education <span className="text-red-400">*</span></label>
              <select
                value={education}
                onChange={(event) => setEducation(event.target.value)}
                className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm text-white outline-none transition focus:border-primary-400 focus:ring-2 focus:ring-primary-500/40"
                required
              >
                <option value="">Please select</option>
                <option value="high_school">High School or below</option>
                <option value="college">College</option>
                <option value="bachelor">Bachelor</option>
                <option value="master">Master</option>
                <option value="phd">PhD</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          {/* Photo Upload Area */}
          <div className="rounded-2xl border border-white/10 bg-black/20 p-8">
            <div className="flex items-start justify-between mb-6">
              <div className="space-y-2">
                <h3 className="text-lg font-medium text-white">Public Photos</h3>
                <p className="text-sm text-white/60">Supports jpg/png/webp, automatically compressed to under 100KB</p>
                {photoInfo && (
                  <p className="text-sm text-primary-200">{photoInfo}</p>
                )}
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-primary-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-primary-400 hover:scale-105">
                Add Photos
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={async (event) => {
                    const files = event.target.files;
                    if (!files || files.length === 0) return;

                    let loadingToast: string | number | undefined;

                    try {
                      console.log(`[ProfileForm] Processing ${files.length} images`);
                      loadingToast = toast.loading(`Processing ${files.length} images...`);

                      const processedFiles: File[] = [];
                      const processedPreviews: string[] = [];

                      for (let i = 0; i < files.length; i++) {
                        const file = files[i];
                        console.log(`[ProfileForm] Processing image ${i + 1}: ${file.name} (${file.size} bytes)`);

                        // Simple file type check
                        if (!file.type.startsWith('image/')) {
                          throw new Error(`File ${file.name} is not a valid image format`);
                        }

                        // File size check (10MB limit)
                        if (file.size > 10 * 1024 * 1024) {
                          throw new Error(`File ${file.name} is too large, please select images under 10MB`);
                        }

                        console.log(`[ProfileForm] Creating preview URL: ${file.name}`);
                        const previewUrl = URL.createObjectURL(file);

                        processedFiles.push(file);
                        processedPreviews.push(previewUrl);

                        console.log(`[ProfileForm] Image ${i + 1} processed`);
                      }

                      console.log(`[ProfileForm] All images processed, updating state`);

                      // Add to existing photo list
                      setPublicPhotoFiles(prev => [...prev, ...processedFiles]);
                      setPublicPhotoPreviews(prev => [...prev, ...processedPreviews]);

                      // Update loading toast to success state
                      console.log(`[ProfileForm] Updating loading toast to success`);
                      if (loadingToast) {
                        toast.success(`Added ${files.length} images`, {
                          id: loadingToast
                        });
                        loadingToast = undefined;
                      } else {
                        // If no loadingToast, show success message directly
                        toast.success(`Added ${files.length} images`);
                      }

                      setPhotoInfo(`Added ${publicPhotoFiles.length + files.length} images`);

                      console.log(`[ProfileForm] Image processing complete`);
                    } catch (error) {
                      console.error(`[ProfileForm] Image processing failed:`, error);

                      // Update loading toast to error state
                      if (loadingToast) {
                        const description = error instanceof Error ? error.message : "An unknown error occurred";
                        toast.error("Image processing failed", {
                          id: loadingToast,
                          description
                        });
                        loadingToast = undefined;
                      } else {
                        const description = error instanceof Error ? error.message : "An unknown error occurred";
                        toast.error("Image processing failed", { description });
                      }
                    } finally {
                      console.log(`[ProfileForm] Cleanup`);

                      // Clear file input to allow re-selecting the same file
                      event.target.value = "";

                      // Finally ensure no leftover loading toast
                      if (loadingToast) {
                        console.log(`[ProfileForm] Force dismiss leftover loading toast`);
                        toast.dismiss(loadingToast);
                      }
                    }
                  }}
                />
              </label>
            </div>

            {/* Photo Preview Grid */}
            {publicPhotoPreviews.length > 0 ? (
              <div className="grid gap-4 grid-cols-2">
                {publicPhotoPreviews.map((preview, index) => (
                  <div key={index} className="relative group">
                    <img
                      src={preview}
                      alt={`Preview ${index + 1}`}
                      className="w-full h-32 object-cover rounded-xl border border-white/10"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        // Delete photo - need to distinguish between original and newly uploaded photos
                        const isOriginalPhoto = index < originalPhotosCount;

                        if (isOriginalPhoto) {
                          // Delete original photo: record deleted URL, remove from preview
                          const deletedUrl = preview;
                          setDeletedPhotoUrls(prev => [...prev, deletedUrl]);
                          setPublicPhotoPreviews(prev => prev.filter((_, i) => i !== index));
                          setOriginalPhotosCount(prev => prev - 1);
                          toast.success("Original photo deleted");
                        } else {
                          // Delete newly uploaded photo: remove from both preview and file list
                          const newPhotoIndex = index - originalPhotosCount;
                          URL.revokeObjectURL(preview);
                          setPublicPhotoPreviews(prev => prev.filter((_, i) => i !== index));
                          setPublicPhotoFiles(prev => prev.filter((_, i) => i !== newPhotoIndex));
                          toast.success("New photo deleted");
                        }

                        // Update photo info
                        const remainingTotal = publicPhotoPreviews.length - 1;
                        setPhotoInfo(remainingTotal > 0 ? `${remainingTotal} photos` : null);
                      }}
                      className="absolute top-2 right-2 bg-red-500/90 backdrop-blur-sm text-white rounded-full w-7 h-7 flex items-center justify-center text-sm opacity-0 group-hover:opacity-100 transition-all duration-200 hover:bg-red-600"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 border-2 border-dashed border-white/20 rounded-xl">
                <Upload className="h-12 w-12 text-white/40 mx-auto mb-4" />
                <p className="text-white/60 mb-2">No photos yet</p>
                <p className="text-sm text-white/40">Click "Add Photos" button above to select images</p>
              </div>
            )}
          </div>

          {/* Preview Area */}
          <div className="rounded-2xl border border-white/10 bg-black/30 p-6">
            <p className="text-xs uppercase tracking-wide text-primary-200 mb-3">Preview</p>
            <p className="text-base text-white font-medium">{previewText}</p>
            <p className="mt-2 text-sm text-white/60">{tagline || "No tagline added yet"}</p>
          </div>

          {/* Submit Button */}
          <Button
            type="submit"
            loading={isSubmitting}
            className="w-full"
            size="lg"
          >
            Submit to Chain
          </Button>
        </div>
      </form>
      </Card>
    </>
  );
}
