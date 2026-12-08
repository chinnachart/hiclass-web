// ขอบเขต "วันนี้" ตามเวลาไทย (UTC+7) สำหรับกรองโปรตามวันเริ่ม/วันสิ้นสุด
// ช่องวันที่ในหลังบ้าน (Payload date แบบเลือกวัน) เก็บเป็นเที่ยงวัน UTC = 19:00 น. เวลาไทยของวันนั้น
// ถ้าเทียบกับเวลาปัจจุบันตรงๆ โปรจะขึ้นตอน 19:00 น. ของวันเริ่ม และหายตอน 19:00 น. ของวันสิ้นสุด
// จึงเทียบกับ "ทั้งวัน" ของวันนี้แทน: เริ่มแสดง 00:00 น. ของวันเริ่ม และแสดงถึง 23:59 น. ของวันสิ้นสุด
const BKK_OFFSET_MS = 7 * 3600 * 1000

export function bkkTodayBounds(now: Date = new Date()) {
  const bkk = new Date(now.getTime() + BKK_OFFSET_MS)
  const startUtc = Date.UTC(bkk.getUTCFullYear(), bkk.getUTCMonth(), bkk.getUTCDate()) - BKK_OFFSET_MS
  return {
    dayStartIso: new Date(startUtc).toISOString(), // 00:00:00 น. เวลาไทย
    dayEndIso: new Date(startUtc + 86400000 - 1).toISOString(), // 23:59:59.999 น. เวลาไทย
  }
}

// โปรที่ควรแสดงวันนี้ (เวลาไทย) | ใช้ทั้งหน้าเว็บและแดชบอร์ดหลังบ้าน
export function isPromoLiveToday(p: { startDate?: string | null; endDate?: string | null }, now: Date = new Date()) {
  const { dayStartIso, dayEndIso } = bkkTodayBounds(now)
  return (!p.startDate || p.startDate <= dayEndIso) && (!p.endDate || p.endDate >= dayStartIso)
}
