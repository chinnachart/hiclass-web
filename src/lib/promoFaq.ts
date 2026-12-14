import { baht, fmtPhone } from './format'
import type { Branch, CarModel, Promotion } from './types'

/**
 * คำถามที่พบบ่อยของหน้า /promotion และไฟล์ /llms.txt (11 ธ.ค. 2026)
 * คำตอบสร้างจากข้อมูลหลังบ้าน (ราคา โปรฯ สาขา) จึงเปลี่ยนตามเองเมื่อทีมการตลาดแก้ราคาหรือโปรฯ
 * เขียนเป็นคำถามแบบที่คนพิมพ์ถาม Google, ChatGPT และ Gemini จริง และตอบด้วยตัวเลขในประโยคแรก
 * เป็นฟังก์ชันล้วน (ไม่ต่อฐานข้อมูล) เพื่อให้เทสต์ด้วยข้อมูลจำลองได้
 *
 * ข้อควรระวัง: อย่าใช้คำถามซ้ำกับหน้า /price (Google ให้มี schema คำถามเดียวกันแค่หน้าเดียว)
 */

const oneLine = (s?: string | null) => (s || '').replace(/\s+/g, ' ').trim()

/** วันที่แบบไทยเต็ม เช่น 13 ธันวาคม 2569 (เวลาไทย) */
export const thLongDate = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Bangkok' })
    : ''

/** วันสิ้นสุดที่ใกล้ที่สุดของโปรฯ ที่แสดงอยู่ (ใช้บอกว่าราคาและข้อเสนอตอนนี้ถึงวันไหน) */
export function nearestPromoEnd(promotions: Promotion[]): string | null {
  const ends = promotions.map((p) => p.endDate).filter((d): d is string => !!d).sort()
  return ends[0] || null
}

/**
 * แคมเปญ Motor Expo ที่ต่ออายุหลังจบงาน (14 ธ.ค. 2026 เจ้าของสั่ง): โปรฯ ที่ชื่อหรือป้ายมีคำว่า Motor Expo และไม่ได้ตั้งวันสิ้นสุด
 * ใช้เปิดคำถาม "ราคา Motor Expo หลังจบงาน" และข้อความ "ต่อแคมเปญ Motor Expo" แบบไม่บอกวันสิ้นสุด
 * ทีมการตลาดใส่วันสิ้นสุดหรือเปลี่ยนชื่อโปรฯ ในหลังบ้านเมื่อไร ข้อความชุดนี้หายเอง ไม่ต้องแก้โค้ด
 */
export function extendedExpoPromo(promotions: Promotion[]): Promotion | null {
  return promotions.find((p) => !p.endDate && /motor\s*expo/i.test(`${p.title || ''} ${p.badge || ''}`)) || null
}
export const EXPO_EXTENDED_LABEL = 'ต่อแคมเปญ Motor Expo'

export type FaqItem = { question: string; answer: string }

