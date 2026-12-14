import type { Metadata } from 'next'
import Link from 'next/link'
import Icon from '@/components/Icons'
import CarImage from '@/components/CarImage'
import { PromoGrid, Faq } from '@/components/Cards'
import Jsonld, { breadcrumbLd, faqLd } from '@/components/Jsonld'
import { baht } from '@/lib/format'
import { financeTable } from '@/lib/finance'
import { modelPromoFaq, priceRowsOf } from '@/lib/modelPromo'
import { nearestPromoEnd, thLongDate, extendedExpoPromo, EXPO_EXTENDED_LABEL } from '@/lib/promoFaq'
import { parseMonth, monthKey } from '@/lib/promoMonth'
import { seoName, shortThaiDate } from '@/lib/seoModel'
import type { CarModel } from '@/lib/types'
import type { getSiteData } from '@/lib/data'

type SiteData = Awaited<ReturnType<typeof getSiteData>>

/**
 * หน้าโปรโมชันรายรุ่น /promotion/<slug> (11 ธ.ค. 2026)
 * ใช้ route เดียวกับหน้าโปรรายเดือน /promotion/YYYY-MM (Next ให้มี segment แบบตัวแปรได้ชั้นละตัวเดียว)
 * หน้า [month] เช็คก่อนว่าเป็นเดือนไหม ไม่ใช่ค่อยหาเป็นรุ่นรถ
 */

const dateLabel = () => parseMonth(monthKey())?.labelBE || ''

/** เงินดาวน์ 3 ระดับ (น้อยสุด ค่าตั้งต้น มากสุด) เหมือนตารางย่อในหน้ารุ่น */
const pickDowns = (ft: ReturnType<typeof financeTable>) =>
  Array.from(new Set([ft.downs[ft.downs.length - 1], ft.defaultDown, ft.downs[0]]))
    .filter((d) => typeof d === 'number')
    .sort((a, b) => a - b)

export function modelPromoMetadata(m: CarModel, site: SiteData): Metadata {
  const ft = financeTable(site.settings)
  const { perMonth } = ft.pay(m.priceFrom, ft.defaultDown, ft.defaultTerm)
  const end = nearestPromoEnd(site.promotions)
  const name = seoName(m)
  const title = `โปรโมชั่น BYD ${name} ${dateLabel()} ราคาเริ่ม ${baht(m.priceFrom)} บาท`.replace(/\s+/g, ' ')
  const description =
    `โปรโมชั่น BYD ${name} ล่าสุดจาก Hi-Class EV Car ราคาเริ่มต้น ${baht(m.priceFrom)} บาท` +
    (end ? ` ถึง ${shortThaiDate(end)}` : extendedExpoPromo(site.promotions) ? ` ${EXPO_EXTENDED_LABEL}` : '') +
    ` ผ่อนประมาณ ${baht(perMonth)} บาท/เดือน ดูราคาทุกรุ่นย่อย ค่างวด และนัดทดลองขับฟรี ${site.branches.length} สาขา`
  return {
    title,
    description,
    alternates: { canonical: `/promotion/${m.slug}` },
    openGraph: { title, description, type: 'website' },
  }
}

