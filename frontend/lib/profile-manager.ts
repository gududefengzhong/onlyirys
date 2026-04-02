/**
 * 个人资料管理系统 - 基于数据库的统一方案
 *
 * 设计原则：
 * 1. 统一使用数据库存储
 * 2. 移除所有本地存储依赖
 * 3. 移除 isActive 字段依赖
 * 4. 基于合约状态的精确控制
 */

import { createIrysUploader } from "./irys";
import { compressImage, isImageFile } from "./image-compression";
import { keccak256 } from "viem";


// 辅助函数：将字符串转换为 Uint8Array
function textToUint8(text: string): Uint8Array {
  return new TextEncoder().encode(text);
}

// 个人资料数据结构
export interface ProfileData {
  version: string;
  displayName: string;
  tagline: string;
  bio: string;
  minTip: string;
  images: ProfileImage[];
  // 新增个人信息字段
  gender?: string;
  age?: string;
  occupation?: string;
  education?: string;
  createdAt: number;
  updatedAt: number;
}

export interface ProfileImage {
  id: string;           // Irys transaction ID
  filename: string;     // 原始文件名
  contentType: string;  // MIME 类型
  size: number;         // 文件大小
  uploadedAt: number;   // 上传时间
}

export interface ProfileUploadResult {
  profileId: string;
  publicHash: string;
  imageIds: string[];
  totalCost: string;
}

export class ProfileManager {
  private userAddress: string;

  constructor(userAddress: string) {
    this.userAddress = userAddress.toLowerCase();
  }

