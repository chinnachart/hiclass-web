import type { Payload } from 'payload'
import { bkkTodayBounds, isPromoLiveToday } from './bkkDay'

/**
 * รายการ "สิ่งที่ต้องอัปเดต" ในหลังบ้านเว็บ (15 ธ.ค. 2026)
 * ใช้ทั้งกล่องในหน้าแรกหลังบ้าน และตัวเลขแดงที่เมนูซ้าย จึงรวมไว้ที่เดียว
 * red = ลูกค้าเห็นของผิดอยู่ตอนนี้ | amber = ควรแก้ แต่เว็บยังใช้งานได้
 */
export type AdminAlert = { level: 'red' | 'amber'; text: string; href: string; items?: string[]; total?: number }

const DAY = 864e5
const STALE_DAYS = 30
const MIN_WIDTH = 800

// เดือนไทยทั้งชื่อเต็มและตัวย่อ ใช้หาวันที่ที่เขียนไว้ในข้อความสไลด์ เช่น "1-13 ธ.ค." หรือ "ถึง 31 ธันวาคม"
const TH_MONTHS: [RegExp, number][] = [
  [/มกราคม|ม\.ค\./, 0], [/กุมภาพันธ์|ก\.พ\./, 1], [/มีนาคม|มี\.ค\./, 2], [/เมษายน|เม\.ย\./, 3],
  [/พฤษภาคม|พ\.ค\./, 4], [/มิถุนายน|มิ\.ย\./, 5], [/กรกฎาคม|ก\.ค\./, 6], [/สิงหาคม|ส\.ค\./, 7],
  [/กันยายน|ก\.ย\./, 8], [/ตุลาคม|ต\.ค\./, 9], [/พฤศจิกายน|พ\.ย\./, 10], [/ธันวาคม|ธ\.ค\./, 11],
]
const MONTH_SRC = TH_MONTHS.map(([r]) => r.source).join('|')
const DATE_RE = new RegExp(`(\\d{1,2})(?:\\s*(?:-|–|ถึง)\\s*(\\d{1,2}))?\\s*(${MONTH_SRC})`, 'g')

/** วันสุดท้ายที่เขียนไว้ในข้อความ (เวลาไทย) ถ้าไม่มีวันที่เลยคืน null */
export function lastDateInText(text: string, now: Date = new Date()): Date | null {
  const bkkNow = new Date(now.getTime() + 7 * 3600e3)
  const year = bkkNow.getUTCFullYear()
  const month = bkkNow.getUTCMonth()
  let last: Date | null = null
  for (const m of text.matchAll(DATE_RE)) {
    const day = Number(m[2] || m[1])
    const mi = TH_MONTHS.find(([r]) => r.test(m[3]))?.[1]
    if (mi === undefined || day < 1 || day > 31) continue
    // เดือนที่ห่างจากเดือนนี้เกินครึ่งปีไปข้างหน้า ถือเป็นปีที่แล้ว (เช่น เดือน ม.ค. เขียนว่า "31 ธ.ค.")
    const y = mi - month > 6 ? year - 1 : month - mi > 6 ? year + 1 : year
    const d = new Date(Date.UTC(y, mi, day, 16, 59, 59)) // 23:59:59 น. เวลาไทย
    if (!last || d > last) last = d
  }
  return last
}

function autoAlt(filename?: string | null) {
  return String(filename || '').replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim()
}

