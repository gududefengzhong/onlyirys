// SPDX-License-Identifier: MIT
pragma solidity ^0.8.23;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract HeartLinkLike is Ownable, ReentrancyGuard {
    struct Profile {
        bytes32 publicDataHash;
        uint256 minTip;
    }

    uint256 public constant BASE_MIN_TIP = 0.1 ether; // 0.1 IRYS
    uint256 public constant BONUS_MIN_TIP = 0.2 ether; // 0.2 IRYS when liker已超 50 次
    uint256 public constant DAILY_FREE_LIKES = 50;
    uint256 public constant PLATFORM_FEE_BPS = 2000; // 20%
    uint256 public constant BPS_DENOMINATOR = 10_000;
    uint256 public constant WITHDRAW_THRESHOLD = 1 ether; // 1 IRYS

    event ProfileUpdated(address indexed user, bytes32 publicHash, uint256 minTip);
    event LikePaid(
        address indexed liker,
        address indexed creator,
        uint256 amount,
        uint256 platformFee,
        uint256 rewardShare
    );
    event Matched(address indexed userA, address indexed userB, uint256 latestAmount);
    event RewardsWithdrawn(address indexed user, uint256 amount);
    event MessagePointer(address indexed from, address indexed to, string conversationId, string irysId);

    mapping(address => Profile) public profiles;
    mapping(address => uint256) public lastLikeDay;
    mapping(address => uint256) public likesToday;
    mapping(address => uint256) public pendingRewards;
    mapping(address => mapping(address => bool)) public hasLiked;
    mapping(address => mapping(address => bool)) public hasMatched;

    constructor(address owner_) Ownable(owner_) {}

    function setProfile(bytes32 publicHash, uint256 minTip) external {
        uint256 minAllowed = minTip < BASE_MIN_TIP ? BASE_MIN_TIP : minTip;
        profiles[msg.sender] = Profile({publicDataHash: publicHash, minTip: minAllowed});

        emit ProfileUpdated(msg.sender, publicHash, minAllowed);
    }

    function getRequiredTip(address liker, address target) public view returns (uint256) {
        Profile memory profile = profiles[target];
        require(profile.publicDataHash != bytes32(0), "profile missing");

        uint256 dayNumber = block.timestamp / 1 days;
        uint256 likeCount = likesToday[liker];
        if (lastLikeDay[liker] != dayNumber) {
            likeCount = 0;
        }

        uint256 dynamicMin = likeCount >= DAILY_FREE_LIKES ? BONUS_MIN_TIP : BASE_MIN_TIP;
        if (profile.minTip > dynamicMin) {
            return profile.minTip;
        }
        return dynamicMin;
    }

    function like(address target) external payable nonReentrant {
        require(target != address(0), "target required");
        Profile memory targetProfile = profiles[target];
        require(targetProfile.publicDataHash != bytes32(0), "profile missing");
        require(msg.sender != target, "self like not allowed");

        uint256 dayNumber = block.timestamp / 1 days;
        if (lastLikeDay[msg.sender] != dayNumber) {
            lastLikeDay[msg.sender] = dayNumber;
            likesToday[msg.sender] = 0;
        }

        uint256 requiredTip = likesToday[msg.sender] >= DAILY_FREE_LIKES ? BONUS_MIN_TIP : BASE_MIN_TIP;
        if (targetProfile.minTip > requiredTip) {
            requiredTip = targetProfile.minTip;
        }

        require(msg.value >= requiredTip, "tip too low");

        likesToday[msg.sender] += 1;

        uint256 platformFee = (msg.value * PLATFORM_FEE_BPS) / BPS_DENOMINATOR;
        uint256 rewardShare = msg.value - platformFee;

        pendingRewards[target] += rewardShare;

        (bool feeTransferSuccess, ) = payable(owner()).call{value: platformFee}("");
        require(feeTransferSuccess, "fee transfer failed");

        if (!hasLiked[msg.sender][target]) {
            hasLiked[msg.sender][target] = true;

            if (hasLiked[target][msg.sender] && !hasMatched[msg.sender][target]) {
                hasMatched[msg.sender][target] = true;
                hasMatched[target][msg.sender] = true;
                emit Matched(msg.sender, target, msg.value);
            }
        }

        emit LikePaid(msg.sender, target, msg.value, platformFee, rewardShare);
    }

    function withdrawRewards() external nonReentrant {
        uint256 rewards = pendingRewards[msg.sender];
        require(rewards > 0, "no rewards");

        pendingRewards[msg.sender] = 0;

        (bool success, ) = payable(msg.sender).call{value: rewards}("");
        require(success, "withdraw failed");

        emit RewardsWithdrawn(msg.sender, rewards);
    }

    function pushMessage(address to, string memory conversationId, string memory irysId) external {
        require(to != address(0), "recipient required");
        require(bytes(conversationId).length > 0, "conversation ID required");
        require(bytes(irysId).length > 0, "Irys ID required");
        emit MessagePointer(msg.sender, to, conversationId, irysId);
    }
}
