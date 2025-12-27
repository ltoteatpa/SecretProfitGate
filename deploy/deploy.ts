import { DeployFunction } from "hardhat-deploy/types";
import { HardhatRuntimeEnvironment } from "hardhat/types";

const func: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const { deployer } = await hre.getNamedAccounts();
  const { deploy } = hre.deployments;

  const deployedSecretProfitGate = await deploy("SecretProfitGate", {
    from: deployer,
    log: true,
  });

  console.log(`SecretProfitGate contract: `, deployedSecretProfitGate.address);
};
export default func;
func.id = "deploy_secretProfitGate"; // id required to prevent reexecution
func.tags = ["SecretProfitGate"];
