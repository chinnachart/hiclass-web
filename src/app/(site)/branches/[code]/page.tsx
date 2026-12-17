import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import Icon from '@/components/Icons'
import { mediaOf } from '@/components/CarImage'
import { BranchCard, Faq } from '@/components/Cards'
import ShowroomSlider from '@/components/ShowroomSlider'
import { SERVICE_BRANCH_CODES } from '@/lib/serviceAppt'
import { BRANCH_SERVICE_SLIDES } from '@/lib/serviceMedia'
import { ModelCard } from '@/components/ModelGrid'
import Jsonld, { SITE, breadcrumbLd, faqLd } from '@/components/Jsonld'
import { thaiAddressLd, openingHoursLd, priceRangeOf, allPrices, BRANCH_GEO } from '@/lib/localbiz'
import { getSiteData } from '@/lib/data'
import type { Media } from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const { code } = await params
  const { branches } = await getSiteData()
  const b = branches.find((x) => x.code === code)
  if (!b) return { title: 'ไม่พบสาขา' }
  return {
    title: `BYD Hi-Class ${b.name} — โชว์รูมและศูนย์บริการ BYD`,
    description: `โชว์รูม BYD Hi-Class สาขา${b.name} ${b.address || ''} โทร ${b.phone} เปิด ${b.openHours || 'ทุกวัน'} นัดทดลองขับฟรีทุกรุ่นที่สาขานี้`,
    alternates: { canonical: `/branches/${b.code}` },
  }
}

