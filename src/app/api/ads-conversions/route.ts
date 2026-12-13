import { exportConversionsCsv } from '@/lib/adsExport'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/** CSV รวม 3 conversion จาก CNC (ไว้ตรวจภาพรวม) | ลิงก์แยกต่อ conversion อยู่ที่ /api/ads-cnc-*.csv */
export async function GET(req: Request) {
  return exportConversionsCsv(req)
}
