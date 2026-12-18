import { NextResponse } from 'next/server'
import { isBotSubmit } from '@/lib/antibot'
import { ALCOHOL, ALCOHOL_TYPES, BEER_AMOUNTS, LIQUOR_AMOUNTS, MIXERS, TRANSPORTS } from '@/lib/outing'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const hits = new Map<string, number[]>()
const WINDOW_MS = 10 * 60 * 1000
const MAX_PER_WINDOW = 30 // พนักงานหลายคนส่งจาก Wi-Fi สาขาเดียวกัน

function rateLimited(ip: string) {
  const now = Date.now()
  const list = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS)
  list.push(now)
  hits.set(ip, list)
  return list.length > MAX_PER_WINDOW
}

const str = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max)
const bad = (message: string) => NextResponse.json({ message }, { status: 400 })
const oneOf = (v: string, list: readonly string[]) => list.includes(v)
const pickList = (v: unknown, allowed: readonly string[]) => (Array.isArray(v) ? [...new Set(v.map((x) => String(x)).filter((x) => allowed.includes(x)))] : [])

/** แบบสำรวจเข้าร่วม Outing ปีใหม่ 2570 (/outing-2570 รอบ 1 และ /outing-2570/r2 รอบ 2) → public.outing_survey */
export async function POST(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || 'unknown'
  if (rateLimited(ip)) return NextResponse.json({ message: 'ส่งถี่เกินไป รบกวนรอสักครู่แล้วลองใหม่' }, { status: 429 })

  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return bad('ข้อมูลไม่ถูกต้อง')
  }
  if (isBotSubmit(body)) return NextResponse.json({ ok: true })

  const fullName = str(body.fullName, 120)
  const department = str(body.department, 80)
  const position = str(body.position, 80)
  const branch = str(body.branch, 80)
  if (fullName.length < 2) return bad('กรุณากรอกชื่อ-นามสกุล')
  if (!department) return bad('กรุณาเลือกแผนก')
  if (!position) return bad('กรุณากรอกตำแหน่ง')
  if (!branch) return bad('กรุณาเลือกสาขา')
  if (body.attend !== true && body.attend !== false) return bad('กรุณาเลือกว่าจะเข้าร่วมกิจกรรมหรือไม่')

  const round = body.round === 2 ? 2 : 1 // รอบ 2 = ลิงก์เก็บตก /outing-2570/r2
  let row: Record<string, unknown> = { full_name: fullName, department, position, branch, attend: body.attend, ip, round }
  if (body.attend === true) {
    const religion = str(body.religion, 60)
    const foodLimit = str(body.foodLimit, 500)
    const transport = str(body.transport, 30)
    const alcohol = str(body.alcohol, 20)
    const drinks = alcohol === 'ดื่ม'
    const types = drinks ? pickList(body.alcoholTypes, ALCOHOL_TYPES) : []
    const beerAmount = types.includes('เบียร์') ? str(body.beerAmount, 80) : ''
    const liquorAmount = types.includes('เหล้า') ? str(body.liquorAmount, 80) : ''
    const mixers = types.includes('เหล้า') ? pickList(body.mixers, MIXERS) : []
    if (!religion) return bad('กรุณาเลือกศาสนา')
    if (!foodLimit) return bad('กรุณาตอบเรื่องแพ้อาหารหรือข้อจำกัดด้านอาหาร (ไม่มีให้พิมพ์ว่า ไม่มี)')
    if (!oneOf(transport, TRANSPORTS)) return bad('กรุณาเลือกวิธีเดินทาง')
    if (!oneOf(alcohol, ALCOHOL)) return bad('กรุณาเลือกว่าดื่มเครื่องดื่มแอลกอฮอล์หรือไม่')
    if (drinks && !types.length) return bad('กรุณาเลือกประเภทของแอลกอฮอล์อย่างน้อย 1 อย่าง')
    if (types.includes('เบียร์') && !oneOf(beerAmount, BEER_AMOUNTS)) return bad('กรุณาเลือกปริมาณเบียร์ที่ทานได้')
    if (types.includes('เหล้า') && !oneOf(liquorAmount, LIQUOR_AMOUNTS)) return bad('กรุณาเลือกปริมาณเหล้าที่ทานได้')
    if (body.ackNoOutsider !== true) return bad('กรุณากดรับทราบเรื่องไม่นำบุคคลภายนอกร่วมกิจกรรม')
    if (body.ackCost !== true) return bad('กรุณากดรับทราบและยินยอมข้อตกลง')
    row = { ...row, religion, food_limit: foodLimit, transport, alcohol, alcohol_type: drinks ? types.join(', ') : null, alcohol_types: drinks ? types : null, beer_amount: beerAmount || null, liquor_amount: liquorAmount || null, mixers: mixers.length ? mixers : null, ack_no_outsider: true, ack_cost: true }
  } else {
    const reason = str(body.absentReason, 1000)
    if (body.ackAbsent !== true) return bad('กรุณากดรับทราบและยินยอมเงื่อนไขของบริษัท')
    if (!reason) return bad('กรุณาระบุเหตุผลที่ไม่สามารถร่วมกิจกรรมได้')
    row = { ...row, ack_absent: true, absent_reason: reason }
  }

  const url = process.env.CRM_SUPABASE_URL?.replace(/\/$/, '')
  const key = process.env.CRM_SUPABASE_SERVICE_KEY
  if (!url || !key) return NextResponse.json({ message: 'ระบบขัดข้องชั่วคราว' }, { status: 502 })
  const res = await fetch(`${url}/rest/v1/outing_survey`, {
    method: 'POST',
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify(row),
    cache: 'no-store',
  })
  if (!res.ok) return NextResponse.json({ message: 'ระบบขัดข้องชั่วคราว รบกวนลองใหม่' }, { status: 502 })
  return NextResponse.json({ ok: true })
}