export default async function BranchPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  const { branches, models, settings } = await getSiteData()
  const b = branches.find((x) => x.code === code) as (typeof branches)[number] & { photos?: (Media | number)[] | null; team?: { name: string; role?: string | null; phone?: string | null }[] | null }
  if (!b) notFound()
  const photos = (((b.photos || []) as (Media | number)[]).map(mediaOf).filter(Boolean) as Media[]).filter((p) => p.url)
  // รูปแรก = แบนเนอร์หัวหน้าสาขา · ที่เหลือ = สไลด์บรรยากาศ (zip #29)
  const cover = photos[0]
  const rest = photos.slice(1)

  const ld = {
    '@context': 'https://schema.org',
    '@type': 'AutoDealer',
    '@id': `${SITE}/branches/${b.code}#dealer`,
    name: `BYD Hi-Class ${b.name}`,
    // ผูกสาขากับบริษัทแม่ (Organization บนหน้าแรก) ให้ Google/AI รู้ว่าเป็นเครือเดียวกัน
    parentOrganization: { '@id': `${SITE}/#organization` },
    ...(BRANCH_GEO[b.code] ? { geo: { '@type': 'GeoCoordinates', ...BRANCH_GEO[b.code] } } : {}),
    telephone: b.phone,
    ...(settings.contactEmail ? { email: settings.contactEmail } : {}),
    url: `${SITE}/branches/${b.code}`,
    // เวลาทำการแบบที่ Google อ่านได้ (แปลงจากข้อความไทยในหลังบ้าน) + ข้อความเดิมไว้ให้คนอ่าน
    ...(openingHoursLd(b.openHours) ? { openingHoursSpecification: openingHoursLd(b.openHours) } : {}),
    ...(b.openHours ? { openingHours: b.openHours } : {}),
    ...(thaiAddressLd(b.address) ? { address: thaiAddressLd(b.address) } : {}),
    // Google ขอรูปกับช่วงราคากับธุรกิจที่มีหน้าร้าน — ไม่มีรูปสาขาก็ใช้รูปรถที่สาขานี้มีให้ลองขับ
    image: photos[0]?.url || mediaOf(models[0]?.heroImage)?.url || `${SITE}/opengraph-image.png`,
    priceRange: priceRangeOf(allPrices(models)),
    ...(b.mapUrl ? { hasMap: b.mapUrl } : {}),
    // เพจโซเชียลของสาขา — ช่วยให้ Google ผูกโชว์รูมกับเพจจริงได้
    ...(() => {
      const same = [b.facebookUrl, b.instagramUrl, b.tiktokUrl, b.youtubeUrl, b.lineUrl].filter(Boolean)
      return same.length ? { sameAs: same } : {}
    })(),
    brand: { '@type': 'Brand', name: 'BYD' },
  }

  // คำถามของสาขา: ที่ตอบได้จากข้อมูลจริงในหลังบ้าน + ที่ทีมสาขากรอกเอง (audit 17 ธ.ค. 2026)
  const isService = SERVICE_BRANCH_CODES.includes(b.code)
  const branchFaq = [
    ...(b.address
      ? [{ question: `BYD Hi-Class ${b.name} อยู่ที่ไหน เดินทางยังไง`, answer: `โชว์รูม BYD Hi-Class สาขา${b.name} อยู่ที่ ${b.address.replace(/\s+/g, ' ')}${b.directions ? ` ${b.directions.replace(/\s+/g, ' ')}` : ''}${b.mapUrl ? ' กดดูเส้นทางบน Google Maps ได้จากหน้านี้' : ''}` }]
      : []),
    ...(b.parking ? [{ question: `สาขา${b.name} มีที่จอดรถไหม`, answer: b.parking.replace(/\s+/g, ' ') }] : []),
    { question: `สาขา${b.name} เปิดกี่โมง`, answer: `เปิด ${b.openHours || 'ทุกวัน'} โทรสาขาโดยตรง ${b.phone}` },
    { question: `ทดลองขับ BYD ที่สาขา${b.name} ได้ไหม`, answer: `ได้ ทดลองขับฟรีไม่มีข้อผูกมัด นัดล่วงหน้าทางหน้านัดทดลองขับหรือโทร ${b.phone} ทีมขายโทรยืนยันคิวในเวลาทำการ` },
    {
      question: `สาขา${b.name} มีศูนย์บริการไหม`,
      answer: isService
        ? `มี สาขา${b.name} เป็นทั้งโชว์รูมและศูนย์บริการ BYD เช็กระยะ ซ่อมสีและตัวถัง อะไหล่แท้ จองคิวเข้าศูนย์ได้ที่หน้าศูนย์บริการ`
        : `สาขา${b.name} เป็นโชว์รูมขายรถ ถ้าจะเข้าศูนย์บริการ จองคิวที่สาขาที่มีศูนย์บริการได้ทางหน้าศูนย์บริการ`,
    },
    ...((b.faqs || []).filter((f) => f.question && f.answer).map((f) => ({ question: f.question, answer: f.answer }))),
  ]

  return (
    <>
      <Jsonld data={ld} />
      <Jsonld data={faqLd(branchFaq)} />
      <Jsonld data={breadcrumbLd([{ name: 'สาขาของเรา', path: '/branches' }, { name: `BYD Hi-Class ${b.name}`, path: `/branches/${b.code}` }])} />
      <section className="page-head">
        <div className="container">
          <p className="kicker"><Icon name="pin" size={14} />สาขา{b.name}{b.nameEn ? ` | ${b.nameEn}` : ''}</p>
          <h1>BYD Hi-Class {b.name}</h1>
          {b.intro ? <p className="lead">{b.intro}</p> : null}
        </div>
      </section>
      <main className="container">
        {cover ? (
          <section className="section" style={{ paddingTop: 20, paddingBottom: 0 }}>
            <div className="branch-cover">
              <Image
                src={cover.url as string}
                alt={cover.alt || `โชว์รูม BYD Hi-Class ${b.name}`}
                fill
                sizes="(max-width: 900px) 100vw, 1200px"
                style={{ objectFit: 'cover' }}
                priority
              />
            </div>
          </section>
        ) : null}

        <section className="section" style={{ paddingTop: 20 }}>
          <div className="grid-2" style={{ alignItems: 'start' }}>
            <BranchCard b={b} lineUrl={settings.lineUrl} />
            <div className="card" style={{ padding: 20 }}>
              <h3 style={{ fontSize: 17 }}>เวลาทำการ</h3>
              <p className="mute" style={{ marginTop: 6 }}>{b.openHours || 'เปิดทุกวัน'}</p>
              {b.address ? <><h3 style={{ fontSize: 17, marginTop: 16 }}>ที่อยู่</h3><p className="mute" style={{ marginTop: 6, whiteSpace: 'pre-line' }}>{b.address}</p></> : null}
              {b.directions ? <><h3 style={{ fontSize: 17, marginTop: 16 }}>วิธีเดินทาง</h3><p className="mute" style={{ marginTop: 6, whiteSpace: 'pre-line' }}>{b.directions}</p></> : null}
              {b.parking ? <><h3 style={{ fontSize: 17, marginTop: 16 }}>ที่จอดรถ</h3><p className="mute" style={{ marginTop: 6, whiteSpace: 'pre-line' }}>{b.parking}</p></> : null}
              {b.mapUrl ? (
                <p style={{ marginTop: 16, display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                  <a className="more" href={b.mapUrl} target="_blank" rel="noopener noreferrer">นำทางด้วย Google Maps <Icon name="arrow" size={14} /></a>
                  <a className="more" href={b.mapUrl} target="_blank" rel="noopener noreferrer">ดูรีวิวสาขา{b.name}บน Google <Icon name="arrow" size={14} /></a>
                </p>
              ) : null}
            </div>
          </div>
        </section>

        {rest.length > 0 ? (
          <section className="section">
            <div className="sec-head"><div><h2>บรรยากาศโชว์รูม</h2><p>ภาพถ่ายจริงจากสาขา{b.name}</p></div></div>
            <ShowroomSlider
              ratio="4x3"
              sizes="(max-width: 900px) 100vw, 1100px"
              slides={rest.map((p) => ({
                url: p.url as string,
                alt: p.alt || `บรรยากาศโชว์รูม BYD Hi-Class ${b.name}`,
              }))}
            />
          </section>
        ) : null}

        {SERVICE_BRANCH_CODES.includes(b.code) ? (
          <section className="section">
            <div className="sec-head">
              <div><h2>ศูนย์บริการและอู่สี</h2><p>เช็กระยะ ซ่อมสีและตัวถัง อะไหล่แท้ ช่างผ่านการอบรมจาก BYD</p></div>
              <Link className="sec-link" href="/service#appointment">จองคิว <Icon name="chev" size={16} /></Link>
            </div>
            <ShowroomSlider
              ratio="16x9"
              sizes="(max-width: 900px) 100vw, 1100px"
              slides={BRANCH_SERVICE_SLIDES.map((p) => ({ url: p.src, alt: p.alt, caption: p.caption, href: p.href }))}
            />
          </section>
        ) : null}

        {b.team && b.team.length > 0 ? (
          <section className="section" data-dept="sales">
            <div className="sec-head"><div><h2>ทีมขายประจำสาขา</h2></div></div>
            <div className="grid-3">
              {b.team.map((t, i) => (
                <div className="card svc" key={i}>
                  <h3>{t.name}</h3>
                  {t.role ? <p>{t.role}</p> : null}
                  {t.phone ? <a className="more" href={`tel:${t.phone.replace(/[^0-9+]/g, '')}`}><Icon name="phone" size={14} />{t.phone}</a> : null}
                </div>
              ))}
            </div>
          </section>
        ) : null}

        <section className="section">
          <h2>คำถามที่พบบ่อย สาขา{b.name}</h2>
          <Faq items={branchFaq} />
        </section>

        <section className="section">
          <div className="sec-head">
            <div><h2>รุ่นที่ทดลองขับได้ที่สาขานี้</h2></div>
            <Link className="sec-link" href="/car-model">ทุกรุ่น <Icon name="chev" size={16} /></Link>
          </div>
          <div className="models">
            {models.slice(0, 4).map((m) => <ModelCard key={m.id} m={m} />)}
          </div>
        </section>
      </main>
    </>
  )
}
