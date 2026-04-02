/**
 * 服务器端 Irys 操作 API
 * 
 * 这个 API 端点专门处理需要服务器端 Irys SDK 的操作
 * 避免在客户端代码中导入服务器端依赖
 */

import { NextRequest, NextResponse } from 'next/server';
import { Uploader } from "@irys/upload";
import { Ethereum } from "@irys/upload-ethereum";

// 服务器端 Irys 实例缓存
let serverIrysInstance: any = null;

/**
 * 获取服务器端 Irys 实例
 */
async function getServerIrys() {
  if (serverIrysInstance) {
    return serverIrysInstance;
  }

  try {
    const privateKey = process.env.IRYS_PRIVATE_KEY;
    if (!privateKey) {
      throw new Error('IRYS_PRIVATE_KEY environment variable is required');
    }

    console.log('[IrysServerAPI] 初始化服务器端 Irys 客户端...');
    const irys = await Uploader(Ethereum).withWallet(privateKey);
    console.log(`[IrysServerAPI] 服务器端 Irys 初始化成功，地址: ${irys.address}`);
    
    serverIrysInstance = irys;
    return irys;
  } catch (error) {
    console.error('[IrysServerAPI] 服务器端 Irys 初始化失败:', error);
    throw error;
  }
}

/**
 * POST /api/irys-server
 * 
 * 支持的操作：
 * - upload: 上传数据
 * - generateFolder: 生成 manifest
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, data, options } = body;

    const irys = await getServerIrys();

    switch (action) {
      case 'upload': {
        const { content, tags } = data;
        
        // 转换数据格式
        let uploadData: Buffer;
        if (content instanceof Uint8Array) {
          uploadData = Buffer.from(content);
        } else if (typeof content === 'string') {
          uploadData = Buffer.from(content);
        } else {
          uploadData = Buffer.from(JSON.stringify(content));
        }

        const result = await irys.upload(uploadData, { tags: tags || [] });
        
        console.log(`[IrysServerAPI] 上传成功: ${result.id}`);
        return NextResponse.json({
          success: true,
          id: result.id
        });
      }

      case 'generateFolder': {
        const { items } = data;
        
        // 转换 Map 格式
        const itemsMap = new Map(Object.entries(items));
        
        let manifest: any;
        
        // 检查是否有 generateFolder 方法
        if (typeof irys.generateFolder === 'function') {
          manifest = await irys.generateFolder({ items: itemsMap });
        } else {
          // 手动创建 manifest 结构
          manifest = {
            manifest: "arweave/paths",
            version: "0.1.0",
            index: {
              path: "metadata.json"
            },
            paths: {} as Record<string, { id: string }>
          };
          
          // 添加路径映射
          for (const [path, id] of itemsMap.entries()) {
            manifest.paths[path] = { id };
          }
        }
        
        console.log('[IrysServerAPI] 生成 manifest 结构:', manifest);
        return NextResponse.json({
          success: true,
          manifest
        });
      }

      case 'uploadManifest': {
        const { manifest, tags } = data;
        
        const manifestData = JSON.stringify(manifest);
        const manifestBytes = Buffer.from(manifestData);
        
        const result = await irys.upload(manifestBytes, { tags: tags || [] });
        
        console.log(`[IrysServerAPI] Manifest 上传成功: ${result.id}`);
        return NextResponse.json({
          success: true,
          id: result.id
        });
      }

      default:
        return NextResponse.json({
          success: false,
          error: `不支持的操作: ${action}`
        }, { status: 400 });
    }

  } catch (error) {
    console.error('[IrysServerAPI] 操作失败:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : '服务器端 Irys 操作失败'
    }, { status: 500 });
  }
}

/**
 * GET /api/irys-server
 * 
 * 获取服务器端 Irys 状态信息
 */
export async function GET() {
  try {
    const irys = await getServerIrys();
    
    return NextResponse.json({
      success: true,
      address: irys.address,
      status: 'ready'
    });
  } catch (error) {
    console.error('[IrysServerAPI] 获取状态失败:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : '服务器端 Irys 不可用'
    }, { status: 500 });
  }
}
