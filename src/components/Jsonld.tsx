/**
 * ข้อมูลโครงสร้างสำหรับ Google — บอกตรงๆ ว่าหน้านี้คืออะไร
 * ทำให้ผลค้นหาแสดงราคา ที่ตั้ง และคำถามที่พบบ่อยได้
 */
export default function Jsonld({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  )
}

import { AWARD_NAMES } from '@/lib/awards'
import { thaiAddressLd, priceRangeOf, BRANCH_GEO } from '@/lib/localbiz'

export const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'https://hiclassevcar.com'

export const dealerLd = (
  branches: { name: string; phone: string; address?: string | null; code: string }[],
  prices: number[] = [],
) => ({
  '@context': 'https://schema.org',
  '@type': 'AutoDealer',
  '@id': `${SITE}/#dealer`,
  parentOrganization: { '@id': `${SITE}/#organization` },
  name: 'BYD Hi-Class EV Car',
  url: SITE,
  brand: { '@type': 'Brand', name: 'BYD' },
  areaServed: 'กรุงเทพมหานครและปริมณฑล',
  award: AWARD_NAMES,
  // Google ขอรูปกับช่วงราคาสำหรับธุรกิจที่มีหน้าร้าน (zip #25)
  image: `${SITE}/opengraph-image.png`,
  priceRange: priceRangeOf(prices),
  department: branches.map((b) => ({
    '@type': 'AutoDealer',
    '@id': `${SITE}/branches/${b.code}#dealer`,
    name: `BYD Hi-Class ${b.name}`,
    telephone: b.phone,
    url: `${SITE}/branches/${b.code}`,
    parentOrganization: { '@id': `${SITE}/#organization` },
    ...(BRANCH_GEO[b.code] ? { geo: { '@type': 'GeoCoordinates', ...BRANCH_GEO[b.code] } } : {}),
    image: `${SITE}/opengraph-image.png`,
    priceRange: priceRangeOf(prices),
    ...(thaiAddressLd(b.address) ? { address: thaiAddressLd(b.address) } : {}),
  })),
})

/** วันสุดท้ายที่ราคาบนเว็บยืนยันได้ (ราคาแคมเปญปลายปี) — Google ใช้ priceValidUntil ตัดสินว่าราคายังสดไหม */
export const PRICE_VALID_UNTIL = '2026-12-31'

const SELLER = { '@type': 'Organization', '@id': `${SITE}/#organization`, name: 'BYD Hi-Class EV Car', url: SITE }

export const carLd = (m: {
  name: string
  slug: string
  tagline: string
  priceFrom: number
  rangeKm?: number | null
  powertrain?: 'ev' | 'phev' | null
  imageUrl?: string | null
  variants?: { name: string; price: number }[] | null
}) => {
  const url = `${SITE}/car-model/${m.slug}`
  const trims = (m.variants || []).filter((v) => v.price > 0)
  const offerOf = (price: number, name?: string) => ({
    '@type': 'Offer',
    ...(name ? { name: `BYD ${m.name} ${name}` } : {}),
    price,
    priceCurrency: 'THB',
    priceValidUntil: PRICE_VALID_UNTIL,
    availability: 'https://schema.org/InStock',
    itemCondition: 'https://schema.org/NewCondition',
    url,
    seller: SELLER,
  })
  // มีหลายรุ่นย่อย → AggregateOffer (ช่วงราคา) + Offer ต่อรุ่นย่อย | รุ่นย่อยเดียว/ไม่มี → Offer เดียว
  const offers =
    trims.length > 1
      ? {
          '@type': 'AggregateOffer',
          priceCurrency: 'THB',
          lowPrice: Math.min(...trims.map((v) => v.price)),
          highPrice: Math.max(...trims.map((v) => v.price)),
          offerCount: trims.length,
          priceValidUntil: PRICE_VALID_UNTIL,
          availability: 'https://schema.org/InStock',
          url,
          seller: SELLER,
          offers: trims.map((v) => offerOf(v.price, v.name)),
        }
      : offerOf(trims[0]?.price || m.priceFrom, trims[0]?.name)
  return {
    '@context': 'https://schema.org',
    // Product คู่กับ Car: ให้ Google อ่านราคาเป็นสินค้าได้ (ผลค้นหาแบบมีราคา)
    '@type': ['Product', 'Car'],
    name: `BYD ${m.name}`,
    description: `BYD ${m.name} ${m.tagline} ราคาเริ่มต้น ${m.priceFrom.toLocaleString('en-US')} บาท ที่ BYD Hi-Class EV Car`,
    brand: { '@type': 'Brand', name: 'BYD' },
    model: m.name,
    bodyType: m.tagline,
    url,
    ...(m.imageUrl ? { image: m.imageUrl.startsWith('http') ? m.imageUrl : `${SITE}${m.imageUrl}` } : {}),
    // vehicleRange ไม่ใช่ property ของ Car ใน schema.org → ใส่เป็น additionalProperty แทน (ผล audit 17 ธ.ค. 2026)
    ...(m.rangeKm && m.powertrain !== 'phev'
      ? {
          additionalProperty: [
            { '@type': 'PropertyValue', name: 'ระยะทางต่อการชาร์จ (NEDC/WLTP ตามที่ BYD ประกาศ)', value: m.rangeKm, unitCode: 'KMT', unitText: 'km' },
          ],
        }
      : {}),
    offers,
  }
}

