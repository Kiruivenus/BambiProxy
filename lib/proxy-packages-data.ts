export interface ProxyPackage {
  _id?: any
  packageId: string
  packageNumber: number // 1 to 21
  category: "residential" | "static_isp"
  unitType: "ips" | "gb"
  title: string // "PACKAGE 1"
  displayQuantity: string // "<5 IPs>"
  packageLabel?: string // "Regular Package" | "Most Popular"
  amount: number // 5, 10, 20...
  bonusAmount?: number
  unitPriceUsd: number // 2.00
  originalUnitPriceUsd?: number
  totalUsd: number // 10.00
  originalTotalUsd?: number
  totalKes?: number
  discountBadge?: string
  extraBonusLabel?: string
  validityDays?: number
  features?: string[]
  isPopular: boolean
  isEnabled: boolean
  sortOrder: number
  updatedAt?: string | Date
}

// -------------------------------------------------------------
// OFFICIAL 21 PACKAGES FOR PREMIUM RESIDENTIAL PROXY (from spec)
// -------------------------------------------------------------
const RESIDENTIAL_AMOUNTS = [
  5, 10, 20, 30, 40, 50, 60, 70, 80, 90,
  100, 110, 120, 130, 140, 150, 160, 170, 180, 190, 200,
]

export const DEFAULT_RESIDENTIAL_IP_PACKAGES: ProxyPackage[] = RESIDENTIAL_AMOUNTS.map(
  (amount, index) => {
    const num = index + 1
    const unitPrice = 2.0
    const total = amount * unitPrice
    const isPopular = num === 11 // PACKAGE 11 (<100 IPs>) highlighted by default

    return {
      packageId: `res-pkg-${num}`,
      packageNumber: num,
      category: "residential",
      unitType: "ips",
      title: `PACKAGE ${num}`,
      displayQuantity: `<${amount} IPs>`,
      packageLabel: isPopular ? "Most Popular" : "Regular Package",
      amount,
      bonusAmount: 0,
      unitPriceUsd: unitPrice,
      originalUnitPriceUsd: unitPrice,
      totalUsd: total,
      originalTotalUsd: total,
      discountBadge: "",
      extraBonusLabel: "--",
      features: [
        "20M+ Residential Pool",
        "High Success Rate",
        "HTTP/SOCKS5 Protocols",
        "Instant Automated Delivery",
      ],
      isPopular,
      isEnabled: true,
      sortOrder: num,
    }
  }
)

// -------------------------------------------------------------
// MATCHING PACKAGES FOR STATIC RESIDENTIAL / ISP PROXY
// -------------------------------------------------------------
const STATIC_ISP_AMOUNTS = [
  5, 10, 20, 30, 50, 75, 100, 150, 200, 300, 500, 1000,
]

const STATIC_ISP_RATES: Record<number, number> = {
  5: 3.0,
  10: 2.8,
  20: 2.6,
  30: 2.5,
  50: 2.3, // Popular
  75: 2.2,
  100: 2.0,
  150: 1.9,
  200: 1.8,
  300: 1.7,
  500: 1.6,
  1000: 1.5,
}

export const DEFAULT_STATIC_ISP_GB_PACKAGES: ProxyPackage[] = STATIC_ISP_AMOUNTS.map(
  (amount, index) => {
    const num = index + 1
    const unitPrice = STATIC_ISP_RATES[amount] || 2.0
    const total = Math.round(amount * unitPrice)
    const isPopular = amount === 50

    return {
      packageId: `isp-pkg-${num}`,
      packageNumber: num,
      category: "static_isp",
      unitType: "ips",
      title: `PACKAGE ${num}`,
      displayQuantity: `<${amount} IPs>`,
      packageLabel: isPopular ? "Most Popular" : "Regular Package",
      amount,
      bonusAmount: 0,
      unitPriceUsd: unitPrice,
      originalUnitPriceUsd: unitPrice,
      totalUsd: total,
      originalTotalUsd: total,
      validityDays: 30,
      features: [
        "Dedicated Datacenter ISP",
        "1 Gbps Port Speed",
        "HTTP/SOCKS5 Protocols",
        "30 Days Dedicated Validity",
      ],
      isPopular,
      isEnabled: true,
      sortOrder: num,
    }
  }
)