export function buildPromoFaq({
  models,
  branches,
  promotions,
  monthLabel,
  perMonth,
  downPercent,
  term,
  mainPhone,
}: {
  models: CarModel[]
  branches: Branch[]
  promotions: Promotion[]
  /** เช่น "ธันวาคม 2569" */
  monthLabel: string
  /** ค่างวดต่อเดือนของราคานั้น ตามดาวน์และงวดตั้งต้นของเว็บ */
  perMonth: (price: number) => number
  downPercent: number
  term: number
  mainPhone?: string | null
}): FaqItem[] {
  const priced = models.filter((m) => m.priceFrom > 0).sort((a, b) => a.priceFrom - b.priceFrom)
  if (priced.length === 0) return []
  const out: FaqItem[] = []
  const when = monthLabel ? ` เดือน${monthLabel}` : ''
  const end = thLongDate(nearestPromoEnd(promotions))
  const cheapest = priced[0]
  const second = priced[1]
  const expo = extendedExpoPromo(promotions)

  out.push({
    question: `ราคา BYD${when} แต่ละรุ่นเริ่มต้นเท่าไหร่`,
    answer:
      `ราคาเริ่มต้น BYD ที่ Hi-Class EV Car${when}: ` +
      priced.map((m) => `BYD ${m.name} ${baht(m.priceFrom)} บาท`).join(', ') +
      `${end ? ` ข้อเสนอปัจจุบันใช้ได้ถึงวันที่ ${end}` : expo ? ` เป็นราคา${EXPO_EXTENDED_LABEL}` : ''} ราคายังไม่รวมค่าจดทะเบียนและประกันภัย และอาจเปลี่ยนตามแคมเปญ`,
  })

  if (expo) {
    // คนค้น "ราคา motor expo หลังงาน" ทั้งใน Google และถาม ChatGPT/Gemini: ตอบว่าต่อโปรฯ ในประโยคแรก ไม่บอกวันสิ้นสุด
    out.push({
      question: 'ราคา BYD งาน Motor Expo หลังจบงาน ยังได้ราคานี้อยู่ไหม',
      answer:
        `ได้ BYD Hi-Class EV Car ${EXPO_EXTENDED_LABEL} หลังจบงาน ราคาและข้อเสนอเดียวกับในงาน Motor Expo 2026 ` +
        `ราคาเริ่มต้น BYD ${cheapest.name} ${baht(cheapest.priceFrom)} บาท` +
        (second ? ` BYD ${second.name} ${baht(second.priceFrom)} บาท` : '') +
        ` จองได้${branches.length ? `ทั้ง ${branches.length} สาขา` : 'ทุกสาขา'} ข้อเสนอรายรุ่นสอบถามที่โชว์รูมหรือทาง LINE ได้`,
    })
    out.push({
      question: 'ไม่ได้ไปงาน Motor Expo ซื้อ BYD ราคาเดียวกับในงานได้ที่ไหน',
      answer:
        `ซื้อได้ที่โชว์รูม BYD Hi-Class EV Car ทุกสาขา${branches.length ? ` ได้แก่ ${branches.map((b) => b.name).join(', ')}` : ''} ` +
        `ช่วง${EXPO_EXTENDED_LABEL} ราคาเท่ากับในงาน ไม่ต้องเดินทางไปงาน นัดทดลองขับหรือขอใบเสนอราคาบนเว็บได้ฟรี`,
    })
  }

  out.push({
    question: 'BYD รุ่นไหนราคาถูกที่สุดตอนนี้',
    answer:
      `BYD ${cheapest.name} ราคาเริ่มต้น ${baht(cheapest.priceFrom)} บาท ค่างวดประมาณ ${baht(perMonth(cheapest.priceFrom))} บาทต่อเดือน (ดาวน์ ${downPercent}% ผ่อน ${term} งวด)` +
      (second ? ` รองลงมาคือ BYD ${second.name} ราคาเริ่มต้น ${baht(second.priceFrom)} บาท` : '') +
      ' ดูค่างวดทุกรุ่นได้ที่หน้าตารางผ่อน',
  })

  const dated = promotions.filter((p) => p.endDate)
  if (dated.length > 0) {
    out.push({
      question: 'โปรโมชั่น BYD ตอนนี้ใช้ได้ถึงวันไหน',
      answer:
        dated
          .slice(0, 3)
          .map((p) => `${oneLine(p.title)} ใช้ได้ถึงวันที่ ${thLongDate(p.endDate)}`)
          .join(' | ') + ' เงื่อนไขและสิทธิพิเศษตามรุ่นรถเป็นไปตามที่บริษัทกำหนด สอบถามรายละเอียดได้ทุกสาขา',
    })
  }

  if (branches.length > 0) {
    out.push({
      question: 'ซื้อรถ BYD ราคาโปรโมชั่นได้ที่สาขาไหนบ้าง',
      answer:
        `BYD Hi-Class EV Car เป็นผู้จำหน่ายรถยนต์ BYD อย่างเป็นทางการ มี ${branches.length} สาขา ได้แก่ ${branches.map((b) => b.name).join(', ')} ` +
        `โปรโมชั่นใช้ได้ทุกสาขา${mainPhone ? ` โทรสอบถามได้ที่ ${fmtPhone(mainPhone)}` : ''}`,
    })
  }

  out.push({
    question: 'อยากได้ใบเสนอราคาและข้อเสนอของรุ่นที่สนใจ ต้องทำอย่างไร',
    answer:
      'กดนัดทดลองขับหรือลงทะเบียนรับข้อเสนอบนเว็บ เลือกรุ่นและสาขาที่สะดวก ทีมขายของสาขานั้นจะติดต่อกลับพร้อมใบเสนอราคา ค่างวด และเงื่อนไขแคมเปญล่าสุด ไม่มีค่าใช้จ่ายและไม่มีข้อผูกมัด',
  })

  return out
}
