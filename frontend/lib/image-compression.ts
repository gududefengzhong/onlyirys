/**
 * 图片压缩工具
 * 用于处理大于 160KB 的图片文件
 */

export interface CompressionOptions {
  maxSizeKB?: number;
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  format?: 'jpeg' | 'png' | 'webp';
}

export interface CompressionResult {
  file: File;
  originalSize: number;
  compressedSize: number;
  compressionRatio: number;
  dimensions: {
    original: { width: number; height: number };
    compressed: { width: number; height: number };
  };
}

/**
 * 压缩图片文件
 */
export async function compressImage(
  file: File, 
  options: CompressionOptions = {}
): Promise<CompressionResult> {
  const {
    maxSizeKB = 100,
    maxWidth = 1920,
    maxHeight = 1080,
    quality = 0.8,
    format = 'jpeg'
  } = options;

  return new Promise((resolve, reject) => {
    const img = new Image();
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      reject(new Error('无法创建 Canvas 上下文'));
      return;
    }

    img.onload = () => {
      const originalWidth = img.width;
      const originalHeight = img.height;

      // 计算新的尺寸，保持宽高比
      let { width, height } = calculateNewDimensions(
        originalWidth, 
        originalHeight, 
        maxWidth, 
        maxHeight
      );

      canvas.width = width;
      canvas.height = height;

      // 绘制压缩后的图片
      ctx.drawImage(img, 0, 0, width, height);

      // 尝试不同的质量设置来达到目标文件大小
      compressToTargetSize(canvas, format, quality, maxSizeKB * 1024)
        .then(blob => {
          // 验证 blob 有效性
          if (!blob || blob.size === 0) {
            throw new Error('压缩后的 Blob 无效');
          }

          const compressedFile = new File(
            [blob],
            `compressed_${file.name.replace(/\.[^/.]+$/, '')}.${format}`,
            { type: `image/${format}` }
          );

          // 验证 File 对象有效性
          if (!compressedFile || compressedFile.size === 0) {
            throw new Error('压缩后的 File 对象无效');
          }

          const result: CompressionResult = {
            file: compressedFile,
            originalSize: Math.floor(file.size),
            compressedSize: Math.floor(blob.size),
            compressionRatio: Math.round((1 - blob.size / file.size) * 100),
            dimensions: {
              original: { width: originalWidth, height: originalHeight },
              compressed: { width, height }
            }
          };

          // 最终验证
          if (isNaN(result.originalSize) || isNaN(result.compressedSize)) {
            throw new Error(`压缩结果数据无效: originalSize=${result.originalSize}, compressedSize=${result.compressedSize}`);
          }

          console.log('[compressImage] 压缩完成:', {
            originalSize: result.originalSize,
            compressedSize: result.compressedSize,
            fileSize: compressedFile.size,
            ratio: result.compressionRatio
          });

          resolve(result);
        })
        .catch(reject);
    };

    img.onerror = () => {
      reject(new Error('无法加载图片'));
    };

    // 读取文件
    const reader = new FileReader();
    reader.onload = (e) => {
      img.src = e.target?.result as string;
    };
    reader.onerror = () => {
      reject(new Error('无法读取文件'));
    };
    reader.readAsDataURL(file);
  });
}

/**
 * 计算新的图片尺寸，保持宽高比
 */
function calculateNewDimensions(
  originalWidth: number,
  originalHeight: number,
  maxWidth: number,
  maxHeight: number
): { width: number; height: number } {
  let width = originalWidth;
  let height = originalHeight;

  // 如果图片尺寸超过最大限制，按比例缩放
  if (width > maxWidth) {
    height = (height * maxWidth) / width;
    width = maxWidth;
  }

  if (height > maxHeight) {
    width = (width * maxHeight) / height;
    height = maxHeight;
  }

  return { width: Math.round(width), height: Math.round(height) };
}

/**
 * 压缩到目标文件大小
 */
async function compressToTargetSize(
  canvas: HTMLCanvasElement,
  format: string,
  initialQuality: number,
  targetSize: number
): Promise<Blob> {
  let quality = initialQuality;
  let blob: Blob | null = null;

  // 最多尝试 10 次
  for (let i = 0; i < 10; i++) {
    blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => {
          if (result) {
            resolve(result);
          } else {
            reject(new Error('Canvas toBlob 返回 null'));
          }
        },
        `image/${format}`,
        quality
      );
    });

    if (!blob) {
      throw new Error('图片压缩失败：无法生成 Blob');
    }

    if (Math.floor(blob.size) <= targetSize || quality <= 0.1) {
      break;
    }

    // 降低质量
    quality -= 0.1;
  }

  if (!blob) {
    throw new Error('图片压缩失败：无法生成有效的 Blob');
  }

  return blob;
}

/**
 * 检查文件是否需要压缩
 */
export function needsCompression(file: File, maxSizeKB: number = 100): boolean {
  return file.size > maxSizeKB * 1024;
}

/**
 * 检查文件是否为图片
 */
export function isImageFile(file: File): boolean {
  return file.type.startsWith('image/');
}

/**
 * 格式化文件大小
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * 创建大图片用于测试 (生成指定大小的测试图片)
 */
export async function createLargeTestImage(targetSizeKB: number = 200): Promise<File> {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  
  if (!ctx) {
    throw new Error('无法创建 Canvas 上下文');
  }

  // 估算需要的尺寸来达到目标文件大小
  const estimatedSize = Math.sqrt(targetSizeKB * 1024 / 3); // 粗略估算
  canvas.width = Math.max(800, estimatedSize);
  canvas.height = Math.max(600, estimatedSize);

  // 创建彩色渐变图案
  const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  gradient.addColorStop(0, '#FF6B6B');
  gradient.addColorStop(0.25, '#4ECDC4');
  gradient.addColorStop(0.5, '#45B7D1');
  gradient.addColorStop(0.75, '#96CEB4');
  gradient.addColorStop(1, '#FFEAA7');

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // 添加一些随机噪点来增加文件大小
  for (let i = 0; i < 1000; i++) {
    ctx.fillStyle = `rgb(${Math.random() * 255}, ${Math.random() * 255}, ${Math.random() * 255})`;
    ctx.fillRect(
      Math.random() * canvas.width,
      Math.random() * canvas.height,
      Math.random() * 10,
      Math.random() * 10
    );
  }

  // 添加文字
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '48px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('iSwipe 测试图片', canvas.width / 2, canvas.height / 2);
  ctx.font = '24px Arial';
  ctx.fillText(`目标大小: ${targetSizeKB}KB`, canvas.width / 2, canvas.height / 2 + 60);

  const blob = await new Promise<Blob>((resolve) => {
    canvas.toBlob((result) => resolve(result!), 'image/png', 1.0);
  });

  return new File([blob], `test-large-${targetSizeKB}kb.png`, { type: 'image/png' });
}
