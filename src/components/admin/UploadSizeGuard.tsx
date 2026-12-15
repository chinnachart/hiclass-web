'use client'

import { useEffect, useState } from 'react'
import { toast } from '@payloadcms/ui'

/**
 * เตือนก่อนกดบันทึก ถ้ารูปใหญ่เกินที่เซิร์ฟเวอร์รับได้ (15 ธ.ค. 2026)
 * Vercel รับไฟล์ต่อครั้งได้ไม่เกิน 4.5 MB ถ้าเกิน หลังบ้านจะขึ้นแค่ "Something went wrong"
 * จึงดักตอนเลือกไฟล์หรือลากไฟล์มาวาง แล้วบอกเป็นภาษาไทยว่าต้องทำอะไร
 */
const LIMIT = 4 * 1024 * 1024

export function UploadSizeGuard() {
  const [big, setBig] = useState<{ name: string; mb: string } | null>(null)

  useEffect(() => {
    const check = (files: FileList | null | undefined) => {
      const f = files && files[0]
      if (!f) return
      if (f.size > LIMIT) {
        const info = { name: f.name, mb: (f.size / 1024 / 1024).toFixed(1) }
        setBig(info)
        toast.error(`ไฟล์ ${info.mb} MB ใหญ่เกิน 4 MB ระบบจะอัปไม่ผ่าน ให้ย่อรูปก่อน (ดูวิธีใต้ช่องคำอธิบายรูป)`)
      } else {
        setBig(null)
      }
    }
    const onChange = (e: Event) => {
      const t = e.target as HTMLInputElement | null
      if (t && t.type === 'file') check(t.files)
    }
    const onDrop = (e: DragEvent) => check(e.dataTransfer?.files)
    document.addEventListener('change', onChange, true)
    document.addEventListener('drop', onDrop, true)
    return () => {
      document.removeEventListener('change', onChange, true)
      document.removeEventListener('drop', onDrop, true)
    }
  }, [])

  if (!big) return null
  return (
    <div className="hc-upguard">
      <strong>ไฟล์ "{big.name}" ใหญ่ {big.mb} MB เกินที่ระบบรับได้ (4 MB) กดบันทึกจะไม่ผ่าน</strong>
      <br />
      วิธีย่อ เลือกทางใดทางหนึ่ง:
      <br />
      1. ให้ทีมกราฟิก Export ใหม่เป็น JPG คุณภาพ 80 ถึง 85% (ไม่ใช่ PNG) ขนาดกว้าง 1080 ถึง 1920 px
      <br />
      2. เปิดเว็บ squoosh.app ลากรูปเข้าไป เลือก MozJPEG หรือ WebP แล้วกดดาวน์โหลด
      <br />
      3. บน iPhone: ส่งรูปเข้า LINE แชทตัวเอง แล้วบันทึกกลับ LINE จะย่อให้ (ตัวหนังสือเล็กอาจเบลอเล็กน้อย)
      <br />
      ระบบจะแปลงเป็น WebP และย่ออีก 3 ขนาดให้เองหลังอัปเสร็จ
    </div>
  )
}
