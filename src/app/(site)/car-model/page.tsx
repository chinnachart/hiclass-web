import type { Metadata } from 'next'
import ModelGrid from '@/components/ModelGrid'
import { allPrices } from '@/lib/localbiz'
import Jsonld, { dealerLd } from '@/components/Jsonld'
import { getSiteData } from '@/lib/data'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'BYD ทุกรุ่น 2026 ราคา ตารางผ่อน สเปค | Atto 1 Atto 2 Atto 3 Dolphin Seal Sealion M6',
  description: 'รวมราคา BYD ทุกรุ่นล่าสุด ทั้ง EV และไฮบริด DM-i พร้อมค่างวดเริ่มต้น ระยะทางต่อการชาร์จ สีที่มี และสเปคเต็ม เทียบรุ่นได้ในหน้าเดียว นัดทดลองขับฟรีที่ Hi-Class 6 สาขาทั่วกรุงเทพฯ',
  alternates: { canonical: '/car-model' },
}

export default async function CarModelIndex() {
  const { models, branches } = await getSiteData()
  return (
    <>
      <Jsonld data={dealerLd(branches, allPrices(models))} />
      <section className="page-head">
        <div className="container">
          <p className="kicker">Car Model</p>
          <h1>รถยนต์ไฟฟ้า BYD ทุกรุ่น</h1>
          <p className="lead">เลือกดูตามประเภทตัวถัง กดเข้าไปดูสเปกเต็มและค่างวดของแต่ละรุ่น นัดทดลองขับฟรีได้ทุกรุ่น</p>
        </div>
      </section>
      <main className="container">
        <section className="section" style={{ paddingTop: 20 }}>
          <ModelGrid models={models} wide />
        </section>
      </main>
    </>
  )
}
