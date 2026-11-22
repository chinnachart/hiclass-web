import Image from 'next/image'
import type { AwardPhoto } from '@/lib/awards'

/** ตารางรูปรางวัล 4:3 — มือถือ 2 คอลัมน์ จอใหญ่ตามจำนวนรูป (ใช้ในหน้า /awards และ /service) */
export default function AwardPhotoGrid({ photos, cols = 2 }: { photos: readonly AwardPhoto[]; cols?: 2 | 3 | 4 }) {
  return (
    <div className={`aw-photos aw-photos-${cols}`}>
      {photos.map((p) => (
        <figure key={p.src} className="card aw-photo">
          <div className="aw-photo-img">
            <Image src={p.src} alt={p.alt} fill sizes="(max-width: 700px) 50vw, 380px" style={{ objectFit: 'cover' }} />
          </div>
          <figcaption>{p.caption}</figcaption>
        </figure>
      ))}
    </div>
  )
}