  /**
   * 创建新的个人资料
   */
  async createProfile(data: {
    displayName: string;
    tagline: string;
    bio: string;
    minTip: string;
    imageFiles: File[];
    // 新增个人信息字段
    gender?: string;
    age?: string;
    occupation?: string;
    education?: string;
  }): Promise<ProfileUploadResult> {
    try {
      const irys = await createIrysUploader();
      const imageIds: string[] = [];

      console.log(`[ProfileManager] 开始创建资料，包含 ${data.imageFiles.length} 张图片`);

      // 1. 上传所有图片
      for (const file of data.imageFiles) {
        if (!isImageFile(file)) {
          throw new Error(`文件 ${file.name} 不是有效的图片格式`);
        }

        console.log(`[ProfileManager] 处理图片: ${file.name} (${file.size} bytes)`);
      
      // 压缩图片
      const compressed = await compressImage(file, { maxSizeKB: 100 });

      // 详细调试信息
      console.log(`[ProfileManager] 压缩结果调试:`, {
        'compressed.file.size': compressed.file.size,
        'compressed.compressedSize': compressed.compressedSize,
        'compressed.file.type': compressed.file.type,
        'compressed.file instanceof File': compressed.file instanceof File
      });

      const imageData = new Uint8Array(await compressed.file.arrayBuffer());

      // 确保文件大小是整数，并验证数据
      const fileSize = Math.floor(compressed.file.size);
      const dataSize = Math.floor(imageData.byteLength);

      console.log(`[ProfileManager] 图片 ${file.name}: 原始=${compressed.originalSize}B, 压缩后=${fileSize}B, 数据=${dataSize}B`);

      // 验证数据有效性
      if (isNaN(fileSize) || isNaN(dataSize)) {
        console.error(`[ProfileManager] Invalid data size:`, { fileSize, dataSize, 'compressed.file.size': compressed.file.size, 'imageData.byteLength': imageData.byteLength });
        throw new Error(`Invalid image data size: fileSize=${fileSize}, dataSize=${dataSize}`);
      }

      // 上传图片到 Irys
      const imageReceipt = await irys.upload(imageData, {
        tags: [
          { name: "Content-Type", value: compressed.file.type },
          { name: "App-Name", value: "iSwipe" },
          { name: "Data-Type", value: "profile-image" },
          { name: "User-Address", value: this.userAddress },
          { name: "Original-Name", value: file.name },
          { name: "File-Size", value: fileSize.toString() }
        ]
      });
      
      imageIds.push(imageReceipt.id);
      console.log(`[ProfileManager] 图片上传成功: ${imageReceipt.id}`);
    }

    console.log(`[ProfileManager] 所有图片上传完成，共 ${imageIds.length} 张`);

    // 2. 创建个人资料数据
    const profileData: ProfileData = {
      version: "1.0.0",
      displayName: data.displayName,
      tagline: data.tagline,
      bio: data.bio,
      minTip: data.minTip,
      // 新增个人信息字段
      gender: data.gender,
      age: data.age,
      occupation: data.occupation,
      education: data.education,
      images: imageIds.map((id, index) => ({
        id,
        filename: data.imageFiles[index].name,
        contentType: data.imageFiles[index].type,
        size: Math.floor(data.imageFiles[index].size), // 使用原始文件大小作为记录
        uploadedAt: Date.now()
      })),
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    
    // 3. 上传个人资料 JSON
    const profileJson = JSON.stringify(profileData, null, 2);
    const profileData_uint8 = new TextEncoder().encode(profileJson);

    console.log(`[ProfileManager] 个人资料 JSON 数据:`, {
      'profileJson length': profileJson.length,
      'profileData_uint8.byteLength': profileData_uint8.byteLength,
      'profileData_uint8 instanceof Uint8Array': profileData_uint8 instanceof Uint8Array
    });

    const profileReceipt = await irys.upload(profileData_uint8, {
      tags: [
        { name: "Content-Type", value: "application/json" },
        { name: "App-Name", value: "iSwipe" },
        { name: "Data-Type", value: "profile" },
        { name: "User-Address", value: this.userAddress },
        { name: "Profile-Version", value: profileData.version }
      ]
    });
    
    console.log(`[ProfileManager] 个人资料创建成功: ${profileReceipt.id}`);

    // Profile ID 现在通过数据库管理，不再使用本地存储

    // 生成 publicHash
    const publicHash = keccak256(textToUint8(profileReceipt.id));

    // 立即写入数据库（通过 API 调用，快速响应）
    try {
      const userRecord = {
        address: this.userAddress,
        profileId: profileReceipt.id,
        displayName: profileData.displayName,
        tagline: profileData.tagline || "",
        bio: profileData.bio || "",
        avatar: profileData.images && profileData.images.length > 0
          ? `https://gateway.irys.xyz/${profileData.images[0].id}`
          : undefined,
        minTip: profileData.minTip,
        // 新增个人信息字段
        gender: profileData.gender,
        age: profileData.age ? parseInt(profileData.age) : undefined,
        occupation: profileData.occupation,
        education: profileData.education,
        images: profileData.images?.map((img, index) => ({
          irysId: img.id,
          url: `https://gateway.irys.xyz/${img.id}`,
          order: index
        })) || []
      };

      // 通过 API 添加到数据库
      const dbResponse = await fetch('/api/v2/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'add',
          ...userRecord
        })
      });

      if (dbResponse.ok) {
        console.log(`[ProfileManager] 已添加用户到数据库: ${this.userAddress}`);
      } else {
        console.warn(`[ProfileManager] 数据库添加失败: ${dbResponse.status}`);
      }
    } catch (dbError) {
      console.error('[ProfileManager] 写入数据库失败:', dbError);
      // 数据库失败不阻止流程，但会影响心动广场显示
    }



    // 触发合约同步：异步处理合约注册
    try {
      const syncResponse = await fetch('/api/admin/sync-contracts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      if (syncResponse.ok) {
        console.log(`[ProfileManager] 合约同步任务已触发`);
      } else {
        console.warn(`[ProfileManager] 合约同步任务失败: ${syncResponse.status}`);
      }
    } catch (syncError) {
      console.warn('[ProfileManager] 合约同步任务失败:', syncError);
      // 合约同步失败不阻止流程，但用户可能无法接收心动赏金
    }