/** รายการรุ่นรถในหน้ารวม (เช่น /promotion) — ชี้ไปหน้ารุ่น ซึ่งมีข้อมูลสินค้าและราคาเต็มอยู่แล้ว */
export const carListLd = (name: string, models: { name: string; slug: string }[]) => ({
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name,
  itemListElement: models.map((m, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: `BYD ${m.name}`,
    url: `${SITE}/car-model/${m.slug}`,
  })),
})

export const faqLd = (items: { question: string; answer: string }[]) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: items.map((f) => ({
    '@type': 'Question',
    name: f.question,
    acceptedAnswer: { '@type': 'Answer', text: f.answer },
  })),
})

/** ตัวตนของบริษัทบนหน้าแรก — ผูกเว็บเข้ากับเพจโซเชียลจริง ทำให้ Google แสดง Knowledge Panel ได้ (zip #25) */
export const organizationLd = (opts: { phone?: string | null; email?: string | null; sameAs?: (string | null | undefined)[] }) => ({
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': `${SITE}/#organization`,
  name: 'BYD Hi-Class EV Car',
  alternateName: 'Hi-Class EV Car',
  url: SITE,
  logo: `${SITE}/brand/hiclass-logo.png`,
  ...(opts.phone ? { telephone: opts.phone } : {}),
  ...(opts.email ? { email: opts.email } : {}),
  ...(() => {
    const same = (opts.sameAs || []).filter(Boolean)
    return same.length ? { sameAs: same } : {}
  })(),
})

/** บอก Google ว่าเว็บนี้ชื่ออะไร ใช้คู่กับ Organization */
export const webSiteLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${SITE}/#website`,
  name: 'BYD Hi-Class EV Car',
  url: SITE,
  inLanguage: 'th-TH',
  publisher: { '@id': `${SITE}/#organization` },
})

/** เส้นทางหน้า — ทำให้ผลค้นหาแสดง หน้าแรก > รุ่นรถ > Atto 3 แทน URL ยาวๆ */
export const breadcrumbLd = (items: { name: string; path: string }[]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [{ name: 'หน้าแรก', path: '/' }, ...items].map((it, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: it.name,
    item: `${SITE}${it.path === '/' ? '' : it.path}`,
  })),
})

/** บทความข่าว — ทำให้มีสิทธิ์ขึ้นในผลค้นหาแบบบทความ พร้อมวันที่และรูป */
export const articleLd = (a: {
  title: string
  slug: string
  excerpt: string
  publishedAt?: string | null
  updatedAt?: string | null
  imageUrl?: string | null
  /** แหล่งอ้างอิงสเปก/ตัวเลขที่ทีมใส่ในหลังบ้าน */
  sources?: { label: string; url?: string | null }[] | null
  /** รุ่นรถที่บทความพูดถึง → ชี้ไปหน้ารุ่นของเรา */
  models?: { name: string; slug: string }[] | null
}) => {
  const cites = (a.sources || []).filter((x) => x.label)
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: a.title,
    description: a.excerpt,
    mainEntityOfPage: `${SITE}/news/${a.slug}`,
    inLanguage: 'th-TH',
    ...(a.imageUrl ? { image: a.imageUrl.startsWith('http') ? a.imageUrl : `${SITE}${a.imageUrl}` } : {}),
    ...(a.publishedAt ? { datePublished: a.publishedAt } : {}),
    ...(a.updatedAt || a.publishedAt ? { dateModified: a.updatedAt || a.publishedAt } : {}),
    // ผู้เขียน = ทีมงานบริษัท ผูกกับ Organization @id เดียวกับหน้าแรก (ไม่สร้างชื่อคนขึ้นมาเอง)
    author: { '@type': 'Organization', '@id': `${SITE}/#organization`, name: 'ทีมงาน BYD Hi-Class EV Car', url: SITE },
    publisher: { '@id': `${SITE}/#organization` },
    ...(cites.length
      ? { citation: cites.map((x) => (x.url ? { '@type': 'CreativeWork', name: x.label, url: x.url } : { '@type': 'CreativeWork', name: x.label })) }
      : {}),
    ...(a.models && a.models.length
      ? { mentions: a.models.map((m) => ({ '@type': 'Car', name: `BYD ${m.name}`, url: `${SITE}/car-model/${m.slug}` })) }
      : {}),
  }
}
