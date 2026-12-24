import { expect, test } from "bun:test";
import { num } from "starknet";
import { deriveKeyPairFromSeedPhrase, getAccountAddresses } from "./addresses";
import { getDefaultDerivationPaths } from "./upgradeService";

const addressesOf = (pubKey: string) => getAccountAddresses(pubKey).map(({ address }) => num.toHex(address));

// Owner keys and addresses of accounts deployed on Starknet mainnet, read from the chain.
test.each([
  ["v0.2.0, old proxy", "0x5442aad70072f940ee5a4d292265447c5bc9ed8584b843dbada51e530872dda", "0x21e67201c5e14c64ab3e08f02218d43fdda62c9ed72d6ed814af8cf8c67fc9"],
  ["v0.2.1, old proxy", "0x40c639cc54944612875a98f297676a74c26fb575f38a2f3017440557ef2aabf", "0x9fe2788d4b301b2dce31f9f50723bb9b553afff96459627025f2bad740284e"],
  ["v0.2.2, new proxy", "0x49ec96f8467bd91dade45506df8862891f598490c37808b797e0050a0cdc5f9", "0x70da00b95779033b866d9dfc9bd117b1f42df46e7a8160073a8862c8cb258cf"],
  ["v0.2.3.1, new proxy", "0x624b9a55a6f8c546f477d786e5b41ac586410ac659c77d7fdfd364282499913", "0x641e9fa0766c6887f90942c8c7238453958ad33885156fb9a39169fc5a9a477"],
  ["v0.3.0", "0x4198228f4a95ec88eb06d52f56ad76acf00791642d68cd6355b8b97190244c1", "0x84ed87cd02b8d0414b52fbe7db2dc721f21dd99e19e30ed45300e4ff470be0"],
  ["v0.3.1", "0x7435eaab80dc29324c847d6b00a6948976682828f1cc38d1a4ae06fbaf47a15", "0x858268c31d0d7288ff625d730b1f37d8334cf2385ea589dc2dbeef2906617"],
])("finds a mainnet account created on %s", (_version, pubKey, address) => {
  expect(addressesOf(pubKey)).toContain(address);
});

// Public test phrases whose accounts are deployed on mainnet.
test.each([
  ["abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about", 1, "0x591960a2eae4798de21771480cede3ce3c17cbeeda9b3b988cfadd2e8db16a4"],
  ["test test test test test test test test test test test junk", 0, "0x42a676b6b29db00fdd59342c671340d42d6f64e11afff6c841a55dc02541a4d"],
])("finds the v0.4.0 account of seed phrase '%s'", (seedPhrase, index, address) => {
  const { pubKey } = deriveKeyPairFromSeedPhrase(seedPhrase, getDefaultDerivationPaths().newPath, index);
  expect(addressesOf(pubKey)).toContain(address);
});
