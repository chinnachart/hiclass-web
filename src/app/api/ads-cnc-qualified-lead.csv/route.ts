import { exportConversionsCsv } from '@/lib/adsExport'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/** CSV เฉพาะ conversion เดียว สำหรับการเชื่อมต่อ 1 ชุดใน Google Ads Data Manager */
export async function GET(req: Request) {
  return exportConversionsCsv(req, 'qualified')
}
