import { baht, fmtPhone } from './format'
import { thLongDate } from './promoFaq'
import { seoName } from './seoModel'
import type { Branch, CarModel, Promotion } from './types'

/**
 * หน้าโปรโมชันรายรุ่น /promotion/<รุ่น> (11 ธ.ค. 2026)
 * Metromobile มีหน้าแบบนี้ครบ 10 รุ่น เราเคยมีแค่หน้าโปรรวม
 * ตอบคำค้น "byd dolphin โปรโมชั่นล่าสุด" "โปร atto 3" ด้วยตัวเลขจากหลังบ้าน
 * เป็นฟังก์ชันล้วน (ไม่ต่อฐานข้อมูล) เพื่อให้เทสต์ด้วยข้อมูลจำลองได้
 *
 * คำถามตั้งให้ต่างจากหน้ารุ่น /car-model (ที่ถาม "ราคาเท่าไหร่" "ผ่อนเดือนละเท่าไหร่")
 * เพราะ Google ให้มี schema คำถามเดียวกันแค่หน้าเดียว
 */

export type PriceRow = { name: string; price: number; note?: string | null }

/** รุ่นย่อยที่มีราคา ถ้าไม่มีรุ่นย่อยใช้ราคาเริ่มต้นของรุ่น */
export function priceRowsOf(m: CarModel): PriceRow[] {
  const v = (m.variants || []).filter((x) => x.name && x.price > 0)
  if (v.length > 0) return v
  return m.priceFrom > 0 ? [{ name: m.name, price: m.priceFrom, note: null }] : []
}

export function modelPromoFaq({
  m,
  branches,
  promotions,
  monthLabel,
  perMonth,
  downs,
  term,
  mainPhone,
}: {
  m: CarModel
  branches: Branch[]
  promotions: Promotion[]
  monthLabel: string
  /** ค่างวดต่อเดือนของราคานั้นที่เงินดาวน์ (%) ที่ให้ */
  perMonth: (price: number, down: number) => number
  /** เงินดาวน์ที่ใช้ตอบ เรียงน้อยไปมาก */
  downs: number[]
  term: number
  mainPhone?: string | null
}): { question: string; answer: string }[] {
  const name = `BYD ${seoName(m)}`
  const rows = priceRowsOf(m)
  if (rows.length === 0) return []
  const out: { question: string; answer: string }[] = []
  const when = monthLabel ? ` เดือน${monthLabel}` : ''
  const live = promotions.filter((p) => p.title)

  out.push({
    question: `โปรโมชั่น ${name}${when} มีอะไรบ้าง`,
    answer: live.length
      ? live
          .slice(0, 3)
          .map((p) => `${p.title.replace(/\s+/g, ' ').trim()}${p.endDate ? ` ใช้ได้ถึงวันที่ ${thLongDate(p.endDate)}` : ''}`)
          .join(' | ') + ` ใช้กับ ${name} ได้ทุกสาขา สิทธิพิเศษตามรุ่นรถเป็นไปตามเงื่อนไขที่บริษัทกำหนด`
      : `สอบถามข้อเสนอล่าสุดของ ${name} ได้ทุกสาขา หรือกดนัดทดลองขับ ทีมขายจะแจ้งโปรโมชั่นที่ใช้ได้ตอนนี้`,
  })

  out.push({
    question: `ราคาโปร ${name} ตอนนี้เท่าไหร่`,
    answer:
      rows.length > 1
        ? `${name} ราคาเริ่มต้น ${baht(rows[0].price)} บาท แยกตามรุ่นย่อย: ${rows.map((r) => `${r.name} ${baht(r.price)} บาท`).join(', ')} ราคายังไม่รวมค่าจดทะเบียนและประกันภัย`
        : `${name} ราคาเริ่มต้น ${baht(rows[0].price)} บาท ราคายังไม่รวมค่าจดทะเบียนและประกันภัย`,
  })

  if (downs.length > 0) {
    out.push({
      question: `ดาวน์ ${name} เท่าไหร่ ผ่อนเดือนละเท่าไหร่`,
      answer:
        `${name} ราคาเริ่มต้น ${baht(rows[0].price)} บาท ผ่อน ${term} งวด: ` +
        downs.map((d) => `ดาวน์ ${d}% (${baht(Math.round((rows[0].price * d) / 100))} บาท) ผ่อนประมาณ ${baht(perMonth(rows[0].price, d))} บาทต่อเดือน`).join(', ') +
        ' ตัวเลขเป็นค่าประมาณ อัตราดอกเบี้ยจริงขึ้นกับไฟแนนซ์และแคมเปญ',
    })
  }

  if (branches.length > 0) {
    out.push({
      question: `ซื้อ ${name} ราคาโปรได้ที่ไหน`,
      answer:
        `BYD Hi-Class EV Car ตัวแทนจำหน่าย BYD อย่างเป็นทางการ ${branches.length} สาขา ได้แก่ ${branches.map((b) => b.name).join(', ')} ` +
        `มี ${name} ให้ดูและทดลองขับ${mainPhone ? ` โทรสอบถาม ${fmtPhone(mainPhone)}` : ''}`,
    })
  }

  return out
}
