import { getSiteData } from '@/lib/data'
import { buildLlmsTxt } from '@/lib/llms'

// สารบัญเว็บสำหรับ AI (ChatGPT ฯลฯ) — สร้างสดจากข้อมูลหลังบ้าน (แคช 5 นาทีเหมือนหน้าเว็บ)
export const dynamic = 'force-dynamic'

const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'https://hiclassevcar.com'

export async function GET() {
  const { models, branches, promotions } = await getSiteData()
  const body = buildLlmsTxt({ site: SITE, models, branches, promotions })
  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=300',
    },
  })
}
