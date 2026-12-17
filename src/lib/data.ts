import { unstable_cache } from 'next/cache'
import { waitUntil } from '@vercel/functions'
import { getPayload } from 'payload'
import config from '@payload-config'
import { bkkTodayBounds } from './bkkDay'
import type { Branch, CarModel, Media, NewsItem, PageContent, Promotion, Review, SiteSettings } from './types'

export const SITE_CACHE_TAG = 'site-content'

/**
 * 15 ธ.ค. 2026: แคชจะดึงข้อมูลใหม่เบื้องหลังหลังส่งหน้าเว็บให้ลูกค้าไปแล้ว
 * บน Vercel ฟังก์ชันถูกพักทันทีเมื่อส่งหน้าเสร็จ การต่อฐานข้อมูลที่ยังไม่เสร็จจึงค้าง
 * แล้วกลายเป็น error "Connection terminated due to connection timeout" วันละหลายร้อยครั้ง
 * waitUntil บอก Vercel ให้รองานนี้เสร็จก่อนพักฟังก์ชัน (นอก Vercel ไม่มีผลอะไร)
 */
function keepAlive<A extends unknown[], R>(fn: (...args: A) => Promise<R>) {
  return (...args: A): Promise<R> => {
    const p = fn(...args)
    try {
      waitUntil(p.catch(() => undefined))
    } catch {
      // ไม่มี request context (เช่น ตอน build) ข้ามไปได้
    }
    return p
  }
}

async function loadSiteData() {
  const payload = await getPayload({ config })
  // โปรนับตามวันเวลาไทย: เริ่ม 00:00 น. ของวันเริ่ม ถึง 23:59 น. ของวันสิ้นสุด (ดู bkkDay.ts)
  const { dayStartIso, dayEndIso } = bkkTodayBounds()

  const [models, branches, promotions, news, settings] = await Promise.all([
    payload.find({
      collection: 'car-models',
      where: { published: { equals: true } },
      sort: 'sortOrder',
      limit: 50,
      depth: 1,
    }),
    payload.find({
      collection: 'branches',
      where: { published: { equals: true } },
      sort: 'sortOrder',
      limit: 50,
      // ต้องเป็น 1 ไม่งั้น photos/team.photo จะได้มาเป็นตัวเลข id แล้วรูปไม่ขึ้นบนหน้าสาขา
      depth: 1,
    }),
    payload.find({
      collection: 'promotions',
      where: {
        and: [
          { or: [{ startDate: { less_than_equal: dayEndIso } }, { startDate: { exists: false } }] },
          { or: [{ endDate: { greater_than_equal: dayStartIso } }, { endDate: { exists: false } }] },
        ],
      },
      sort: 'sortOrder',
      limit: 12,
      depth: 1,
    }),
    payload.find({ collection: 'news', where: { _status: { equals: 'published' } }, sort: '-publishedAt', limit: 3, depth: 1 }),
    // depth 1 — ต้องมีเพื่อให้รูปป๊อปอัพหน้าแรกได้ url มาด้วย (depth 0 ได้มาเป็นตัวเลข id)
    payload.findGlobal({ slug: 'site-settings', depth: 1 }),
  ])

  return {
    models: models.docs as unknown as CarModel[],
    branches: branches.docs as unknown as Branch[],
    promotions: promotions.docs as unknown as Promotion[],
    news: news.docs as unknown as NewsItem[],
    settings: settings as unknown as SiteSettings,
  }
}

/**
 * แคชผลลัพธ์ไว้ 5 นาที และล้างแคชทันทีเมื่อทีมการตลาดกด Save ในหลังบ้าน
 *
 * ที่ทำแบบนี้เพราะไม่อยากให้ตอน build ต้องต่อฐานข้อมูล —
 * ทำให้ deploy บนโฮสต์ทั่วไป (เช่น Plesk) ง่ายและพังยากกว่ามาก
 */
export const getSiteData = unstable_cache(keepAlive(loadSiteData), ['site-data'], {
  revalidate: 300,
  tags: [SITE_CACHE_TAG],
})

/**
 * ข้อความในหน้า รางวัล / รถเช่า / ศูนย์บริการ / เทิร์นรถเก่า
 * ทุกช่องเว้นว่างได้ — หน้าเว็บมีข้อความตั้งต้นของตัวเองรออยู่แล้ว
 */
async function loadPageContent() {
  const payload = await getPayload({ config })
  const doc = await payload.findGlobal({ slug: 'page-content', depth: 1 })
  return (doc || {}) as unknown as PageContent
}

export const getPageContent = unstable_cache(keepAlive(loadPageContent), ['page-content'], {
  revalidate: 300,
  tags: [SITE_CACHE_TAG],
})

