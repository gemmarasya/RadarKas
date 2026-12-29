export type WalletType = "bank" | "ewallet" | "cash";
export type WalletPurpose = "tabungan" | "deposito" | "investasi" | "harian";

export interface WalletCatalogEntry {
  id: string;
  label: string;
  type: WalletType;
  keywords: string[];
}

export const WALLET_PURPOSES: Array<{
  value: WalletPurpose;
  label: string;
  description: string;
}> = [
  { value: "harian", label: "Harian", description: "Belanja & pengeluaran sehari-hari" },
  { value: "tabungan", label: "Tabungan", description: "Dana darurat & simpanan" },
  { value: "deposito", label: "Deposito", description: "Simpanan berjangka" },
  { value: "investasi", label: "Investasi", description: "Dana investasi & aset" },
];

export const WALLET_CATALOG: WalletCatalogEntry[] = [
  // Tunai
  { id: "tunai", label: "Tunai", type: "cash", keywords: ["cash", "uang tunai", "dompet"] },

  // Bank Indonesia
  { id: "bca", label: "BCA", type: "bank", keywords: ["bank central asia", "tahapan"] },
  { id: "mandiri", label: "Mandiri", type: "bank", keywords: ["bank mandiri", "livin"] },
  { id: "bri", label: "BRI", type: "bank", keywords: ["bank rakyat indonesia", "brimo"] },
  { id: "bni", label: "BNI", type: "bank", keywords: ["bank negara indonesia", "wondr"] },
  { id: "bsi", label: "BSI", type: "bank", keywords: ["bank syariah indonesia", "syariah"] },
  { id: "cimb", label: "CIMB Niaga", type: "bank", keywords: ["octo", "cimb"] },
  { id: "permata", label: "Permata", type: "bank", keywords: ["bank permata", "permatame"] },
  { id: "danamon", label: "Danamon", type: "bank", keywords: ["bank danamon", "d-bank"] },
  { id: "btn", label: "BTN", type: "bank", keywords: ["bank tabungan negara"] },
  { id: "ocbc", label: "OCBC", type: "bank", keywords: ["ocbc nisp", "nyala"] },
  { id: "maybank", label: "Maybank", type: "bank", keywords: ["maybank indonesia", "m2u"] },
  { id: "panin", label: "Panin Bank", type: "bank", keywords: ["panin"] },
  { id: "mega", label: "Bank Mega", type: "bank", keywords: ["mega", "m-smile"] },
  { id: "jago", label: "Bank Jago", type: "bank", keywords: ["jago", "bank artos"] },
  { id: "seabank", label: "SeaBank", type: "bank", keywords: ["sea bank", "shopee bank"] },
  { id: "blu", label: "blu by BCA Digital", type: "bank", keywords: ["blu", "bca digital"] },
  { id: "bnc", label: "Bank Neo Commerce", type: "bank", keywords: ["neo", "neobank", "bnc"] },
  { id: "allo", label: "Allo Bank", type: "bank", keywords: ["allo"] },
  { id: "krom", label: "Krom Bank", type: "bank", keywords: ["krom"] },
  { id: "superbank", label: "Superbank", type: "bank", keywords: ["super bank"] },

  // E-Wallet Indonesia
  { id: "gopay", label: "GoPay", type: "ewallet", keywords: ["gojek", "gopay"] },
  { id: "ovo", label: "OVO", type: "ewallet", keywords: ["grab", "ovo"] },
  { id: "dana", label: "DANA", type: "ewallet", keywords: ["dana"] },
  { id: "shopeepay", label: "ShopeePay", type: "ewallet", keywords: ["shopee", "spay"] },
  { id: "linkaja", label: "LinkAja", type: "ewallet", keywords: ["link aja", "telkomsel"] },
  { id: "isaku", label: "i.saku", type: "ewallet", keywords: ["indomaret", "isaku"] },
  { id: "astrapay", label: "AstraPay", type: "ewallet", keywords: ["astra"] },
];

/** Cari daftar dompet berdasarkan kata kunci nama penyedia atau jenis. */
export function searchWalletCatalog(query: string): WalletCatalogEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return WALLET_CATALOG;

  return WALLET_CATALOG.filter((item) => {
    if (item.label.toLowerCase().includes(q)) return true;
    return item.keywords.some((kw) => kw.toLowerCase().includes(q));
  });
}

/** Susun nama dompet final dari penyedia dan nama panggilan opsional. */
export function buildWalletDisplayName(
  institution: string,
  nickname?: string | null
): string {
  const cleanInst = institution.trim();
  const cleanNick = nickname?.trim();
  if (!cleanNick) return cleanInst;
  if (cleanNick.toLowerCase() === cleanInst.toLowerCase()) return cleanInst;
  return `${cleanInst} (${cleanNick})`;
}

export function getPurposeLabel(purpose: WalletPurpose | null): string {
  if (!purpose) return "Lainnya";
  return WALLET_PURPOSES.find((p) => p.value === purpose)?.label ?? "Lainnya";
}
