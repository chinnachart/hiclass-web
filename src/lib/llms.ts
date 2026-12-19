import { baht, fmtPhone, rangeLabel } from './format'
import { parseMonth, monthKey } from './promoMonth'
import { thLongDate, type FaqItem } from './promoFaq'
import type { Branch, CarModel, Promotion } from './types'

/**
 * เนื้อหาไฟล์ /llms.txt — สารบัญเว็บสำหรับ AI (ChatGPT, Gemini ฯลฯ)
 * สร้างจากข้อมูลหลังบ้านชุดเดียวกับหน้าเว็บ ทีมการตลาดแก้รุ่น ราคา โปรฯ สาขา แล้วไฟล์นี้เปลี่ยนตามเอง
 * เป็นฟังก์ชันล้วน (ไม่ต่อฐานข้อมูล) เพื่อให้เทสต์ด้วยข้อมูลจำลองได้
 */

/** ข้อความจากหลังบ้าน: ยุบขึ้นบรรทัดใหม่ให้เหลือบรรทัดเดียว */
const oneLine = (s?: string | null) => (s || '').replace(/\s+/g, ' ').trim()

export function buildLlmsTxt({
  site,
  models,
  branches,
  promotions,
  faq = [],
  now = new Date(),
}: {
  site: string
  models: CarModel[]
  branches: Branch[]
  promotions: Promotion[]
  /** คำถามที่พบบ่อยเรื่องราคาและโปรฯ ชุดเดียวกับหน้า /promotion */
  faq?: FaqItem[]
  now?: Date
}): string {
  const u = (path: string) => `${site}${path}`
  const month = monthKey(now)
  const monthLabel = parseMonth(month)?.labelBE || ''
  const priced = models.filter((m) => m.priceFrom > 0)
  const rentals = models.filter((m) => m.rentalAvailable)
  const out: string[] = []

  out.push('# BYD Hi-Class EV Car')
  out.push('')
  out.push(
    `> ตัวแทนจำหน่ายรถยนต์ BYD อย่างเป็นทางการ โชว์รูม ${branches.length} สาขาในกรุงเทพฯ และปริมณฑล จำหน่ายรถยนต์ไฟฟ้าและปลั๊กอินไฮบริด BYD ${models.length} รุ่น พร้อมศูนย์บริการหลังการขาย บริการรถเช่า และรับเทิร์นรถเก่า`,
  )
  out.push('')
  out.push(
    `ข้อมูลในไฟล์นี้สร้างจากระบบของเว็บโดยอัตโนมัติ อัปเดตล่าสุด ${thLongDate(now.toISOString())} ราคาและโปรโมชั่นเปลี่ยนตามแคมเปญ ข้อมูลล่าสุดอยู่บนหน้าเว็บตามลิงก์ด้านล่าง เว็บนี้เป็นภาษาไทย`,
  )

  out.push('')
  out.push('## รุ่นรถ BYD และราคาเริ่มต้น')
  out.push('')
  for (const m of models) {
    const parts = [oneLine(m.tagline)]
    if (m.priceFrom > 0) parts.push(`ราคาเริ่มต้น ${baht(m.priceFrom)} บาท`)
    if (m.rangeKm) parts.push(`${rangeLabel(m)} ${m.rangeKm} กม.`)
    const variants = (m.variants || []).filter((v) => v.name && v.price > 0)
    if (variants.length > 1) parts.push(`รุ่นย่อย ${variants.map((v) => `${oneLine(v.name)} ${baht(v.price)} บาท`).join(', ')}`)
    parts.push(`ตารางผ่อน ${u(`/price/${m.slug}`)}`)
    parts.push(`โปรโมชั่น ${u(`/promotion/${m.slug}`)}`)
    out.push(`- [BYD ${m.name}](${u(`/car-model/${m.slug}`)}): ${parts.filter(Boolean).join(' | ')}`)
  }

  out.push('')
  out.push('## ราคา ตารางผ่อน และเปรียบเทียบรุ่น')
  out.push('')
  out.push(`- [ราคา BYD ทุกรุ่น พร้อมตารางผ่อน](${u('/price')}): ราคาเริ่มต้นและค่างวดต่อเดือนทุกรุ่น ปรับเงินดาวน์และจำนวนงวดได้`)
  out.push(`- [เปรียบเทียบรุ่น BYD](${u('/compare')}): เทียบราคาและสเปกระหว่างรุ่น`)
  out.push(`- [รุ่นรถทั้งหมด](${u('/car-model')}): รวมทุกรุ่นที่จำหน่าย${priced.length ? ` ${priced.length} รุ่น` : ''}`)

  out.push('')
  out.push('## โปรโมชั่นที่ใช้ได้ตอนนี้')
  out.push('')
  for (const p of promotions) {
    const end = thLongDate(p.endDate)
    const parts = [oneLine(p.summary), end ? `ถึงวันที่ ${end}` : ''].filter(Boolean)
    out.push(`- [${oneLine(p.title)}](${u('/promotion')}): ${parts.join(' | ')}`)
  }
  out.push(`- [โปรโมชั่น BYD เดือนนี้](${u('/promotion')}): ข้อเสนอที่ใช้ได้ตอนนี้ทุกสาขา พร้อมราคาเริ่มต้นทุกรุ่น`)
  if (monthLabel) out.push(`- [โปรโมชั่น BYD เดือน${monthLabel}](${u(`/promotion/${month}`)}): โปรโมชั่นและข่าวแคมเปญประจำเดือน`)

  if (faq.length > 0) {
    out.push('')
    out.push('## คำถามที่พบบ่อยเรื่องราคาและโปรโมชั่น')
    out.push('')
    for (const f of faq) out.push(`- ${oneLine(f.question)}: ${oneLine(f.answer)}`)
  }

  out.push('')
  out.push('## สาขา')
  out.push('')
  for (const b of branches) {
    const parts = [oneLine(b.address), b.phone ? `โทร ${fmtPhone(b.phone)}` : '', b.openHours ? `เปิด ${oneLine(b.openHours)}` : ''].filter(Boolean)
    out.push(`- [BYD Hi-Class สาขา${b.name}](${u(`/branches/${b.code}`)}): ${parts.join(' | ')}`)
  }
  out.push(`- [สาขาทั้งหมด](${u('/branches')}): แผนที่และช่องทางติดต่อทุกสาขา`)

  out.push('')
  out.push('## บริการ')
  out.push('')
  out.push(
    `- [รถเช่า BYD](${u('/rental')}): เช่ารถยนต์ไฟฟ้า BYD รายวันและรายเดือน${rentals.length ? ` รุ่นที่มีให้เช่า ${rentals.map((m) => m.name).join(', ')}` : ''}`,
  )
  out.push(`- [ศูนย์บริการ](${u('/service')}): นัดหมายเข้าศูนย์บริการ ซ่อมบำรุง และบริการหลังการขาย`)
  out.push(`- [เทิร์นรถเก่า](${u('/trade-in')}): ประเมินราคารถเก่าเพื่อแลกซื้อ BYD`)
  out.push(`- [ต่อประกันรถ BYD Hi-Class EV Care](${u('/ev-care')}): ขอใบเสนอราคาประกันรถยนต์ไฟฟ้าและไฮบริด BYD ทุกรุ่น ผ่านพาร์ทเนอร์ บริษัท โคโรเนท โบรกเกอร์ จำกัด ฟรีไม่มีข้อผูกมัด รถที่ไม่ได้ออกจาก Hi-Class ก็ขอได้`)
  out.push(`- [นัดทดลองขับ](${u('/test-drive')}): จองทดลองขับที่สาขาใกล้บ้าน`)
  out.push(`- [ลงทะเบียนรับข้อเสนอ](${u('/register')}): ฝากข้อมูลให้ทีมขายติดต่อกลับพร้อมข้อเสนอ`)

  out.push('')
  out.push('## ข้อมูลเพิ่มเติม')
  out.push('')
  out.push(`- [คำถามที่พบบ่อย](${u('/faq')}): คำถามเรื่องรถ BYD การซื้อ การชาร์จ และบริการ`)
  out.push(`- [รีวิวจากลูกค้า](${u('/reviews')}): ความเห็นจากลูกค้าที่ออกรถกับ Hi-Class`)
  out.push(`- [ภาพส่งมอบรถ](${u('/delivery')}): ภาพส่งมอบรถให้ลูกค้า`)
  out.push(`- [รางวัล](${u('/awards')}): รางวัลที่ BYD Hi-Class ได้รับ`)
  out.push(`- [ข่าวสารและกิจกรรม](${u('/news')}): ข่าวแคมเปญ กิจกรรม และบทความ`)
  // 19 ธ.ค. 2026: บทความต่อประกันรถ BYD 4 เรื่อง (หมวดความรู้ ลิงก์ไป /ev-care)
  out.push(`- [ต่อประกันรถ BYD ต้องทำอย่างไร เตรียมเอกสารอะไรบ้าง](${u('/news/byd-insurance-renewal-guide')}): ขั้นตอนต่อประกัน 4 ขั้น เอกสารที่ใช้ และควรเริ่มก่อนหมดอายุราว 1 เดือน`)
  out.push(`- [ประกันรถยนต์ไฟฟ้าต่างจากรถน้ำมันอย่างไร](${u('/news/ev-insurance-checklist')}): 6 เรื่องที่ควรเช็คก่อนต่อประกัน BYD เช่น แบตเตอรี่ อุปกรณ์ชาร์จ และซ่อมศูนย์`)
  out.push(`- [ประกันชั้น 1, 2+, 3+ สำหรับรถ BYD เลือกแบบไหนดี](${u('/news/byd-insurance-class-1-2plus-3plus')}): เทียบความคุ้มครองแต่ละชั้นและเหมาะกับใคร`)
  out.push(`- [มีคนโทรมาเสนอต่อประกันรถ BYD เช็คอย่างไรว่าเป็นของจริง](${u('/news/byd-insurance-call-check')}): 3 ข้อเช็คเจ้าหน้าที่โครงการ Hi-Class EV Care`)
  out.push(`- [ติดต่อเรา](${u('/contact')}): ช่องทางติดต่อทุกสาขา`)
  out.push(`- [ร่วมงานกับเรา](${u('/careers')}): ตำแหน่งงานที่เปิดรับ`)
  out.push('')

  return out.join('\n')
}