export async function getAdminAlerts(payload: Payload, now: Date = new Date()): Promise<AdminAlert[]> {
  const { dayStartIso } = bkkTodayBounds(now)
  const in7 = new Date(now.getTime() + 7 * DAY).toISOString()
  const staleIso = new Date(now.getTime() - STALE_DAYS * DAY).toISOString()

  const [models, promos, settings, drafts, media] = await Promise.all([
    payload.find({ collection: 'car-models', limit: 50, depth: 0, sort: 'sortOrder' }),
    payload.find({ collection: 'promotions', limit: 100, depth: 0 }),
    payload.findGlobal({ slug: 'site-settings', depth: 0 }),
    payload.find({ collection: 'news', where: { _status: { equals: 'draft' } }, draft: true, limit: 50, depth: 0, select: { title: true } }),
    payload.find({ collection: 'media', limit: 2000, depth: 0, pagination: false, select: { filename: true, alt: true, width: true } }),
  ])

  const out: AdminAlert[] = []
  const name = (m: { name?: string | null }) => m.name || ''

  // ── popup ──
  const s = settings as unknown as Record<string, unknown>
  if (s.popupEnabled) {
    if (!s.popupImage) out.push({ level: 'red', text: 'ป๊อปอัพเปิดอยู่แต่ยังไม่มีรูป ลูกค้าจะไม่เห็นอะไร', href: '/admin-evcar/globals/site-settings' })
    if (s.popupEnd && String(s.popupEnd) < dayStartIso) out.push({ level: 'amber', text: 'ป๊อปอัพหมดวันแล้วแต่ยังติ๊กเปิดอยู่ ปิดสวิตช์หรือเปลี่ยนรูปแคมเปญใหม่', href: '/admin-evcar/globals/site-settings' })
    if (!s.popupEnd) out.push({ level: 'amber', text: 'ป๊อปอัพยังไม่ได้ใส่วันสิ้นสุด จะเด้งไปเรื่อยๆ จนกว่าจะมีคนมาปิด', href: '/admin-evcar/globals/site-settings' })
  }

  // ── สไลด์หน้าแรก: ข้อความที่อ้างวันที่ที่ผ่านไปแล้ว ──
  const slides = (Array.isArray(s.heroSlides) ? s.heroSlides : []) as Record<string, unknown>[]
  const oldSlides = slides
    .map((sl, i) => ({ sl, i }))
    .filter(({ sl }) => sl.enabled !== false)
    .filter(({ sl }) => {
      const text = [sl.kicker, sl.title, sl.sub, sl.note, JSON.stringify(sl.chips || '')].map((x) => String(x || '')).join(' ')
      const last = lastDateInText(text, now)
      return last !== null && last.toISOString() < dayStartIso
    })
  if (oldSlides.length) {
    out.push({
      level: 'red',
      text: `สไลด์หน้าแรก ${oldSlides.length} ใบ อ้างวันที่ที่ผ่านไปแล้ว ลูกค้ายังเห็นอยู่`,
      href: '/admin-evcar/globals/site-settings',
      items: oldSlides.map(({ sl, i }) => `ใบที่ ${i + 1}: ${String(sl.kicker || sl.title || '').split('\n')[0].replace(/\*/g, '').slice(0, 40)}`),
    })
  }

  // ── โปรโมชั่น ──
  const live = promos.docs.filter((p) => isPromoLiveToday(p, now))
  const expiringSoon = live.filter((p) => p.endDate && p.endDate <= in7)
  if (expiringSoon.length) out.push({ level: 'amber', text: `${expiringSoon.length} โปรจะหมดอายุภายใน 7 วัน ต่ออายุหรือปล่อยให้หายเอง`, href: '/admin-evcar/collections/promotions', items: expiringSoon.map((p) => p.title) })
  const promoNoImage = live.filter((p) => !p.image)
  if (promoNoImage.length) out.push({ level: 'amber', text: `${promoNoImage.length} โปรที่แสดงอยู่ยังไม่ได้ใส่รูป การ์ดจะเป็นตัวหนังสือล้วน`, href: '/admin-evcar/collections/promotions', items: promoNoImage.map((p) => p.title) })

  // ── บทความร่าง ──
  if (drafts.totalDocs) out.push({ level: 'amber', text: `บทความร่าง ${drafts.totalDocs} เรื่องรอตรวจและกดเผยแพร่`, href: '/admin-evcar/collections/news', items: drafts.docs.map((d) => String((d as { title?: string }).title || '')) })

  // ── รุ่นรถ ──
  const pub = models.docs.filter((m) => m.published)
  const noImage = pub.filter((m) => !m.heroImage)
  if (noImage.length) out.push({ level: 'red', text: `${noImage.length} รุ่นยังไม่มีรูปหลัก เว็บแสดงเงารถแทน`, href: '/admin-evcar/collections/car-models', items: noImage.map(name) })
  const hidden = models.docs.filter((m) => !m.published)
  if (hidden.length) out.push({ level: 'amber', text: `${hidden.length} รุ่นถูกซ่อนจากเว็บอยู่ (ไม่ได้ติ๊ก "แสดงบนเว็บ")`, href: '/admin-evcar/collections/car-models', items: hidden.map(name) })
  const variantNoNote = pub.flatMap((m) => (m.variants || []).filter((v) => !v.note).map((v) => `${m.name} ${v.name}`))
  if (variantNoNote.length) out.push({ level: 'amber', text: `รุ่นย่อย ${variantNoNote.length} รุ่นยังไม่มี "จุดเด่นสั้นๆ"`, href: '/admin-evcar/collections/car-models', items: variantNoNote })
  const colorNoImage = pub.flatMap((m) => (m.colors || []).filter((c) => !c.image).map((c) => `${m.name} ${c.name}`))
  if (colorNoImage.length) out.push({ level: 'amber', text: `สีรถ ${colorNoImage.length} สียังไม่มีรูป`, href: '/admin-evcar/collections/car-models', items: colorNoImage })
  const noSpecs = pub.filter((m) => !(m.specs || []).length)
  if (noSpecs.length) out.push({ level: 'amber', text: `${noSpecs.length} รุ่นยังไม่มีตารางสเปก`, href: '/admin-evcar/collections/car-models', items: noSpecs.map(name) })
  const stale = pub.filter((m) => m.updatedAt < staleIso)
  if (stale.length) out.push({ level: 'amber', text: `${stale.length} รุ่นไม่ได้แก้ข้อมูลเกิน ${STALE_DAYS} วัน ให้เช็คราคาและรุ่นย่อยกับเรเว่`, href: '/admin-evcar/prices', items: stale.map(name) })

  // ── คลังรูป ──
  const docs = media.docs as { filename?: string | null; alt?: string | null; width?: number | null }[]
  const small = docs.filter((d) => d.width && d.width < MIN_WIDTH)
  if (small.length) out.push({ level: 'amber', text: `รูป ${small.length} รูปกว้างไม่ถึง ${MIN_WIDTH} px อาจแตกบนจอคอม`, href: '/admin-evcar/collections/media', items: small.slice(0, 8).map((d) => `${d.filename} (${d.width} px)`), total: small.length })
  const noAlt = docs.filter((d) => !d.alt || d.alt.trim() === autoAlt(d.filename))
  if (noAlt.length) out.push({ level: 'amber', text: `รูป ${noAlt.length} รูปยังไม่ได้เขียนคำอธิบายรูปเอง (ระบบเติมจากชื่อไฟล์ให้) Google จะเข้าใจรูปน้อยลง`, href: '/admin-evcar/collections/media' })

  return out.sort((a, b) => (a.level === b.level ? 0 : a.level === 'red' ? -1 : 1))
}

// เก็บผลไว้ 60 วินาที เพราะเมนูซ้ายถูกโหลดทุกหน้าในหลังบ้าน ไม่อยากยิงฐานข้อมูลทุกครั้งที่กดเปลี่ยนหน้า
let memo: { at: number; count: number } | null = null
export async function getAdminAlertCount(payload: Payload): Promise<number> {
  if (memo && Date.now() - memo.at < 60_000) return memo.count
  try {
    const list = await getAdminAlerts(payload)
    memo = { at: Date.now(), count: list.length }
    return memo.count
  } catch {
    return memo?.count ?? 0
  }
}
