/**
 * ส่งผลลัพธ์จริงจาก CNC กลับเข้า Google Ads (offline click conversion import)
 *
 * Google Ads ดึงไฟล์ CSV จาก /api/ads-conversions ตามรอบที่ตั้งไว้ (scheduled upload)
 * - เอาเฉพาะลีดที่มี gclid ใน notes (เว็บต่อท้ายไว้ตอนลูกค้าส่งฟอร์ม) และคลิกไม่เกิน 90 วัน
 * - ไม่มีข้อมูลส่วนตัวของลูกค้า (ชื่อ เบอร์) ในไฟล์ มีแค่ gclid ชื่อ conversion และเวลา
 * - เวลา conversion ต้องคงที่ทุกรอบ ไม่งั้น Google นับซ้ำ (Google กันซ้ำด้วย gclid + ชื่อ + เวลา)
 */
import { timingSafeEqual } from 'node:crypto'

export const CONVERSION_NAMES = {
  qualified: 'CNC Qualified Lead',
  booking: 'CNC Booking',
  delivery: 'CNC Delivery',
} as const

export const CLICK_WINDOW_DAYS = 90

export type LeadRow = {
  id: number
  created_at: string
  notes: string | null
  booking: boolean | null
  booking_date: string | null
  follow_up_count: number | null
  td_approved: boolean | null
  lead_lost: boolean | null
  match_booking_no: string | null
}

export type BookingRow = { booking_no: string; delivery_date: string | null; withdrawn: string | null }

export type ConversionRow = { gclid: string; name: string; time: Date }

export function gclidOf(notes: string | null | undefined): string | null {
  const m = /gclid:([A-Za-z0-9_-]{10,})/.exec(notes || '')
  return m ? m[1] : null
}

/** วันที่ (YYYY-MM-DD ตามเวลาไทย) → เที่ยงวันเวลาไทย แต่ไม่ก่อนเวลาที่ลีดเข้า + 1 นาที (Google ไม่รับเวลาก่อนคลิก) */
function dayNoon(day: string, notBefore: Date): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null
  const t = new Date(`${day}T12:00:00+07:00`)
  if (Number.isNaN(t.getTime())) return null
  const min = new Date(notBefore.getTime() + 60_000)
  return t < min ? min : t
}

export function buildConversions(leads: LeadRow[], bookings: BookingRow[], now = new Date()): ConversionRow[] {
  const byNo = new Map(bookings.map((b) => [b.booking_no, b]))
  const since = now.getTime() - CLICK_WINDOW_DAYS * 86_400_000
  const out: ConversionRow[] = []
  const seen = new Set<string>()
  const add = (gclid: string, name: string, time: Date | null) => {
    if (!time || time.getTime() > now.getTime()) return
    const k = `${gclid}|${name}`
    if (seen.has(k)) return // ลูกค้าคนเดียวส่งฟอร์มซ้ำ ใช้ gclid เดิม → นับครั้งเดียว
    seen.add(k)
    out.push({ gclid, name, time })
  }
  // เรียงตามเวลาลีดเข้า ให้ลีดแรกของ gclid เดียวกันเป็นตัวที่ถูกนับเสมอ (เวลาคงที่ทุกรอบ)
  const sorted = [...leads].sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id - b.id)
  for (const l of sorted) {
    const gclid = gclidOf(l.notes)
    const created = new Date(l.created_at)
    if (!gclid || Number.isNaN(created.getTime()) || created.getTime() < since) continue

    const b = l.match_booking_no ? byNo.get(l.match_booking_no) : undefined
    const withdrawn = !!b?.withdrawn
    const booked = !!l.booking && !!l.booking_date && !withdrawn
    const qualified = !l.lead_lost && ((l.follow_up_count || 0) > 0 || !!l.td_approved || booked)

    if (qualified || booked) add(gclid, CONVERSION_NAMES.qualified, new Date(created.getTime() + 60_000))
    if (booked) add(gclid, CONVERSION_NAMES.booking, dayNoon(l.booking_date!, created))
    if (b && !withdrawn && b.delivery_date) add(gclid, CONVERSION_NAMES.delivery, dayNoon(b.delivery_date, created))
  }
  return out
}

/**
 * เวลาไทยพร้อม timezone ในตัว: yyyy-MM-dd HH:mm:ss+07:00 (รูปแบบที่ Google Ads รับ)
 * ไม่ใช้บรรทัด Parameters:TimeZone แล้ว เพราะ Data Manager อ่านบรรทัดแรกเป็นหัวคอลัมน์
 */
export function bkk(t: Date): string {
  const s = new Date(t.getTime() + 7 * 3_600_000).toISOString()
  return `${s.slice(0, 10)} ${s.slice(11, 19)}+07:00`
}

export function toCsv(rows: ConversionRow[]): string {
  const lines = ['Google Click ID,Conversion Name,Conversion Time']
  for (const r of rows) lines.push(`${r.gclid},${r.name},${bkk(r.time)}`)
  return lines.join('\n') + '\n'
}

/** รหัสผ่าน ADS_EXPORT_KEY ผ่าน Basic auth (ชื่อผู้ใช้อะไรก็ได้) หรือ ?key= */
function same(a: string, b: string) {
  const x = Buffer.from(a)
  const y = Buffer.from(b)
  return x.length === y.length && timingSafeEqual(x, y)
}

export function authorized(req: Request, secret: string): boolean {
  const key = new URL(req.url).searchParams.get('key')
  if (key && same(key, secret)) return true
  const h = req.headers.get('authorization') || ''
  if (!h.toLowerCase().startsWith('basic ')) return false
  const dec = Buffer.from(h.slice(6).trim(), 'base64').toString('utf8')
  const i = dec.indexOf(':')
  return i >= 0 && same(dec.slice(i + 1), secret)
}

