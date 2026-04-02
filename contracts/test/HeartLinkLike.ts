import { expect } from "chai";
import { ethers } from "hardhat";

describe("HeartLinkLike", function () {
  const BASE_TIP = ethers.parseEther("0.1");
  const BONUS_TIP = ethers.parseEther("0.2");

  async function deployFixture() {
    const [owner, alice, bob] = await ethers.getSigners();
    const factory = await ethers.getContractFactory("HeartLinkLike");
    const contract = await factory.deploy(owner.address);

    const publicHashAlice = ethers.keccak256(ethers.randomBytes(32));
    const publicHashBob = ethers.keccak256(ethers.randomBytes(32));

    await contract.connect(alice).setProfile(publicHashAlice, 0);
    await contract.connect(bob).setProfile(publicHashBob, 0);

    return { contract, owner, alice, bob, publicHashAlice, publicHashBob };
  }

  it("splits like payment and tracks pending rewards", async () => {
    const { contract, owner, alice, bob } = await deployFixture();

    await expect(() =>
      contract.connect(alice).like(bob.address, { value: BASE_TIP })
    ).to.changeEtherBalances(
      [owner, contract],
      [BASE_TIP * 2n / 10n, BASE_TIP * 8n / 10n]
    );

    const pending = await contract.pendingRewards(bob.address);
    expect(pending).to.equal(BASE_TIP * 8n / 10n);
  });

  it("requires double tip after 50 daily likes and allows reward withdrawal", async () => {
    const { contract, owner, alice, bob } = await deployFixture();

    for (let i = 0; i < 50; i += 1) {
      await contract.connect(alice).like(bob.address, { value: BASE_TIP });
    }

    await expect(
      contract.connect(alice).like(bob.address, { value: BASE_TIP })
    ).to.be.revertedWith("tip too low");

    await expect(() =>
      contract.connect(alice).like(bob.address, { value: BONUS_TIP })
    ).to.changeEtherBalances(
      [owner, contract],
      [BONUS_TIP * 2n / 10n, BONUS_TIP * 8n / 10n]
    );

    const pending = await contract.pendingRewards(bob.address);
    expect(pending).to.be.gte(ethers.parseEther("1"));

    await expect(() =>
      contract.connect(bob).withdrawRewards()
    ).to.changeEtherBalances([contract, bob], [-pending, pending]);

    expect(await contract.pendingRewards(bob.address)).to.equal(0);
  });

  it("emits Matched when both users like each other", async () => {
    const { contract, alice, bob } = await deployFixture();

    await contract.connect(alice).like(bob.address, { value: BASE_TIP });

    await expect(contract.connect(bob).like(alice.address, { value: BASE_TIP }))
      .to.emit(contract, "Matched")
      .withArgs(bob.address, alice.address, BASE_TIP);
  });
});
