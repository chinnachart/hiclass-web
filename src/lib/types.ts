import type { FinanceRateRow } from './finance'
import type { HeroSlideRow } from './heroSlides'

export type { HeroSlideRow }

export type Media = {
  id: number
  url?: string | null
  alt?: string | null
  width?: number | null
  height?: number | null
}

export type CarModel = {
  id: number
  name: string
  slug: string
  bodyType: 'suv' | 'sedan' | 'hatch' | 'mpv'
  powertrain?: 'ev' | 'phev' | null
  tagline: string
  priceFrom: number
  rangeKm?: number | null
  colorsCount?: number | null
  /** zip #39 — สีจริงตามโบรชัวร์ ถ้ามีจะแทน colorsCount */
  colors?: { name: string; hex?: string | null; image?: Media | number | null }[] | null
  heroImage?: Media | number | null
  gallery?: (Media | number)[] | null
  specs?: { label: string; value: string }[] | null
  variants?: { name: string; price: number; note?: string | null }[] | null
  rentalAvailable?: boolean | null
  rentalDaily?: number | null
  rentalMonthly?: number | null
  rentalRates?: { variant: string; day1?: number | null; day3?: number | null; day7?: number | null; day30?: number | null }[] | null
  faq?: { question: string; answer: string }[] | null
}

export type Branch = {
  id: number
  name: string
  nameEn?: string | null
  code: string
  phone: string
  openHours?: string | null
  address?: string | null
  mapUrl?: string | null
  lineUrl?: string | null
  intro?: string | null
  facebookUrl?: string | null
  instagramUrl?: string | null
  tiktokUrl?: string | null
  youtubeUrl?: string | null
  /** ภาพโชว์รูมจริงของสาขา (ต้องโหลดด้วย depth 1 ไม่งั้นได้มาเป็น id) */
  photos?: (Media | number)[] | null
  /** วิธีเดินทาง ที่จอดรถ และ FAQ ของสาขา (audit 17 ธ.ค. 2026) — ทีมกรอกเองในหลังบ้าน */
  directions?: string | null
  parking?: string | null
  faqs?: { question: string; answer: string }[] | null
}

export type FaqItem = { question: string; answer: string }

export type AwardItem = {
  year: number
  title: string
  th: string
  event: string
  level: 'national' | 'apac'
  count?: number | null
}

/** ข้อความในหน้า รางวัล / รถเช่า / ศูนย์บริการ / เทิร์นรถเก่า — แก้ได้จากหลังบ้าน */
export type PageContent = {
  awKicker?: string | null
  awAsOf?: string | null
  awHeadline?: string | null
  awHeadline2?: string | null
  awLead?: string | null
  awHeroImage?: Media | number | null
  awStats?: { value: string; label: string }[] | null
  awItems?: AwardItem[] | null
  awYearPhotos?: { year: number; image: Media | number }[] | null
  awTechTitle?: string | null
  awTechSub?: string | null
  awTechNote?: string | null
  awTechImage?: Media | number | null
  awCtaTitle?: string | null
  awCtaSub?: string | null
  awSeoTitle?: string | null
  awSeoDesc?: string | null

  rtKicker?: string | null
  rtTitle?: string | null
  rtLead?: string | null
  rtFineprint?: string | null
  rtFaq?: FaqItem[] | null
  rtSeoTitle?: string | null
  rtSeoDesc?: string | null

  svKicker?: string | null
  svTitle?: string | null
  svLead?: string | null
  svServices?: { icon?: string | null; title: string; body: string }[] | null
  svFaq?: FaqItem[] | null
  svSeoTitle?: string | null
  svSeoDesc?: string | null

  tiKicker?: string | null
  tiTitle?: string | null
  tiLead?: string | null
  tiFaq?: FaqItem[] | null
  tiSeoTitle?: string | null
  tiSeoDesc?: string | null
}

export type Promotion = {
  id: number
  title: string
  summary: string
  badge?: string | null
  featured?: boolean | null
  endDate?: string | null
  ctaLabel?: string | null
  ctaHref?: string | null
  image?: Media | number | null
}

export type NewsItem = {
  id: number
  title: string
  slug: string
  category?: string | null
  excerpt: string
  publishedAt: string
  /** รูปหน้าปก — ต้องดึงแบบ depth 1 ถึงจะได้ url (depth 0 ได้แค่ id) */
  coverImage?: Media | number | null
  /** วันสิ้นสุดโปร (zip #40) — เลยแล้ว = noindex + ป้ายโปรหมด + ไม่อยู่ใน sitemap */
  promoEndsAt?: string | null
  updatedAt?: string | null
}

/** รีวิวจากลูกค้า (zip #35) — หน้าเว็บดึงเฉพาะ status = approved */
export type Review = {
  id: number
  name: string
  model?: string | null
  branch?: string | null
  message: string
  createdAt: string
  /** false = ไม่โชว์หน้าแรก/หน้ารุ่น (ยังอยู่ที่ /reviews) */
  featured?: boolean | null
}

export type SiteSettings = {
  /** สไลด์ข้อเสนอหน้าแรก (zip #32) — เว้นว่าง = ใช้ค่าตั้งต้นใน heroSlides.ts */
  heroSlides?: HeroSlideRow[] | null
  heroHeadline: string
  heroHeadline2?: string | null
  heroSub?: string | null
  heroBlurb?: string | null
  mainPhone: string
  lineUrl?: string | null
  facebookUrl?: string | null
  contactEmail?: string | null
  footerAbout?: string | null
  financeRate: number
  financeRates?: FinanceRateRow[] | null
  defaultDownPercent?: number | null
  defaultTerm?: number | null
  financeNote?: string | null
  deliveredCount?: number | null
  yearsOpen?: number | null
  googleRating?: number | null
  trustNote?: string | null
  gaMeasurementId?: string | null
  googleSiteVerification?: string | null
  googleAdsId?: string | null
  adsLabelTestDrive?: string | null
  adsLabelRegister?: string | null
  adsLabelPhone?: string | null
  adsLabelLine?: string | null
  popupEnabled?: boolean | null
  popupImage?: Media | number | null
  popupHref?: string | null
  popupAlt?: string | null
  popupStart?: string | null
  popupEnd?: string | null
}
