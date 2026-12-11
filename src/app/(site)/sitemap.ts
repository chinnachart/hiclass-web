import type { MetadataRoute } from 'next'
import { getSiteData, getAllModelSlugs, getNewsList } from '@/lib/data'
import { isPromoExpired } from '@/lib/newsLinks'
import { listMonths } from '@/lib/promoMonth'

export const dynamic = 'force-dynamic'

const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'https://hiclassevcar.com'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [{ branches }, models, news] = await Promise.all([getSiteData(), getAllModelSlugs(), getNewsList(500)])

  return [
    { url: SITE, changeFrequency: 'weekly', priority: 1 },
    { url: `${SITE}/car-model`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${SITE}/price`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${SITE}/rental`, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${SITE}/test-drive`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${SITE}/register`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${SITE}/trade-in`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${SITE}/ev-care`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITE}/promotion`, changeFrequency: 'weekly', priority: 0.7 },
    // zip #40 — หน้าโปรรายเดือน (เดือนนี้ + ย้อนหลัง)
    ...listMonths().map((k, i) => ({ url: `${SITE}/promotion/${k}`, changeFrequency: (i === 0 ? 'weekly' : 'yearly') as 'weekly' | 'yearly', priority: i === 0 ? 0.7 : 0.3 })),
    { url: `${SITE}/branches`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${SITE}/compare`, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${SITE}/faq`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITE}/careers`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${SITE}/privacy`, changeFrequency: 'yearly', priority: 0.2 },
    { url: `${SITE}/service`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${SITE}/reviews`, changeFrequency: 'weekly', priority: 0.6 },
    { url: `${SITE}/contact`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${SITE}/news`, changeFrequency: 'weekly', priority: 0.5 },
    { url: `${SITE}/awards`, changeFrequency: 'yearly', priority: 0.6 },
    { url: `${SITE}/delivery`, changeFrequency: 'weekly', priority: 0.6 },
    ...models.map((m) => ({
      url: `${SITE}/car-model/${m.slug}`,
      lastModified: m.updatedAt ? new Date(m.updatedAt) : undefined,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    ...models.map((m) => ({
      url: `${SITE}/price/${m.slug}`,
      lastModified: m.updatedAt ? new Date(m.updatedAt) : undefined,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    // หน้าโปรโมชันรายรุ่น (11 ธ.ค. 2026)
    ...models.map((m) => ({
      url: `${SITE}/promotion/${m.slug}`,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
    ...branches.map((b) => ({
      url: `${SITE}/branches/${b.code}`,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
    // zip #40 — โปรหมดอายุไม่ใส่ sitemap (หน้าเป็น noindex อยู่แล้ว)
    ...news.filter((n) => !isPromoExpired(n as { promoEndsAt?: string | null })).map((n) => ({
      url: `${SITE}/news/${n.slug}`,
      lastModified: n.updatedAt ? new Date(n.updatedAt) : undefined,
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    })),
  ]
}