export default function ModelPromo({ m, site }: { m: CarModel; site: SiteData }) {
  const { models, branches, promotions, settings } = site
  const ft = financeTable(settings)
  const downs = pickDowns(ft)
  const pay = (price: number, down: number) => ft.pay(price, down, ft.defaultTerm).perMonth
  const rows = priceRowsOf(m)
  const end = thLongDate(nearestPromoEnd(promotions))
  const label = dateLabel()
  const name = seoName(m)
  const faq = modelPromoFaq({ m, branches, promotions, monthLabel: label, perMonth: pay, downs, term: ft.defaultTerm, mainPhone: settings.mainPhone })
  const others = models.filter((x) => x.id !== m.id && x.priceFrom > 0)
  const cell = { padding: '10px 12px' } as const
  const num = { ...cell, textAlign: 'right', whiteSpace: 'nowrap' } as const

  return (
    <>
      <Jsonld data={breadcrumbLd([{ name: 'โปรโมชั่น', path: '/promotion' }, { name: `BYD ${m.name}`, path: `/promotion/${m.slug}` }])} />
      {faq.length > 0 ? <Jsonld data={faqLd(faq)} /> : null}
      <section className="page-head">
        <div className="container">
          <p className="kicker">Promotion | BYD {m.name}</p>
          <h1>โปรโมชั่น BYD {name} {label}</h1>
          <p className="lead">
            {rows.length ? `ราคาเริ่มต้น ${baht(rows[0].price)} บาท ผ่อนประมาณ ${baht(pay(rows[0].price, ft.defaultDown))} บาทต่อเดือน (ดาวน์ ${ft.defaultDown}% ${ft.defaultTerm} งวด)` : ''}
            {end ? ` ข้อเสนอปัจจุบันใช้ได้ถึงวันที่ ${end}` : extendedExpoPromo(promotions) ? ` ${EXPO_EXTENDED_LABEL}` : ''} ใช้ได้ทั้ง {branches.length} สาขาในกรุงเทพฯ
          </p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
            <Link className="btn btn-red" href={`/test-drive?model=${encodeURIComponent(m.name)}`}><Icon name="wheel" size={18} color="#fff" />นัดทดลองขับ {m.name}</Link>
            <Link className="btn btn-outline" href={`/car-model/${m.slug}`}>สเปคและสี {m.name}</Link>
            <Link className="btn btn-outline" href={`/price/${m.slug}`}>ตารางผ่อนเต็ม</Link>
          </div>
        </div>
      </section>

      <main className="container">
        <section className="section" style={{ paddingTop: 20 }}>
          <div className="grid-2" style={{ alignItems: 'center', gap: 20 }}>
            <div>
              <h2>ราคาและค่างวด BYD {name} ทุกรุ่นย่อย</h2>
              <p className="small mute" style={{ marginBottom: 10 }}>ค่างวดโดยประมาณ ผ่อน {ft.defaultTerm} งวด ยังไม่รวมค่าจดทะเบียนและประกันภัย</p>
            </div>
            <div className="model-visual"><CarImage media={m.heroImage} alt={`โปรโมชั่น BYD ${m.name}`} sizes="(max-width: 900px) 100vw, 480px" fallbackWidth={280} /></div>
          </div>
          <div className="card" style={{ overflowX: 'auto', marginTop: 12 }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
              <thead>
                <tr>
                  <th style={{ ...cell, textAlign: 'left' }}>รุ่นย่อย</th>
                  <th style={num}>ราคา (บาท)</th>
                  {downs.map((d) => <th key={d} style={num}>ดาวน์ {d}%</th>)}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.name} style={{ borderTop: '1px solid var(--line)' }}>
                    <td style={cell}><b>{r.name}</b>{r.note ? <span className="small mute"> | {r.note}</span> : null}</td>
                    <td style={num}><b className="display">{baht(r.price)}</b></td>
                    {downs.map((d) => <td key={d} style={num}>{baht(pay(r.price, d))}/เดือน</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="small mute" style={{ marginTop: 10 }}>
            ราคาอัปเดตตามแคมเปญล่าสุด{end ? ` ข้อเสนอปัจจุบันใช้ได้ถึงวันที่ ${end}` : ''} เงื่อนไขเป็นไปตามที่บริษัทกำหนด
          </p>
        </section>

        <section className="section" style={{ paddingTop: 0 }}>
          <div className="sec-head"><div><h2>ข้อเสนอที่ใช้กับ BYD {m.name} ได้ตอนนี้</h2></div></div>
          {promotions.length > 0 ? (
            <PromoGrid promotions={promotions} limit={6} />
          ) : (
            <div className="notice warn">ยังไม่มีโปรโมชั่นที่แสดงอยู่ในขณะนี้ สอบถามข้อเสนอล่าสุดได้ที่สาขา</div>
          )}
        </section>

        {faq.length > 0 ? (
          <section className="section" style={{ paddingTop: 0 }}>
            <div className="sec-head"><div><h2>คำถามเรื่องโปรโมชั่น BYD {m.name}</h2></div></div>
            <Faq items={faq} />
          </section>
        ) : null}

        {others.length > 0 ? (
          <section className="section" style={{ paddingTop: 0 }}>
            <div className="sec-head"><div><h2>โปรโมชั่นรุ่นอื่น</h2></div></div>
            <p style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {others.map((x) => (
                <Link key={x.id} className="btn btn-outline" style={{ height: 36, fontSize: 13 }} href={`/promotion/${x.slug}`}>
                  BYD {x.name} เริ่ม {baht(x.priceFrom)}
                </Link>
              ))}
            </p>
          </section>
        ) : null}
      </main>
    </>
  )
}
