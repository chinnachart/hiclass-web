import Link from 'next/link'
import Icon from '@/components/Icons'
import { baht } from '@/lib/format'
import { financeTable } from '@/lib/finance'
import type { CarModel, SiteSettings } from '@/lib/types'

/**
 * ตารางราคาเริ่มต้นทุกรุ่นแบบตัวหนังสือ ใช้ทั้งหน้า /promotion และหน้าโปรรายเดือน
 * ทำเป็นตัวหนังสือ (ไม่ใช่รูป) เพื่อให้ Google และ AI อย่าง ChatGPT อ่านราคาคู่กับโปรฯ ได้ในหน้าเดียว
 * ตัวเลขมาจากรุ่นรถในหลังบ้าน ชุดเดียวกับหน้า /price
 *
 * หมายเหตุ: ห้ามใส่ class "price-table" ที่ตัว table เพราะ CSS ซ่อน class นี้บนมือถือ
 */
export default function StartPriceTable({
  models,
  settings,
  title,
  validUntil,
  note,
}: {
  models: CarModel[]
  settings: SiteSettings
  title: string
  /** วันสิ้นสุดของโปรฯ ปัจจุบัน แบบข้อความ เช่น "13 ธันวาคม 2569" (ไม่ส่ง = ไม่แสดงวัน) */
  validUntil?: string
  /** ข้อความแทนวันสิ้นสุด เมื่อโปรฯ ไม่มีวันสิ้นสุด เช่น "ราคาต่อแคมเปญ Motor Expo" */
  note?: string
}) {
  const rows = models.filter((m) => m.priceFrom > 0)
  if (rows.length === 0) return null
  const ft = financeTable(settings)
  const cell = { padding: '10px 12px' } as const
  const num = { ...cell, textAlign: 'right', whiteSpace: 'nowrap' } as const

  return (
    <section className="section" style={{ paddingTop: 0 }}>
      <div className="sec-head">
        <div>
          <h2>{title}</h2>
          <p>ค่างวดโดยประมาณ ดาวน์ {ft.defaultDown}% ผ่อน {ft.defaultTerm} งวด — กดที่รุ่นเพื่อดูทุก trim ตารางผ่อน และนัดทดลองขับ</p>
        </div>
      </div>
      <div className="card" style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
          <thead>
            <tr>
              <th style={{ ...cell, textAlign: 'left' }}>รุ่น</th>
              <th style={num}>ราคาเริ่มต้น (บาท)</th>
              <th style={num}>ค่างวด/เดือน</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((m) => (
              <tr key={m.id} style={{ borderTop: '1px solid var(--line)' }}>
                <td style={{ ...cell, whiteSpace: 'nowrap' }}><Link href={`/car-model/${m.slug}`}><b>BYD {m.name}</b></Link></td>
                <td style={num}><b className="display">{baht(m.priceFrom)}</b></td>
                <td style={num}>{baht(ft.pay(m.priceFrom, ft.defaultDown, ft.defaultTerm).perMonth)}</td>
                <td style={num}><Link className="sec-link" href={`/car-model/${m.slug}#price`}>ตารางผ่อน <Icon name="chev" size={14} /></Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="small mute" style={{ marginTop: 10 }}>
        ราคาเริ่มต้นอัปเดตตามแคมเปญล่าสุด{validUntil ? ` ข้อเสนอปัจจุบันใช้ได้ถึงวันที่ ${validUntil}` : note ? ` ${note}` : ''} ยังไม่รวมค่าจดทะเบียนและประกันภัย เงื่อนไขเป็นไปตามที่บริษัทกำหนด
      </p>
    </section>
  )
}
