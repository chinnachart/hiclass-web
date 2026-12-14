import type { Metadata } from 'next'
import Link from 'next/link'
import Icon from '@/components/Icons'
import { PromoGrid, Faq } from '@/components/Cards'
import StartPriceTable from '@/components/StartPriceTable'
import Jsonld, { faqLd, breadcrumbLd, carListLd } from '@/components/Jsonld'
import { getSiteData } from '@/lib/data'
import { baht } from '@/lib/format'
import { financeTable } from '@/lib/finance'
import { buildPromoFaq, nearestPromoEnd, thLongDate, extendedExpoPromo, EXPO_EXTENDED_LABEL } from '@/lib/promoFaq'
import { listMonths, parseMonth, monthKey } from '@/lib/promoMonth'

export const dynamic = 'force-dynamic'

/**
 * ชื่อหน้าและคำอธิบายใส่ราคาเริ่มต้นกับวันสิ้นสุดโปรฯ จากหลังบ้าน (11 ธ.ค. 2026)
 * คนเห็นตัวเลขตั้งแต่ในผลค้นหา และ AI ได้คำตอบตั้งแต่บรรทัดแรกของหน้า
 */
export async function generateMetadata(): Promise<Metadata> {
  const { promotions, models, branches } = await getSiteData()
  const priced = models.filter((m) => m.priceFrom > 0).sort((a, b) => a.priceFrom - b.priceFrom)
  const end = thLongDate(nearestPromoEnd(promotions))
  const top = priced.slice(0, 3).map((m) => `${m.name} ${baht(m.priceFrom)} บาท`).join(', ')
  return {
    title: priced.length ? `โปรโมชั่น BYD เดือนนี้ ราคาเริ่มต้น ${baht(priced[0].priceFrom)} บาท` : 'โปรโมชั่น BYD เดือนนี้',
    description:
      `โปรโมชั่นรถยนต์ BYD ล่าสุดจาก Hi-Class EV Car ทั้ง ${branches.length} สาขาในกรุงเทพฯ` +
      (top ? ` ราคาเริ่มต้น ${top}` : '') +
      (end ? ` ถึงวันที่ ${end}` : extendedExpoPromo(promotions) ? ` ${EXPO_EXTENDED_LABEL}` : '') +
      ' พร้อมตารางราคาและค่างวดทุกรุ่น',
    alternates: { canonical: '/promotion' },
  }
}

export default async function PromotionPage() {
  const { promotions, models, branches, settings } = await getSiteData()
  const monthLabel = parseMonth(monthKey())?.labelBE || ''
  const ft = financeTable(settings)
  const faq = buildPromoFaq({
    models,
    branches,
    promotions,
    monthLabel,
    perMonth: (price) => ft.pay(price, ft.defaultDown, ft.defaultTerm).perMonth,
    downPercent: ft.defaultDown,
    term: ft.defaultTerm,
    mainPhone: settings.mainPhone,
  })
  const priced = models.filter((m) => m.priceFrom > 0)
  return (
    <>
      <Jsonld data={breadcrumbLd([{ name: 'โปรโมชั่น', path: '/promotion' }])} />
      {priced.length > 0 ? <Jsonld data={carListLd(`ราคาเริ่มต้น BYD ทุกรุ่น ${monthLabel}`.trim(), priced)} /> : null}
      {faq.length > 0 ? <Jsonld data={faqLd(faq)} /> : null}
      <section className="page-head">
        <div className="container">
          <p className="kicker">Promotion</p>
          <h1>โปรโมชั่นเดือนนี้</h1>
          <p className="lead">ข้อเสนอที่ใช้ได้ตอนนี้ทุกสาขา อัปเดตทุกครั้งที่มีแคมเปญใหม่</p>
        </div>
      </section>
      <main className="container">
        <section className="section" style={{ paddingTop: 20 }}>
          {promotions.length > 0 ? (
            <PromoGrid promotions={promotions} limit={20} priorityFirst />
          ) : (
            <div className="notice warn">ยังไม่มีโปรโมชั่นที่แสดงอยู่ในขณะนี้ — สอบถามข้อเสนอล่าสุดได้ที่สาขา</div>
          )}
          <div className="grid-2" style={{ marginTop: 14 }}>
            <Link className="btn btn-red btn-lg" href="/test-drive"><Icon name="wheel" size={20} color="#fff" />นัดทดลองขับพร้อมรับข้อเสนอ</Link>
            <Link className="btn btn-outline btn-lg" href="/price">ดูตารางผ่อนทุกรุ่น</Link>
          </div>
          {/* zip #40 — ลิงก์ไปหน้าโปรรายเดือน (ลงวันที่) ให้ Google เจอ */}
          <p className="small mute" style={{ marginTop: 18, display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <span>โปรโมชั่นรายเดือน:</span>
            {listMonths().map((k) => (
              <Link key={k} href={`/promotion/${k}`} className="sec-link">{parseMonth(k)?.labelBE}</Link>
            ))}
          </p>
        </section>
        {/* ลิงก์หน้าโปรรายรุ่น (11 ธ.ค. 2026) */}
        <section className="section" style={{ paddingTop: 0 }}>
          <div className="sec-head"><div><h2>โปรโมชั่นรายรุ่น</h2></div></div>
          <p style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {models.filter((m) => m.priceFrom > 0).map((m) => (
              <Link key={m.id} className="btn btn-outline" style={{ height: 36, fontSize: 13 }} href={`/promotion/${m.slug}`}>
                โปร BYD {m.name}
              </Link>
            ))}
          </p>
        </section>
        {/* ราคาเป็นตัวหนังสือคู่กับโปรฯ ในหน้าเดียว ให้ Google และ AI อ่านได้ (11 ธ.ค. 2026) */}
        <StartPriceTable
          models={models}
          settings={settings}
          title={`ราคาเริ่มต้น BYD ทุกรุ่น ${monthLabel}`.trim()}
          validUntil={thLongDate(nearestPromoEnd(promotions)) || undefined}
          note={extendedExpoPromo(promotions) ? `เป็นราคา${EXPO_EXTENDED_LABEL}` : undefined}
        />
        {/* คำถามแบบที่คนถาม Google และ AI จริง ตอบด้วยตัวเลขจากหลังบ้าน */}
        {faq.length > 0 ? (
          <section className="section" style={{ paddingTop: 0 }}>
            <div className="sec-head"><div><h2>คำถามที่พบบ่อยเรื่องราคาและโปรโมชั่น BYD</h2></div></div>
            <Faq items={faq} />
          </section>
        ) : null}
      </main>
    </>
  )
}
