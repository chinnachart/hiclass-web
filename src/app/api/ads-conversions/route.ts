import { crmEnv, rest } from '@/lib/crm'
import { authorized, buildConversions, toCsv, CLICK_WINDOW_DAYS, type BookingRow, type LeadRow } from '@/lib/adsConversions'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * CSV สำหรับ Google Ads scheduled upload (offline click conversions จาก CNC)
 * ป้องกันด้วยรหัส ADS_EXPORT_KEY (ตั้งใน env ของ Vercel เท่านั้น)
 * ส่งรหัสได้ 2 แบบ: Basic auth (ชื่อผู้ใช้อะไรก็ได้ รหัส = ADS_EXPORT_KEY) หรือ ?key=
 */
export async function GET(req: Request) {
  const secret = process.env.ADS_EXPORT_KEY || ''
  if (secret.length < 16) return new Response('not configured', { status: 503 })
  if (!authorized(req, secret)) {
    return new Response('unauthorized', { status: 401, headers: { 'WWW-Authenticate': 'Basic realm="ads-conversions"' } })
  }
  const env = crmEnv()
  if (!env) return new Response('crm not configured', { status: 503 })

  const since = new Date(Date.now() - CLICK_WINDOW_DAYS * 86_400_000).toISOString()
  const q =
    'crm_leads?select=id,created_at,notes,booking,booking_date,follow_up_count,td_approved,lead_lost,match_booking_no' +
    `&is_legacy=eq.false&notes=like.*gclid:*&created_at=gte.${encodeURIComponent(since)}&order=created_at.asc&limit=5000`
  const r = await rest(env, q, { method: 'GET' })
  if (!r.ok) {
    console.error('[ads-conversions] crm_leads', r.status, (await r.text().catch(() => '')).slice(0, 300))
    return new Response('upstream error', { status: 502 })
  }
  const leads = (await r.json()) as LeadRow[]

  const nos = [...new Set(leads.map((l) => l.match_booking_no).filter((x): x is string => !!x && /^[\w-]+$/.test(x)))]
  let bookings: BookingRow[] = []
  if (nos.length) {
    const b = await rest(env, `match_bookings?select=booking_no,delivery_date,withdrawn&booking_no=in.(${nos.join(',')})&limit=5000`, { method: 'GET' })
    if (!b.ok) {
      console.error('[ads-conversions] match_bookings', b.status, (await b.text().catch(() => '')).slice(0, 300))
      return new Response('upstream error', { status: 502 })
    }
    bookings = (await b.json()) as BookingRow[]
  }

  return new Response(toCsv(buildConversions(leads, bookings)), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex',
    },
  })
}
