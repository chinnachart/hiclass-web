import type { Metadata } from 'next'
import Link from 'next/link'
import Icon from '@/components/Icons'
import { Faq } from '@/components/Cards'
import Jsonld, { breadcrumbLd, faqLd } from '@/components/Jsonld'
import { getPageContent, getSiteData } from '@/lib/data'
import { financeTable } from '@/lib/finance'
import { baht } from '@/lib/format'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'คำถามที่พบบ่อย ซื้อ BYD ทดลองขับ ผ่อน เทิร์นรถ ศูนย์บริการ | Hi-Class',
  description:
    'รวมคำถามที่ลูกค้าถามบ่อยก่อนซื้อ BYD กับ Hi-Class EV Car ทั้งการนัดทดลองขับ ค่างวด เทิร์นรถเก่า เช่ารถ และศูนย์บริการ 6 สาขาในกรุงเทพฯ',
  alternates: { canonical: '/faq' },
}

/**
 * หน้ารวมคำถาม — ดึงชุดเดียวกับหน้าบริการ/เทิร์นรถ/เช่ารถจากหลังบ้าน (แก้ที่เดียวเปลี่ยนทั้งสองหน้า)
 * FAQPage schema ใส่เฉพาะคำถามที่มีหน้านี้หน้าเดียว (ซื้อรถ/ค่างวด/ค่าเช่า) ชุดที่หน้าต้นทางใส่ไว้แล้วไม่ใส่ซ้ำ
 * คำตอบค่างวดและค่าเช่าคำนวณจากราคาและตารางดอกเบี้ยในหลังบ้าน ตัวเลขจึงตรงกับหน้า /price และ /rental เสมอ (audit 17 ธ.ค. 2026)
 */
