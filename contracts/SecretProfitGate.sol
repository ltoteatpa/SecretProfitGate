// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, ebool, euint64, externalEuint64} from "@fhevm/solidity/lib/FHE.sol";

import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/**
 * @title SecretProfitGate
 * @notice Confidential eligibility check for Pro League access based on encrypted PnL
 */
contract SecretProfitGate is ZamaEthereumConfig {
    /* ========= Ownable ========= */

    address public owner;

    modifier onlyOwner() {
        require(msg.sender == owner, "Not owner");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    function transferOwnership(address newOwner) external onlyOwner {
        require(newOwner != address(0), "zero owner");
        owner = newOwner;
    }

    /* ========= Reentrancy Guard ========= */

    uint256 private _locked = 1;
    modifier nonReentrant() {
        require(_locked == 1, "reentrancy");
        _locked = 2;
        _;
        _locked = 1;
    }

    /* ========= Encrypted Pro-League Threshold ========= */

    euint64 private eMinPnL;

    event ThresholdUpdated(bytes32 thresholdHandle);

    /**
     * @notice Owner sets encrypted minimum PnL for Pro League
     */
    function setMinPnL(externalEuint64 _minPnL, bytes calldata proof) external onlyOwner {
        eMinPnL = FHE.fromExternal(_minPnL, proof);

        FHE.allowThis(eMinPnL);
        FHE.makePubliclyDecryptable(eMinPnL);

        emit ThresholdUpdated(FHE.toBytes32(eMinPnL));
    }

    /* ========= User Applications ========= */

    struct Application {
        euint64 ePnL;
        ebool eEligible;
        bool decided;
    }

    mapping(address => Application) private applications;

    event EligibilityChecked(address indexed user, bytes32 decisionHandle);

    /**
     * @notice User submits encrypted PnL and gets eligibility result
     */
    function submitPnL(externalEuint64 encPnL, bytes calldata proof) external nonReentrant {
        Application storage A = applications[msg.sender];

        euint64 eUserPnL = FHE.fromExternal(encPnL, proof);

        // Access control
        FHE.allowThis(eUserPnL);
        FHE.allow(eUserPnL, msg.sender);

        // PnL >= threshold
        ebool eligible = FHE.ge(eUserPnL, eMinPnL);

        A.ePnL = eUserPnL;
        FHE.allowThis(A.ePnL);

        A.eEligible = eligible;
        FHE.allowThis(A.eEligible);

        A.decided = true;

        // Public result
        FHE.makePubliclyDecryptable(A.eEligible);

        emit EligibilityChecked(msg.sender, FHE.toBytes32(A.eEligible));
    }

    /* ========= Getters (handles only) ========= */

    /**
     * @notice Public eligibility result (eligible / not)
     */
    function getEligibilityHandle(address user) external view returns (bytes32) {
        Application storage A = applications[user];
        if (!A.decided) return bytes32(0);
        return FHE.toBytes32(A.eEligible);
    }

    /**
     * @notice User can privately decrypt their own submitted PnL
     */
    function getMyPnLHandle() external view returns (bytes32) {
        return FHE.toBytes32(applications[msg.sender].ePnL);
    }
}
