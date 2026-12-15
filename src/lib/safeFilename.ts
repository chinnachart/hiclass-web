/**
 * ชื่อไฟล์ที่ Supabase Storage รับได้ (15 ธ.ค. 2026)
 * Storage ตอบ "InvalidKey" ถ้าชื่อไฟล์มีภาษาไทยหรืออักษรพิเศษ หลังบ้านจึงขึ้นแค่ "Something went wrong"
 * เก็บไว้แค่ a-z 0-9 จุด ขีด และขีดล่าง ส่วนที่เหลือตัดทิ้ง ถ้าเหลือว่างจะตั้งชื่อเป็น image-<เวลา>
 */
export function safeFilename(name: string, now: number = Date.now()): string {
  const dot = name.lastIndexOf('.')
  const ext = dot > 0 ? name.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, '') : ''
  const base = (dot > 0 ? name.slice(0, dot) : name)
    .normalize('NFKD')
    .replace(/[^A-Za-z0-9._-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^[-.]+|[-.]+$/g, '')
    .slice(0, 80)
  const safeBase = base || `image-${now}`
  return ext ? `${safeBase}.${ext}` : safeBase
}
