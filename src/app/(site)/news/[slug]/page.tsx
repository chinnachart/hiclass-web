import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { headers } from 'next/headers'
import { getPayload } from 'payload'
import config from '@payload-config'
import { getNewsBySlug, getNewsList, getSiteData } from '@/lib/data'
import { isPromoExpired, relatedNews, modelsInNews } from '@/lib/newsLinks'
import { NewsCard } from '@/components/Cards'
import { LinkJSXConverter, RichText, type JSXConvertersFunction } from '@payloadcms/richtext-lexical/react'
import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import Icon from '@/components/Icons'
import { mediaOf } from '@/components/CarImage'
import { thDate } from '@/components/Cards'
import Jsonld, { articleLd, breadcrumbLd } from '@/components/Jsonld'
import type { Media, NewsItem } from '@/lib/types'


// 15 ธ.ค. 2026: ลิงก์ในเนื้อข่าวที่เลือกจาก "ลิงก์ภายใน" (ชี้ไปข่าว/รุ่นรถ/โปรอื่นในเว็บ) ไม่ขึ้นเป็นลิงก์
// เพราะ RichText ไม่รู้ว่าแต่ละคอลเลกชันอยู่ที่ URL ไหน จึงบอกให้ตรงนี้
const INTERNAL_PATH: Record<string, string> = {
  news: '/news',
  'car-models': '/car-model',
  promotions: '/promotion',
  branches: '/branches',
}
const internalDocToHref = ({ linkNode }: { linkNode: { fields?: { doc?: { relationTo?: string; value?: unknown } | null } } }) => {
  const doc = linkNode.fields?.doc
  const base = (doc?.relationTo && INTERNAL_PATH[doc.relationTo]) || '/'
  const v = doc?.value as { slug?: string; code?: string } | undefined
  const key = v && typeof v === 'object' ? v.slug || v.code : undefined
  if (doc?.relationTo === 'promotions') return base
  return key ? `${base}/${key}` : base
}
// 18 ธ.ค. 2026: รูปในเนื้อข่าวบนจอคอมถูกยืดสูง (img มี height=900 ติดมา แต่ CSS ย่อแค่ความกว้าง) และบนมือถือถูกตัดขอบ
// (ตัวแปลงเดิมใช้ไซซ์ thumb 400x250 ที่ครอบรูปเป็น 16:10) | แก้: ใช้เฉพาะไซซ์ที่ไม่ครอบ (card + ต้นฉบับ) และให้ความสูงตามสัดส่วนจริงเสมอ
type UpDoc = { url?: string | null; alt?: string | null; filename?: string | null; mimeType?: string | null; width?: number | null; height?: number | null; sizes?: Record<string, { url?: string | null; width?: number | null } | undefined> | null }
const richConverters: JSXConvertersFunction = ({ defaultConverters }) => ({
  ...defaultConverters,
  ...LinkJSXConverter({ internalDocToHref }),
  upload: ({ node }) => {
    const n = node as unknown as { value?: UpDoc | number | null; fields?: { alt?: string } | null }
    const d = n.value
    if (!d || typeof d !== 'object' || !d.url) return null
    if (!String(d.mimeType || '').startsWith('image')) return <a href={d.url} rel="noopener noreferrer">{d.filename}</a>
    const card = d.sizes?.card
    const srcSet = [card?.url && card.width ? `${card.url} ${card.width}w` : '', d.width ? `${d.url} ${d.width}w` : ''].filter(Boolean).join(', ')
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img className="rich-img" src={d.url} srcSet={srcSet || undefined} sizes="(max-width: 860px) 100vw, 820px" alt={n.fields?.alt || d.alt || ''} width={d.width || undefined} height={d.height || undefined} loading="lazy" decoding="async" />
    )
  },
})

export const dynamic = 'force-dynamic'

type Article = NewsItem & { coverImage?: Media | number | null; content?: SerializedEditorState | null; updatedAt?: string | null; sources?: { label: string; url?: string | null }[] | null }

async function getArticle(slug: string) {
  return ((await getNewsBySlug(slug)) as unknown as Article) || null
}

// 17 ธ.ค. 2026: ?preview=1 = ดูฉบับร่างล่าสุด เฉพาะคนที่ล็อกอินหลังบ้านอยู่ คนทั่วไปเห็นฉบับที่เผยแพร่แล้วเหมือนเดิม
async function getDraftArticle(slug: string): Promise<Article | null> {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!user) return null
  const res = await payload.find({ collection: 'news', where: { slug: { equals: slug } }, draft: true, limit: 1, depth: 1 })
  return (res.docs[0] as unknown as Article) || null
}

type Search = { searchParams?: Promise<{ preview?: string }> }
async function load(slug: string, sp: Search['searchParams']): Promise<{ a: Article | null; draft: boolean }> {
  const q = sp ? await sp : {}
  if (q.preview === '1') {
    const d = await getDraftArticle(slug)
    if (d) return { a: d, draft: true }
  }
  return { a: await getArticle(slug), draft: false }
}

export async function generateMetadata({ params, searchParams }: { params: Promise<{ slug: string }> } & Search): Promise<Metadata> {
  const { slug } = await params
  const { a, draft } = await load(slug, searchParams)
  if (!a) return { title: 'ไม่พบข่าว' }
  if (draft) return { title: `[ร่าง] ${a.title}`, robots: { index: false, follow: false } }
  const cover = mediaOf(a.coverImage)
  const expired = isPromoExpired(a)
  return {
    title: expired ? `${a.title} (สิ้นสุดแล้ว)` : a.title,
    description: a.excerpt,
    alternates: { canonical: `/news/${a.slug}` },
    // zip #40 — โปรหมดอายุ: เอาออกจาก Google แต่ยังเปิดอ่านได้ (ลิงก์ที่แชร์ใน FB/LINE ไม่ 404)
    ...(expired ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      type: 'article',
      title: a.title,
      description: a.excerpt,
      url: `/news/${a.slug}`,
      ...(a.publishedAt ? { publishedTime: a.publishedAt } : {}),
      ...(cover?.url ? { images: [{ url: cover.url, alt: cover.alt || a.title }] } : {}),
    },
  }
}

