import { compressImage, needsCompression, isImageFile } from "./image-compression";

export interface ProcessedImage {
  file: File;
  wasCompressed: boolean;
}

export interface PreparedImage {
  file: File;
  wasCompressed: boolean;
  wasBlurred: boolean;
}

const TARGET_SIZE_KB = 100; // 统一使用 100KB

export async function compressImageIfNeeded(
  file: File,
  targetBytes: number = TARGET_SIZE_KB * 1024
): Promise<ProcessedImage> {
  // 检查是否为图片文件
  if (!isImageFile(file)) {
    throw new Error("请选择图片文件");
  }

  // 如果文件大小符合要求，直接返回
  if (!needsCompression(file, TARGET_SIZE_KB)) {
    return { file, wasCompressed: false };
  }

  try {
    // 使用智能压缩系统
    const result = await compressImage(file, {
      maxSizeKB: TARGET_SIZE_KB,
      maxWidth: 1920,
      maxHeight: 1080,
      quality: 0.8,
      format: 'jpeg'
    });

    return {
      file: result.file,
      wasCompressed: true
    };
  } catch (error) {
    throw new Error(`图片压缩失败: ${error instanceof Error ? error.message : '未知错误'}`);
  }
}

export async function preparePublicImage(
  file: File,
  targetBytes: number = TARGET_SIZE_KB * 1024
): Promise<PreparedImage> {
  const processed = await compressImageIfNeeded(file, targetBytes);
  return {
    file: processed.file,
    wasCompressed: processed.wasCompressed,
    wasBlurred: false
  };
}
