'use client'

import { useEffect, useState } from 'react'
import type { Branch } from './types'

/** สาขาที่ไม่สุ่มเป็นค่าเริ่มต้น (ยังเลือกเองได้) — เหม่งจ๋ายยังไม่มีทีมขายประจำ */
const SKIP_RANDOM = ['เหม่งจ๋าย']
const STORE_KEY = 'hc_default_branch'

/**
 * ค่าเริ่มต้นสาขาในฟอร์มลีด (ทดลองขับ / ลงทะเบียน)
 * ลิงก์ระบุสาขา (?branch=) ชนะเสมอ ถ้าไม่มี สุ่มเท่าๆ กันใน 5 สาขาหลัก ลีดที่ลูกค้าไม่เปลี่ยนสาขาจะได้ไม่กองที่สาขาแรกของรายการ
 * สุ่มฝั่ง client หลัง mount (หน้าเว็บถูกแคชฝั่ง server) และจำไว้ตลอด session ให้ทุกหน้าตรงกัน
 */
export function useDefaultBranch(branches: Branch[], defaultBranch?: string) {
  const fixed = defaultBranch && branches.some((b) => b.name === defaultBranch) ? defaultBranch : ''
  const [branch, setBranch] = useState(fixed || branches[0]?.name || '')

  useEffect(() => {
    if (fixed) return
    const pool = branches.filter((b) => !SKIP_RANDOM.includes(b.name.replace(/\s+/g, '')))
    if (!pool.length) return
    let pick = ''
    try {
      const saved = sessionStorage.getItem(STORE_KEY) || ''
      if (pool.some((b) => b.name === saved)) pick = saved
    } catch {}
    if (!pick) {
      pick = pool[Math.floor(Math.random() * pool.length)].name
      try {
        sessionStorage.setItem(STORE_KEY, pick)
      } catch {}
    }
    setBranch(pick)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fixed])

  return [branch, setBranch] as const
}
