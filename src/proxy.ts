import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// 17 ธ.ค. 2026: ปลั๊กอินรหัส 6 หลัก (payload-totp) ต้องรู้ว่าตอนนี้อยู่หน้าไหนของหลังบ้าน
// ไม่งั้นจะเด้งวนไม่จบ จึงส่ง path ไปใน header x-pathname | ทำเฉพาะหลังบ้าน หน้าเว็บลูกค้าไม่ผ่านไฟล์นี้
export function proxy(request: NextRequest) {
  const headers = new Headers(request.headers)
  headers.set('x-pathname', request.nextUrl.pathname)
  return NextResponse.next({ request: { headers } })
}

export const config = {
  matcher: ['/admin-evcar', '/admin-evcar/:path*'],
}