export default async function FaqPage() {
  const [{ branches, models, settings }, pc] = await Promise.all([getSiteData(), getPageContent()])
  const names = branches.map((b) => b.name).join(' ')

  const fin = financeTable(settings)
  const priced = models.filter((m) => m.priceFrom > 0).sort((a, b) => a.priceFrom - b.priceFrom)
  const payOf = (price: number) => fin.pay(price, fin.defaultDown, fin.defaultTerm)
  const sample = [priced[0], priced[Math.floor(priced.length / 2)], priced[priced.length - 1]].filter(
    (m, i, arr) => m && arr.findIndex((x) => x?.id === m.id) === i,
  )
  const payAnswer = sample.length
    ? `ตัวอย่างค่างวด ดาวน์ ${fin.defaultDown}% ผ่อน ${fin.defaultTerm} งวด: ` +
      sample
        .map((m) => {
          const p = payOf(m.priceFrom)
          return `BYD ${m.name} ราคา ${baht(m.priceFrom)} บาท ดาวน์ ${baht(p.down)} บาท ผ่อนประมาณ ${baht(p.perMonth)} บาทต่อเดือน (ดอกเบี้ย ${p.rate}% ต่อปี)`
        })
        .join(' | ') +
      ` ตัวเลขเป็นค่าประมาณจากราคาเริ่มต้น ปรับดาวน์ ${Math.min(...fin.downs)}–${Math.max(...fin.downs)}% และ 48–84 งวดได้เองที่หน้าตารางผ่อน ดอกเบี้ยจริงขึ้นกับไฟแนนซ์ที่อนุมัติ`
    : 'ขึ้นอยู่กับรุ่น เงินดาวน์ และจำนวนงวด ดูค่างวดทุกรุ่นได้ทันทีที่หน้าตารางผ่อน ปรับดาวน์และงวดได้เอง'

  const rentals = models.filter((m) => m.rentalAvailable && ((m.rentalDaily || 0) > 0 || (m.rentalMonthly || 0) > 0))
  const rentQa = rentals.length
    ? {
        question: 'เช่ารถ BYD ราคาวันละเท่าไหร่',
        answer:
          'ค่าเช่ารถ BYD ที่ Hi-Class: ' +
          rentals
            .map(
              (m) =>
                `BYD ${m.name}` +
                ((m.rentalDaily || 0) > 0 ? ` วันละ ${baht(m.rentalDaily)} บาท` : '') +
                ((m.rentalMonthly || 0) > 0 ? ` เดือนละ ${baht(m.rentalMonthly)} บาท` : ''),
            )
            .join(' | ') +
          ' ราคาอาจเปลี่ยนตามช่วงเวลา ดูรถว่างและจองได้ที่หน้าเช่ารถ',
        links: [{ href: '/rental', label: 'ดูราคาเช่าและจองรถ' }],
      }
    : null

  const buy = [
    {
      question: 'นัดทดลองขับ BYD มีค่าใช้จ่ายไหม',
      answer: `ทดลองขับฟรีทุกรุ่น ไม่มีข้อผูกมัด ที่ Hi-Class ทั้ง ${branches.length} สาขา (${names}) กรอกชื่อกับเบอร์ในหน้านัดทดลองขับ ทีมขายโทรยืนยันคิวภายใน 25 นาทีในเวลาทำการ`,
    },
    {
      question: 'ผ่อน BYD เดือนละเท่าไหร่',
      answer: payAnswer,
      links: [{ href: '/price', label: 'ตารางผ่อนทุกรุ่น' }],
    },
    {
      question: 'ยังเลือกรุ่นไม่ได้ ควรเริ่มจากตรงไหน',
      answer: 'ใช้หน้าเปรียบเทียบรุ่น เลือก 2–3 รุ่นมาเทียบราคา ค่างวด ระยะทางต่อการชาร์จ และสเปกหลักได้ในหน้าเดียว หรือนัดทดลองขับหลายรุ่นในวันเดียวกันที่สาขา',
      links: [{ href: '/compare', label: 'เปรียบเทียบรุ่น' }, { href: '/price', label: 'ตารางผ่อน' }],
    },
  ]

  // หมวดประกันภัย: คำถามชุดเดียวกับหน้า /ev-care แบบย่อ ทุกข้อลิงก์ไป /ev-care (ไม่ใส่ใน FAQPage ของหน้านี้ ให้หน้า /ev-care เป็นหน้าหลัก)
  const evLink = [{ href: '/ev-care', label: 'ขอใบเสนอราคาประกันฟรี' }]
  const insurance = [
    { question: 'ประกันรถ BYD ใกล้หมดอายุ ควรเริ่มต่อเมื่อไร', answer: 'ขอใบเสนอราคาก่อนวันหมดอายุราว 1 เดือน จะมีเวลาเทียบแผนและรถไม่ขาดประกัน', links: evLink },
    { question: 'ต่อประกันรถ BYD แล้วต้องต่อ พ.ร.บ. ด้วยไหม', answer: 'พ.ร.บ. เป็นประกันภาคบังคับ แยกจากประกันภาคสมัครใจ ถามเจ้าหน้าที่โครงการได้ว่าทำพร้อมกันได้หรือไม่', links: evLink },
    { question: 'ประกันรถยนต์ไฟฟ้าคุ้มครองแบตเตอรี่ไหม', answer: 'ขึ้นกับกรมธรรม์ ความเสียหายจากอุบัติเหตุเป็นเรื่องของประกัน ความบกพร่องจากการผลิตเป็นเรื่องของการรับประกันจาก BYD', links: evLink },
    { question: 'เคลมแล้วซ่อมที่ศูนย์บริการ BYD ได้ไหม', answer: 'ขึ้นกับประเภทการซ่อมในกรมธรรม์ (ซ่อมศูนย์หรือซ่อมอู่) ต้องการซ่อมศูนย์ให้แจ้งตอนขอใบเสนอราคา', links: evLink },
  ]

  const groups = [
    { id: 'buy', title: 'ซื้อรถและทดลองขับ', items: buy, more: { href: '/test-drive', label: 'นัดทดลองขับฟรี' } },
    { id: 'trade-in', title: 'เทิร์นรถเก่า', items: pc.tiFaq || [], more: { href: '/trade-in', label: 'ประเมินราคารถเทิร์น' } },
    { id: 'service', title: 'ศูนย์บริการและหลังการขาย', items: pc.svFaq || [], more: { href: '/service', label: 'นัดเข้าศูนย์บริการ' } },
    { id: 'insurance', title: 'ประกันภัยรถยนต์', items: insurance, more: { href: '/ev-care', label: 'ต่อประกันรถ BYD กับ Hi-Class EV Care' } },
    { id: 'rental', title: 'เช่ารถ BYD', items: [...(rentQa ? [rentQa] : []), ...(pc.rtFaq || [])], more: { href: '/rental', label: 'ดูรถเช่า' } },
  ].filter((g) => g.items.length > 0)

  return (
    <>
      <Jsonld data={breadcrumbLd([{ name: 'คำถามที่พบบ่อย', path: '/faq' }])} />
      <Jsonld data={faqLd([...buy, ...(rentQa ? [rentQa] : [])].map(({ question, answer }) => ({ question, answer })))} />
      <section className="page-head">
        <div className="container">
          <p className="kicker"><Icon name="chat" size={14} />คำถามที่พบบ่อย</p>
          <h1>ทุกคำตอบก่อนซื้อ BYD กับ Hi-Class</h1>
          <p className="lead">รวมเรื่องที่ลูกค้าถามบ่อย ทั้งทดลองขับ ค่างวด เทิร์นรถเก่า และศูนย์บริการ ไม่เจอคำตอบที่ต้องการ โทรหรือทักแชทสาขาที่สะดวกได้เลย</p>
          <p style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
            {groups.map((g) => (
              <a key={g.id} className="btn btn-outline" style={{ height: 36, fontSize: 13 }} href={`#${g.id}`}>{g.title}</a>
            ))}
            <Link className="btn btn-outline" style={{ height: 36, fontSize: 13 }} href="/price">ตารางผ่อน</Link>
            <Link className="btn btn-outline" style={{ height: 36, fontSize: 13 }} href="/compare">เปรียบเทียบรุ่น</Link>
          </p>
        </div>
      </section>
      <main className="container">
        {groups.map((g) => (
          <section key={g.id} id={g.id} className="section">
            <h2>{g.title}</h2>
            <Faq items={g.items} />
            <p style={{ marginTop: 12 }}>
              <Link className="more" href={g.more.href}>{g.more.label} <Icon name="arrow" size={14} /></Link>
            </p>
          </section>
        ))}
      </main>
    </>
  )
}
