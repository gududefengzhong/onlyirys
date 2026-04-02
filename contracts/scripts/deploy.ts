import { ethers, network } from "hardhat";
import fs from "fs";
import path from "path";

interface DeploymentInfo {
  network: string;
  contractAddress: string;
  deployerAddress: string;
  blockNumber: number;
  transactionHash: string;
  timestamp: number;
  gasUsed: string;
  gasPrice: string;
}

async function main() {
  const [deployer] = await ethers.getSigners();

  console.log("🚀 开始部署 HeartLinkLike 合约");
  console.log("📍 网络:", network.name);
  console.log("👤 部署账户:", deployer.address);

  // 检查账户余额
  const balance = await ethers.provider.getBalance(deployer.address);
  console.log("💰 账户余额:", ethers.formatEther(balance), "ETH");

  if (balance < ethers.parseEther("0.01")) {
    console.warn("⚠️  警告: 账户余额较低，可能无法完成部署");
  }

  console.log("\n📦 部署合约中...");
  const factory = await ethers.getContractFactory("HeartLinkLike");
  const contract = await factory.deploy(deployer.address);

  console.log("⏳ 等待部署确认...");
  const deploymentReceipt = await contract.waitForDeployment();
  const contractAddress = await contract.getAddress();

  // 获取部署交易信息
  const deployTx = contract.deploymentTransaction();
  const receipt = await deployTx?.wait();

  console.log("\n✅ 部署成功!");
  console.log("📍 合约地址:", contractAddress);
  console.log("🔗 交易哈希:", deployTx?.hash);
  console.log("⛽ Gas 使用:", receipt?.gasUsed.toString());
  console.log("💸 Gas 价格:", ethers.formatUnits(deployTx?.gasPrice || 0, "gwei"), "Gwei");
  console.log("🏗️  区块号:", receipt?.blockNumber);

  // 验证合约部署
  console.log("\n🔍 验证合约部署...");
  const code = await ethers.provider.getCode(contractAddress);
  if (code === "0x") {
    throw new Error("合约部署失败：没有找到合约代码");
  }
  console.log("✅ 合约代码验证成功");

  // 测试基本功能
  console.log("\n🧪 测试基本功能...");
  try {
    // 测试常量读取
    const baseTip = await contract.BASE_MIN_TIP();
    const platformFee = await contract.PLATFORM_FEE_BPS();
    console.log("📊 基础 Tip:", ethers.formatEther(baseTip), "ETH");
    console.log("📊 平台费率:", platformFee.toString(), "bps (", platformFee / 100n, "%)");

    // 测试 owner 设置
    const owner = await contract.owner();
    console.log("👑 合约所有者:", owner);
    console.log("✅ 基本功能测试通过");
  } catch (error) {
    console.error("❌ 基本功能测试失败:", error);
  }

  // 保存部署信息
  const deploymentInfo: DeploymentInfo = {
    network: network.name,
    contractAddress,
    deployerAddress: deployer.address,
    blockNumber: receipt?.blockNumber || 0,
    transactionHash: deployTx?.hash || "",
    timestamp: Math.floor(Date.now() / 1000),
    gasUsed: receipt?.gasUsed.toString() || "0",
    gasPrice: deployTx?.gasPrice?.toString() || "0"
  };

  // 创建部署记录文件
  const deploymentsDir = path.join(__dirname, "../deployments");
  if (!fs.existsSync(deploymentsDir)) {
    fs.mkdirSync(deploymentsDir, { recursive: true });
  }

  const deploymentFile = path.join(deploymentsDir, `${network.name}.json`);
  fs.writeFileSync(deploymentFile, JSON.stringify(deploymentInfo, null, 2));
  console.log("\n💾 部署信息已保存到:", deploymentFile);

  // 生成前端配置
  const frontendConfig = {
    NEXT_PUBLIC_HEARTLINK_ADDRESS: contractAddress,
    NEXT_PUBLIC_NETWORK: network.name,
    NEXT_PUBLIC_BLOCK_NUMBER: receipt?.blockNumber || 0
  };

  const configFile = path.join(__dirname, "../../frontend/.env.deployment");
  const configContent = Object.entries(frontendConfig)
    .map(([key, value]) => `${key}=${value}`)
    .join('\n');

  fs.writeFileSync(configFile, configContent);
  console.log("⚙️  前端配置已生成:", configFile);

  console.log("\n🎉 部署完成!");
  console.log("📋 下一步操作:");
  console.log("1. 更新前端 .env.local 文件中的合约地址");
  console.log("2. 在区块浏览器上验证合约源码");
  console.log("3. 测试合约功能");

  if (network.name !== "hardhat" && network.name !== "localhost") {
    console.log("\n🔗 区块浏览器链接:");
    if (network.name === "irysTestnet") {
      console.log(`https://testnet-explorer.irys.xyz/address/${contractAddress}`);
    } else if (network.name.includes("polygon") || network.name.includes("matic")) {
      console.log(`https://polygonscan.com/address/${contractAddress}`);
    } else if (network.name.includes("arbitrum")) {
      console.log(`https://arbiscan.io/address/${contractAddress}`);
    } else {
      console.log(`https://etherscan.io/address/${contractAddress}`);
    }
  }
}

main().catch((error) => {
  console.error("❌ 部署失败:", error);
  process.exitCode = 1;
});