    return {
      profileId: profileReceipt.id,
      publicHash,
      imageIds,
      totalCost: "0" // TODO: 计算实际费用
    };
    } catch (error) {
      console.error('[ProfileManager] 创建资料失败:', error);
      throw error;
    }
  }

  /**
   * 更新个人资料（包括图片）
   */
  async updateProfileWithImages(profileId: string, updates: {
    displayName?: string;
    tagline?: string;
    bio?: string;
    minTip?: string;
    imageFiles?: File[];
    deletedPhotoUrls?: string[];
    // 新增个人信息字段
    gender?: string;
    age?: string;
    occupation?: string;
    education?: string;
  }): Promise<{ profileId: string; publicHash: string }> {
    console.log(`[ProfileManager] 开始更新个人资料（包括图片）: ${profileId}`);

    // 1. 获取现有资料
    const currentProfile = await this.getProfileById(profileId);
    if (!currentProfile) {
      console.warn(`[ProfileManager] Cannot find profile ${profileId}, creating new profile instead`);
      // 如果找不到现有资料,降级为创建新资料
      return await this.createProfile({
        displayName: updates.displayName || "OnlyIrys User",
        tagline: updates.tagline || "",
        bio: updates.bio || "",
        minTip: updates.minTip || "0.10",
        gender: updates.gender,
        age: updates.age,
        occupation: updates.occupation,
        education: updates.education,
        imageFiles: updates.imageFiles || []
      });
    }

    console.log(`[ProfileManager] 当前资料有 ${currentProfile.images?.length || 0} 张图片`);

    // 2. 处理新图片上传
    let newImageIds: string[] = [];
    if (updates.imageFiles && updates.imageFiles.length > 0) {
      console.log(`[ProfileManager] 开始上传 ${updates.imageFiles.length} 张新图片`);

      const irys = await createIrysUploader();

      for (const file of updates.imageFiles) {
        console.log(`[ProfileManager] 处理图片: ${file.name}, 大小: ${file.size}B`);

        // 压缩图片
        const compressed = await compressImage(file);
        console.log(`[ProfileManager] 图片压缩完成:`, {
          'compressed.file.name': compressed.file.name,
          'compressed.file.size': compressed.file.size,
          'compressed.file.type': compressed.file.type,
          'compressed.file instanceof File': compressed.file instanceof File
        });

        const imageData = new Uint8Array(await compressed.file.arrayBuffer());
        const fileSize = Math.floor(compressed.file.size);
        const dataSize = Math.floor(imageData.byteLength);

        console.log(`[ProfileManager] 图片 ${file.name}: 原始=${compressed.originalSize}B, 压缩后=${fileSize}B, 数据=${dataSize}B`);

        // 验证数据有效性
        if (isNaN(fileSize) || isNaN(dataSize)) {
          console.error(`[ProfileManager] Invalid data size:`, { fileSize, dataSize });
          throw new Error(`Invalid image data size: fileSize=${fileSize}, dataSize=${dataSize}`);
        }

        // 上传图片到 Irys
        let imageReceipt;
        try {
          imageReceipt = await irys.upload(imageData, {
            tags: [
              { name: "Content-Type", value: compressed.file.type },
              { name: "App-Name", value: "iSwipe" },
              { name: "Data-Type", value: "profile-image" },
              { name: "User-Address", value: this.userAddress },
              { name: "Original-Name", value: file.name },
              { name: "File-Size", value: fileSize.toString() }
            ]
          });
        } catch (uploadError: any) {
          console.error(`[ProfileManager] 图片上传失败: ${file.name}`, uploadError);

          // 如果是签名错误，提供更友好的错误信息
          if (uploadError.message?.includes('Invalid signature') ||
              uploadError.message?.includes('400')) {
            throw new Error(`图片上传失败：请重新连接钱包后重试。图片：${file.name}`);
          }

          throw new Error(`图片上传失败：${uploadError.message || uploadError}。图片：${file.name}`);
        }

        newImageIds.push(imageReceipt.id);
        console.log(`[ProfileManager] 新图片上传成功: ${imageReceipt.id}`);
      }
    }

    // 3. 处理图片：过滤删除的图片 + 添加新图片
    let existingImages = currentProfile.images || [];

    // 如果有删除的图片URL，从现有图片中过滤掉
    if (updates.deletedPhotoUrls && updates.deletedPhotoUrls.length > 0) {
      console.log(`[ProfileManager] 删除 ${updates.deletedPhotoUrls.length} 张图片`);
      existingImages = existingImages.filter(img => {
        const imageUrl = `https://gateway.irys.xyz/${img.id}`;
        return !updates.deletedPhotoUrls!.includes(imageUrl);
      });
      console.log(`[ProfileManager] 删除后剩余 ${existingImages.length} 张原有图片`);
    }

    // 添加新上传的图片
    const newImages = updates.imageFiles ? newImageIds.map((id, index) => ({
      id,
      filename: updates.imageFiles![index].name,
      contentType: updates.imageFiles![index].type,
      size: Math.floor(updates.imageFiles![index].size),
      uploadedAt: Date.now()
    })) : [];

    const allImages = [...existingImages, ...newImages];
    console.log(`[ProfileManager] 图片处理完成: 保留 ${existingImages.length} 张 + 新增 ${newImages.length} 张 = 总计 ${allImages.length} 张`);

    // 4. 创建更新后的资料数据
    const updatedProfile: ProfileData = {
      ...currentProfile,
      ...updates,
      images: allImages,
      updatedAt: Date.now()
    };

    // 移除 imageFiles 字段，因为它不应该保存到 JSON 中
    delete (updatedProfile as any).imageFiles;

    // 5. 上传新版本的资料
    const irys = await createIrysUploader();
    const profileJson = JSON.stringify(updatedProfile, null, 2);
    const profileData_uint8 = new TextEncoder().encode(profileJson);

    console.log(`[ProfileManager] 更新个人资料 JSON 数据:`, {
      'profileJson length': profileJson.length,
      'profileData_uint8.byteLength': profileData_uint8.byteLength,
      'images count': allImages.length
    });

    const receipt = await irys.upload(profileData_uint8, {
      tags: [
        { name: "Content-Type", value: "application/json" },
        { name: "App-Name", value: "iSwipe" },
        { name: "Data-Type", value: "profile" },
        { name: "User-Address", value: this.userAddress },
        { name: "Profile-Version", value: updatedProfile.version },
        { name: "Previous-Version", value: profileId }
      ]
    });

    console.log(`[ProfileManager] 个人资料更新成功: ${receipt.id}`);

    // 6. 更新数据库
    console.log(`[ProfileManager] 开始更新数据库，图片数量: ${allImages.length}`);
    try {
      const userRecord = {
        address: this.userAddress,
        profileId: receipt.id,
        displayName: updatedProfile.displayName,
        tagline: updatedProfile.tagline || "",
        bio: updatedProfile.bio || "",
        avatar: allImages.length > 0
          ? `https://gateway.irys.xyz/${allImages[0].id}`
          : undefined,
        minTip: updatedProfile.minTip,
        // 个人信息字段
        gender: updatedProfile.gender,
        age: updatedProfile.age ? parseInt(updatedProfile.age) : undefined,
        occupation: updatedProfile.occupation,
        education: updatedProfile.education,
        images: allImages.map((img, index) => ({
          irysId: img.id,
          url: `https://gateway.irys.xyz/${img.id}`,
          order: index
        }))
      };

      // 通过 API 更新数据库
      const dbResponse = await fetch('/api/v2/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update',
          ...userRecord
        })
      });

      if (dbResponse.ok) {
        console.log(`[ProfileManager] 已更新数据库用户: ${this.userAddress}`);
      } else {
        console.warn(`[ProfileManager] 数据库更新失败: ${dbResponse.status}`);
      }
    } catch (dbError) {
      console.error('[ProfileManager] 更新数据库失败:', dbError);
      // 数据库失败不阻止流程，但会影响心动广场显示
    }

    // 7. 生成 publicHash
    const publicHash = keccak256(textToUint8(receipt.id));

    return {
      profileId: receipt.id,
      publicHash
    };
  }

  /**
   * 更新个人资料（不包括图片）
   */
  async updateProfile(profileId: string, updates: {
    displayName?: string;
    tagline?: string;
    bio?: string;
    minTip?: string;
    // 新增个人信息字段
    gender?: string;
    age?: string;
    occupation?: string;
    education?: string;
  }): Promise<string> {
    // 1. 获取现有资料
    const currentProfile = await this.getProfileById(profileId);
    if (!currentProfile) {
      throw new Error("Cannot find existing profile");
    }

    // 2. 更新数据
    const updatedProfile: ProfileData = {
      ...currentProfile,
      ...updates,
      updatedAt: Date.now()
    };
    
    // 3. 上传新版本
    const irys = await createIrysUploader();
    const profileJson = JSON.stringify(updatedProfile, null, 2);
    const profileData_uint8 = new TextEncoder().encode(profileJson);

    console.log(`[ProfileManager] 更新个人资料 JSON 数据:`, {
      'profileJson length': profileJson.length,
      'profileData_uint8.byteLength': profileData_uint8.byteLength,
      'profileData_uint8 instanceof Uint8Array': profileData_uint8 instanceof Uint8Array
    });

    const receipt = await irys.upload(profileData_uint8, {
      tags: [
        { name: "Content-Type", value: "application/json" },
        { name: "App-Name", value: "iSwipe" },
        { name: "Data-Type", value: "profile" },
        { name: "User-Address", value: this.userAddress },
        { name: "Profile-Version", value: updatedProfile.version },
        { name: "Previous-Version", value: profileId }
      ]
    });

    console.log(`[ProfileManager] 个人资料更新成功: ${receipt.id}`);

    // Profile ID 现在通过数据库管理，不再使用本地存储

    return receipt.id;
  }

  /**
   * 添加图片到现有资料
   */
  async addImages(profileId: string, imageFiles: File[]): Promise<string> {
    // 1. 获取现有资料
    const currentProfile = await this.getProfileById(profileId);
    if (!currentProfile) {
      throw new Error("Cannot find existing profile");
    }

    // 2. 上传新图片
    const irys = await createIrysUploader();
    const newImages: ProfileImage[] = [];
    
    for (const file of imageFiles) {
      if (!isImageFile(file)) {
        throw new Error(`文件 ${file.name} 不是有效的图片格式`);
      }
      
      const compressed = await compressImage(file, { maxSizeKB: 100 });
      const imageData = new Uint8Array(await compressed.file.arrayBuffer());

      // 确保文件大小是整数
      const fileSize = Math.floor(compressed.file.size);

      const imageReceipt = await irys.upload(imageData, {
        tags: [
          { name: "Content-Type", value: compressed.file.type },
          { name: "App-Name", value: "iSwipe" },
          { name: "Data-Type", value: "profile-image" },
          { name: "User-Address", value: this.userAddress },
          { name: "Original-Name", value: file.name },
          { name: "File-Size", value: fileSize.toString() }
        ]
      });

      newImages.push({
        id: imageReceipt.id,
        filename: file.name,
        contentType: compressed.file.type,
        size: fileSize,
        uploadedAt: Date.now()
      });
    }
    
    // 3. 更新资料
    const updatedProfile: ProfileData = {
      ...currentProfile,
      images: [...currentProfile.images, ...newImages],
      updatedAt: Date.now()
    };
    
    const profileJson = JSON.stringify(updatedProfile, null, 2);
    const profileData_uint8 = new TextEncoder().encode(profileJson);
    const receipt = await irys.upload(profileData_uint8, {
      tags: [
        { name: "Content-Type", value: "application/json" },
        { name: "App-Name", value: "iSwipe" },
        { name: "Data-Type", value: "profile" },
        { name: "User-Address", value: this.userAddress },
        { name: "Profile-Version", value: updatedProfile.version },
        { name: "Previous-Version", value: profileId }
      ]
    });
    
    return receipt.id;
  }

  /**
   * 删除图片
   */
  async removeImages(profileId: string, imageIds: string[]): Promise<string> {
    const currentProfile = await this.getProfileById(profileId);
    if (!currentProfile) {
      throw new Error("Cannot find existing profile");
    }

    // 过滤掉要删除的图片
    const updatedProfile: ProfileData = {
      ...currentProfile,
      images: currentProfile.images.filter(img => !imageIds.includes(img.id)),
      updatedAt: Date.now()
    };
    
    const irys = await createIrysUploader();
    const profileJson = JSON.stringify(updatedProfile, null, 2);
    const profileData_uint8 = new TextEncoder().encode(profileJson);
    const receipt = await irys.upload(profileData_uint8, {
      tags: [
        { name: "Content-Type", value: "application/json" },
        { name: "App-Name", value: "iSwipe" },
        { name: "Data-Type", value: "profile" },
        { name: "User-Address", value: this.userAddress },
        { name: "Profile-Version", value: updatedProfile.version },
        { name: "Previous-Version", value: profileId }
      ]
    });
    
    return receipt.id;
  }

  /**
   * 获取当前用户的个人资料（无参数版本）
   */
  async getProfile(): Promise<ProfileData | null> {
    try {
      // 首先从数据库获取用户信息和profileId
      const response = await fetch(`/api/user-profile?user=${this.userAddress}`);
      if (!response.ok) {
        console.log(`[ProfileManager] 用户 ${this.userAddress} 没有资料`);
        return null;
      }

      const result = await response.json();
      if (!result.data) {
        return null;
      }

      // 构造ProfileData格式
      const profileData: ProfileData = {
        version: "1.0.0",
        displayName: result.data.displayName,
        tagline: result.data.tagline || "",
        bio: result.data.bio || "",
        minTip: result.data.minTip || "0.10",
        gender: result.data.gender,
        age: result.data.age?.toString(),
        occupation: result.data.occupation,
        education: result.data.education,
        images: result.data.images || [],
        createdAt: result.data.updatedAt || Date.now(),
        updatedAt: result.data.updatedAt || Date.now()
      };

      // 添加额外的字段用于ProfileCard
      (profileData as any).id = result.profileId;
      (profileData as any).images = result.photos?.map((url: string, index: number) => ({
        id: result.data.images?.[index]?.id || `img_${index}`,
        url: url
      })) || [];

      return profileData;
    } catch (error) {
      console.error("[ProfileManager] Failed to get profile:", error);
      return null;
    }
  }

  /**
   * 获取个人资料（通过profileId）
   */
  async getProfileById(profileId: string): Promise<ProfileData | null> {
    try {
      const response = await fetch(`https://gateway.irys.xyz/${profileId}`);
      if (!response.ok) {
        return null;
      }

      const profileData = await response.json();
      return profileData as ProfileData;
    } catch (error) {
      console.error("Failed to get profile:", error);
      return null;
    }
  }

  /**
   * 删除整个个人资料（创建删除标记）
   */
  async deleteProfile(profileId: string): Promise<string> {
    const irys = await createIrysUploader();
    const deleteMarker = {
      action: "delete",
      profileId,
      userAddress: this.userAddress,
      deletedAt: Date.now()
    };
    
    const deleteMarkerJson = JSON.stringify(deleteMarker);
    const deleteMarkerData = new TextEncoder().encode(deleteMarkerJson);
    const receipt = await irys.upload(deleteMarkerData, {
      tags: [
        { name: "Content-Type", value: "application/json" },
        { name: "App-Name", value: "iSwipe" },
        { name: "Data-Type", value: "profile-delete" },
        { name: "User-Address", value: this.userAddress },
        { name: "Target-Profile", value: profileId }
      ]
    });
    
    return receipt.id;
  }

  /**
   * 获取图片 URL
   */
  getImageUrl(imageId: string): string {
    return `https://gateway.irys.xyz/${imageId}`;
  }
}
