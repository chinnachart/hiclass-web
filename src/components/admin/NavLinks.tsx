import Link from 'next/link'
import type { Payload } from 'payload'
import { AdminIcon as Ic } from './AdminIcons'
import { getAdminAlertCount } from '../../lib/adminAlerts'

/** ทางลัดในเมนูซ้ายของหลังบ้าน | ตัวเลขแดงข้าง "หน้าแรก" = จำนวนเรื่องที่ต้องอัปเดต */
export async function AfterNavLinks({ payload }: { payload?: Payload }) {
  // ลิงก์แบบสัมพัทธ์: เปิดเว็บ "โดเมนเดียวกับที่กำลังใช้อยู่"
  // อยู่บน hiclass-web.vercel.app ก็เปิด vercel.app / ย้ายไป hiclassevcar.com ก็เปิดโดเมนจริงเอง
  const siteUrl = '/'
  const alertCount = payload ? await getAdminAlertCount(payload) : 0
  return (
    <div className="hc-navx">
      <div className="hc-navx__label">ทางลัด</div>
      <Link href="/admin-evcar" className="hc-navx__link">
        <Ic name="bell" size={16} /> ต้องอัปเดต
        {alertCount > 0 ? <span className="hc-navx__badge">{alertCount}</span> : null}
      </Link>
      <Link href="/admin-evcar/prices" className="hc-navx__link"><Ic name="car" size={16} /> แก้ราคาทุกรุ่น</Link>
      <Link href="/admin-evcar/collections/promotions/create" className="hc-navx__link"><Ic name="tag" size={16} /> เพิ่มโปรโมชั่น</Link>
      <Link href="/admin-evcar/collections/media/create" className="hc-navx__link"><Ic name="image" size={16} /> อัปโหลดรูป</Link>
      <Link href="/admin-evcar/wp-import" className="hc-navx__link"><Ic name="arrow" size={16} /> ย้ายรูปจากเว็บเก่า</Link>
      <a href={siteUrl} target="_blank" rel="noopener noreferrer" className="hc-navx__link"><Ic name="eye" size={16} /> เปิดดูเว็บจริง</a>
    </div>
  )
}
