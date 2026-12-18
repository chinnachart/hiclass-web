import type { Metadata } from 'next'
import Icon from '@/components/Icons'
import OutingForm from '@/components/OutingForm'
import { OUTING } from '@/lib/outing'

// ลิงก์ลงทะเบียนรอบ 2 (เก็บตกคนที่ยังไม่ได้ตอบรอบแรก) — คำถามเหมือนรอบ 1 แต่คำตอบลง round = 2 ดูผลแยกด้วยคีย์รอบ 2
// ลิงก์ภายในสำหรับพนักงาน ไม่อยู่ในเมนู/sitemap และไม่ให้ Google เก็บ
export const metadata: Metadata = {
  title: 'แบบสำรวจ Outing ปีใหม่ 2570 รอบ 2 สำหรับพนักงาน Hi-Class',
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
}

export const dynamic = 'force-dynamic'

export default function OutingRound2Page() {
  return (
    <>
      <section className="page-head">
        <div className="container">
          <p className="kicker"><Icon name="calendar" size={14} />สำหรับพนักงาน Hi-Class | ลงทะเบียนรอบ 2</p>
          <h1>{OUTING.title}</h1>
          <p className="lead">{OUTING.place} {OUTING.when}</p>
          <p className="mute" style={{ marginTop: 6 }}>{OUTING.holiday} | {OUTING.note}</p>
          <p style={{ marginTop: 10, fontWeight: 600 }}>รอบนี้สำหรับคนที่ยังไม่ได้ตอบแบบสำรวจรอบแรก ถ้าตอบไปแล้วไม่ต้องตอบซ้ำ</p>
        </div>
      </section>
      <main className="container">
        <section className="section" style={{ paddingTop: 20, maxWidth: 720, margin: '0 auto' }}>
          <div className="card" style={{ padding: 20 }}>
            <OutingForm round={2} />
          </div>
        </section>
      </main>
    </>
  )
}