/** ดึงรุ่นรถรายคัน สำหรับหน้ารายละเอียด (แคชเหมือน getSiteData — เดิมยิง DB 2 รอบทุกครั้งที่เปิดหน้า) */
async function loadModelBySlug(slug: string) {
  const payload = await getPayload({ config })
  const res = await payload.find({
    collection: 'car-models',
    where: { and: [{ slug: { equals: slug } }, { published: { equals: true } }] },
    limit: 1,
    depth: 1,
  })
  return (res.docs[0] as unknown as CarModel) || null
}
export const getModelBySlug = unstable_cache(keepAlive(loadModelBySlug), ['model-by-slug'], { revalidate: 300, tags: [SITE_CACHE_TAG] })

/** รายชื่อ slug ทั้งหมด สำหรับสร้างหน้าล่วงหน้าและ sitemap */
async function loadAllModelSlugs() {
  const payload = await getPayload({ config })
  const res = await payload.find({
    collection: 'car-models',
    where: { published: { equals: true } },
    limit: 100,
    depth: 0,
    select: { slug: true, updatedAt: true } as never,
  })
  return res.docs as unknown as { slug: string; updatedAt: string }[]
}
export const getAllModelSlugs = unstable_cache(keepAlive(loadAllModelSlugs), ['model-slugs'], { revalidate: 300, tags: [SITE_CACHE_TAG] })

// --- โปรโมชั่นที่คาบเกี่ยวเดือนที่กำหนด (zip #40 — หน้า /promotion/2026-10) ---
async function loadPromotionsInRange(startIso: string, endIso: string) {
  const payload = await getPayload({ config })
  const res = await payload.find({
    collection: 'promotions',
    where: {
      and: [
        { or: [{ startDate: { less_than_equal: endIso } }, { startDate: { exists: false } }] },
        { or: [{ endDate: { greater_than_equal: startIso } }, { endDate: { exists: false } }] },
      ],
    },
    sort: 'sortOrder',
    limit: 50,
    depth: 1,
  })
  return res.docs as unknown as Promotion[]
}
export const getPromotionsInRange = unstable_cache(keepAlive(loadPromotionsInRange), ['promotions-in-range'], { revalidate: 300, tags: [SITE_CACHE_TAG] })

// --- ข่าว (เฉพาะที่เผยแพร่แล้ว) ---
async function loadNewsBySlug(slug: string) {
  const payload = await getPayload({ config })
  const res = await payload.find({ collection: 'news', where: { slug: { equals: slug }, _status: { equals: 'published' } }, limit: 1, depth: 1 })
  return res.docs[0] || null
}
export const getNewsBySlug = unstable_cache(keepAlive(loadNewsBySlug), ['news-by-slug'], { revalidate: 300, tags: [SITE_CACHE_TAG] })

async function loadNewsList(limit: number) {
  const payload = await getPayload({ config })
  const res = await payload.find({ collection: 'news', where: { _status: { equals: 'published' } }, sort: '-publishedAt', limit, depth: 1 }) // depth 1 = ได้ url รูปหน้าปก (zip #34)
  return res.docs
}
export const getNewsList = unstable_cache(keepAlive(loadNewsList), ['news-list'], { revalidate: 300, tags: [SITE_CACHE_TAG] })

// --- รูปส่งมอบรถของลูกค้า (zip #27) ---
// ดึงจากคลังรูปโดยตรง ทุกไฟล์ที่ชื่อขึ้นต้นด้วย delivery- จะขึ้นหน้าแกลเลอรีอัตโนมัติ
// ทีมแค่อัปโหลดรูปแล้วตั้งชื่อไฟล์ให้ถูก ไม่ต้องมากดเลือกทีละรูปในหลังบ้าน
async function loadDeliveryPhotos(limit: number) {
  const payload = await getPayload({ config })
  const res = await payload.find({
    collection: 'media',
    where: { filename: { like: 'delivery-' } },
    sort: 'filename',
    limit,
    depth: 0,
  })
  return res.docs as unknown as Media[]
}
export const getDeliveryPhotos = unstable_cache(keepAlive(loadDeliveryPhotos), ['delivery-photos'], {
  revalidate: 300,
  tags: [SITE_CACHE_TAG],
})

// --- รีวิวจากลูกค้า (zip #35) — เฉพาะที่แอดมินอนุมัติแล้ว ---
async function loadReviews(limit: number, featuredOnly = false) {
  const payload = await getPayload({ config })
  const res = await payload.find({
    collection: 'reviews',
    // featuredOnly: หน้าแรกและหน้ารุ่นรถ โชว์เฉพาะรีวิวที่ไม่ได้เอาติ๊ก "โชว์หน้าแรก" ออก
    where: featuredOnly
      ? { and: [{ status: { equals: 'approved' } }, { featured: { not_equals: false } }] }
      : { status: { equals: 'approved' } },
    sort: '-createdAt',
    limit,
    depth: 0,
    overrideAccess: false,
  })
  return res.docs as unknown as Review[]
}
export const getReviews = unstable_cache(keepAlive((limit: number) => loadReviews(limit)), ['reviews'], { revalidate: 300, tags: [SITE_CACHE_TAG] })
export const getFeaturedReviews = unstable_cache(keepAlive((limit: number) => loadReviews(limit, true)), ['reviews-featured'], { revalidate: 300, tags: [SITE_CACHE_TAG] })
