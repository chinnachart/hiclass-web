import { fetchOutingRows, outingCsv, outingKeyRound } from '@/lib/outingData'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/** CSV คำตอบแบบสำรวจ Outing 2570 (เฉพาะรอบของคีย์นั้น) | ?dl=1 = ดาวน์โหลดเป็นไฟล์ (มี BOM ให้ Excel อ่านภาษาไทยได้) | คีย์ผิด = 404 */
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams
  const round = outingKeyRound(sp.get('key') || '')
  if (!round) return new Response('not found', { status: 404 })
  const all = await fetchOutingRows()
  if (!all) return new Response('unavailable', { status: 502 })
  const rows = all.filter((r) => (r.round || 1) === round)
  const dl = sp.get('dl') === '1'
  const date = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Bangkok' })
  return new Response((dl ? '﻿' : '') + outingCsv(rows), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow',
      ...(dl ? { 'Content-Disposition': `attachment; filename="outing-2570${round === 2 ? '-round2' : ''}-${date}.csv"` } : {}),
    },
  })
}