export default async function NewsArticle({ params, searchParams }: { params: Promise<{ slug: string }> } & Search) {
  const { slug } = await params
  const [{ a, draft }, allNews, site] = await Promise.all([load(slug, searchParams), getNewsList(60), getSiteData()])
  if (!a) notFound()
  const cover = mediaOf(a.coverImage)
  const expired = isPromoExpired(a)
  // zip #40 — ลิงก์ภายใน: รุ่นที่บทความพูดถึง + บทความอื่นที่เกี่ยวข้อง
  const mentioned = modelsInNews(site.models, a)
  const related = relatedNews(allNews as unknown as NewsItem[], a)
  return (
    <>
      <Jsonld data={articleLd({ title: a.title, slug: a.slug, excerpt: a.excerpt, publishedAt: a.publishedAt, updatedAt: a.updatedAt, imageUrl: cover?.url, sources: a.sources, models: mentioned })} />
      <Jsonld data={breadcrumbLd([{ name: 'ข่าวสารและกิจกรรม', path: '/news' }, { name: a.title, path: `/news/${a.slug}` }])} />
      {draft ? (
        <div role="note" style={{ background: '#fff3cd', color: '#664d03', padding: '10px 16px', textAlign: 'center', fontSize: 15 }}>
          ตัวอย่างฉบับร่าง ยังไม่เผยแพร่ คนทั่วไปยังไม่เห็นหน้านี้ | ตรวจเสร็จแล้วกลับไปกด Publish ในหลังบ้าน
        </div>
      ) : null}
      <section className="page-head">
        <div className="container" style={{ maxWidth: 820 }}>
          <Link href="/news" className="sec-link" style={{ marginBottom: 10 }}><Icon name="back" size={16} />ข่าวทั้งหมด</Link>
          <h1>{a.title}</h1>
          <p className="lead">
            {thDate(a.publishedAt)}
            <span style={{ display: 'block', fontSize: 14, opacity: 0.75, marginTop: 4 }}>
              เขียนโดย ทีมงาน BYD Hi-Class EV Car
              {a.updatedAt && thDate(a.updatedAt) !== thDate(a.publishedAt) ? ` | อัปเดตล่าสุด ${thDate(a.updatedAt)}` : ''}
            </span>
          </p>
        </div>
      </section>
      <main className="container" style={{ maxWidth: 820 }}>
        <article className="section" style={{ paddingTop: 20 }}>
          {expired ? (
            <div className="card" role="note" style={{ padding: 16, marginBottom: 20, display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', background: 'var(--soft)' }}>
              <b>โปรโมชั่นนี้สิ้นสุดแล้ว</b>
              <span style={{ opacity: 0.8 }}>ดูข้อเสนอที่ใช้ได้ตอนนี้ได้ที่หน้าโปรโมชั่น</span>
              <Link className="btn btn-primary" href="/promotion" style={{ marginLeft: 'auto' }}>โปรโมชั่นเดือนนี้</Link>
            </div>
          ) : null}
          {cover?.url ? (
            <div className="g" style={{ position: 'relative', aspectRatio: '16 / 9', borderRadius: 16, overflow: 'hidden', background: 'var(--soft)', marginBottom: 20 }}>
              <Image src={cover.url} alt={cover.alt || a.title} fill sizes="(max-width: 900px) 100vw, 820px" style={{ objectFit: 'cover' }} />
            </div>
          ) : null}
          <p style={{ fontSize: 17, lineHeight: 1.7 }}>{a.excerpt}</p>
          {a.content ? (
            <div className="rich" style={{ marginTop: 20, fontSize: 16, lineHeight: 1.8 }}>
              <RichText data={a.content} converters={richConverters} />
            </div>
          ) : null}

          {a.sources && a.sources.some((x) => x.label) ? (
            <div style={{ marginTop: 24, fontSize: 14, opacity: 0.85 }}>
              <b>แหล่งอ้างอิง</b>
              <ul style={{ marginTop: 6, paddingLeft: 20 }}>
                {a.sources.filter((x) => x.label).map((x, i) => (
                  <li key={i}>
                    {x.url ? <a href={x.url} target="_blank" rel="noopener noreferrer">{x.label}</a> : x.label}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {mentioned.length > 0 ? (
            <div className="card" style={{ padding: 16, marginTop: 28, display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
              <b>รุ่นที่กล่าวถึงในบทความ</b>
              {mentioned.map((m) => (
                <Link key={m.id} className="btn btn-outline" href={`/car-model/${m.slug}`}>BYD {m.name} ราคาและตารางผ่อน</Link>
              ))}
              <Link className="btn btn-primary" href="/test-drive">นัดทดลองขับ</Link>
            </div>
          ) : null}
        </article>

        {related.length > 0 ? (
          <section className="section" style={{ paddingTop: 0 }}>
            <div className="sec-head">
              <div><h2>บทความที่เกี่ยวข้อง</h2></div>
              <Link className="sec-link" href="/news"><Icon name="back" size={16} />ข่าวทั้งหมด</Link>
            </div>
            <div className="grid-3">
              {related.map((n) => <NewsCard key={n.id} n={n} />)}
            </div>
          </section>
        ) : null}
      </main>
    </>
  )
}
