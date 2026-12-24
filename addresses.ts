import { hexToBytes } from "@noble/hashes/utils";
import { HDKey } from "@scure/bip32";
import { HDNodeWallet } from "ethers";
import {
  CairoCustomEnum,
  CairoOption,
  CairoOptionVariant,
  CallData,
  ec,
  encode,
  hash,
  num,
} from "starknet";
import {
  v0_2_0_implementationAddress,
  v0_2_0_implementationClassHash,
  v0_2_0_proxyClassHash,
  v0_2_1_implementationAddress,
  v0_2_1_implementationClassHash,
  v0_2_2_implementationAddress,
  v0_2_2_implementationClassHash,
  v0_2_2_proxyClassHash,
  v0_2_3_0_implementationClassHash,
  v0_2_3_1_implementationClassHash,
  v0_3_0_implementationClassHash,
  v0_3_1_implementationClassHash,
  v0_4_0_implementationClassHash,
} from "./upgradeService";

export interface AccountAddress {
  address: string;
  source: string;
}

export function deriveKeyPairFromSeedPhrase(seedPhrase: string, derivationPath: string, index: number) {
  const ethersWallet = HDNodeWallet.fromPhrase(seedPhrase);
  return deriveKeyPair(ethersWallet.privateKey, derivationPath, index);
}

/** Every address an Argent account without a guardian could have for this public key. */
export function getAccountAddresses(pubKey: string): AccountAddress[] {
  const addressOf = (classHash: string, constructorCalldata: string[]) =>
    hash.calculateContractAddressFromHash(pubKey, classHash, constructorCalldata, 0);

  // The first proxy takes only the address of a deployed implementation contract.
  const oldProxy = [
    v0_2_0_implementationAddress,
    v0_2_1_implementationAddress,
    v0_2_2_implementationAddress,
  ].map((implementation) => ({
    source: "old v0.2 proxy",
    address: addressOf(v0_2_0_proxyClassHash, CallData.compile([implementation])),
  }));

  // The second proxy takes an implementation class hash and the call that sets the owner.
  const newProxy = [
    v0_2_0_implementationClassHash,
    v0_2_1_implementationClassHash,
    v0_2_2_implementationClassHash,
    v0_2_3_0_implementationClassHash,
    v0_2_3_1_implementationClassHash,
  ].map((implementation) => ({
    source: "new v0.2 proxy",
    address: addressOf(
      v0_2_2_proxyClassHash,
      CallData.compile({
        implementation,
        selector: hash.getSelectorFromName("initialize"),
        calldata: CallData.compile({ signer: pubKey, guardian: "0" }),
      }),
    ),
  }));

  const noProxy = [
    v0_3_0_implementationClassHash,
    v0_3_1_implementationClassHash,
    v0_4_0_implementationClassHash,
  ].map((classHash) => ({
    source: "direct account class",
    address: addressOf(classHash, getConstructorCalldata(classHash, pubKey)),
  }));

  return [...oldProxy, ...newProxy, ...noProxy];
}

// v0.4.0 takes (owner: Signer, guardian: Option<Signer>). v0.3 takes two felts.
function getConstructorCalldata(classHash: string, pubKey: string) {
  if (classHash === v0_4_0_implementationClassHash) {
    return CallData.compile({
      owner: new CairoCustomEnum({ Starknet: { pubkey: pubKey } }),
      guardian: new CairoOption(CairoOptionVariant.None),
    });
  }
  return CallData.compile({ signer: pubKey, guardian: "0" });
}

function deriveKeyPair(secret: string, derivationPath: string, index: number) {
  const hex = encode.removeHexPrefix(num.toHex(secret));
  const sanitized = encode.sanitizeBytes(hex, 2);
  const masterNode = HDKey.fromMasterSeed(hexToBytes(sanitized));

  const derivationPathWithIndex = `${derivationPath}/${index}`;
  const childNode = masterNode.derive(derivationPathWithIndex);

  if (!childNode.privateKey) {
    throw new Error("childNode.privateKey is undefined");
  }

  const groundKey = ec.starkCurve.grindKey(childNode.privateKey);

  return {
    pk: encode.addHexPrefix(groundKey),
    pubKey: encode.sanitizeHex(ec.starkCurve.getStarkKey(groundKey)),
  };
}
