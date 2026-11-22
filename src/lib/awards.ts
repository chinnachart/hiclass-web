/**
 * รางวัลของ Hi-Class Group — ข้อมูลคงที่ (v1)
 * อัปเดตปีละครั้งหลังงาน Dealer Award — แก้ไฟล์นี้ไฟล์เดียว หน้า /awards, หน้าแรก, JSON-LD เปลี่ยนตาม
 * แหล่งข้อมูล: Hi-Class Group Company Profile 2026
 */

export type AwardLevel = 'national' | 'apac'

export type Award = {
  year: number
  /** ชื่อรางวัลตามใบประกาศ (อังกฤษ) — ใช้ใน JSON-LD */
  title: string
  /** คำอธิบายภาษาไทย 1 ประโยค */
  th: string
  /** เวทีที่มอบ */
  event: string
  level: AwardLevel
  /** จำนวนรางวัล (ถ้าได้หลายใบในหัวข้อเดียว) */
  count?: number
}

export const AWARDS: Award[] = [
  {
    year: 2025,
    title: 'BYD KUNLUN Award',
    th: 'รางวัลสูงสุดของ BYD Dealer of the Year ด้านผลงานการขาย',
    event: 'BYD Dealer of the Year Award 2025',
    level: 'national',
  },
  {
    year: 2025,
    title: 'BYD HUASHAN Award',
    th: 'รางวัลผลงานการขายยอดเยี่ยมระดับประเทศ',
    event: 'BYD Dealer of the Year Award 2025',
    level: 'national',
  },
  {
    year: 2025,
    title: 'BYD NPS Award — After-Sales Service Quality',
    th: 'คุณภาพบริการหลังการขาย วัดจากความพึงพอใจของลูกค้าจริง',
    event: 'BYD Dealer of the Year Award 2025',
    level: 'national',
  },
  {
    year: 2025,
    title: 'BYD Thailand Tech Star & Skill Contest Award',
    th: 'ทีมช่างเทคนิคคว้า 6 รางวัลจากการแข่งขันทักษะช่างระดับประเทศ',
    event: 'BYD Thailand Tech Star & Skill Contest 2025',
    level: 'national',
    count: 6,
  },
  {
    year: 2024,
    title: 'Best Sales Growth Award',
    th: 'ยอดขายเติบโตสูงสุดในกลุ่มดีลเลอร์ BYD เอเชียแปซิฟิก',
    event: 'BYD Asia Pacific Dealer Conference 2025',
    level: 'apac',
  },
  {
    year: 2024,
    title: 'Excellent Channel Development Award',
    th: 'การพัฒนาเครือข่ายโชว์รูมและช่องทางขายยอดเยี่ยม',
    event: 'BYD Asia Pacific Dealer Conference 2025',
    level: 'apac',
  },
  {
    year: 2024,
    title: 'Outstanding After-Sales Service Award',
    th: 'บริการหลังการขายโดดเด่นระดับเอเชียแปซิฟิก',
    event: 'BYD Asia Pacific Dealer Conference 2025',
    level: 'apac',
  },
  {
    year: 2024,
    title: 'BYD Thailand Tech Star & Skill Contest Award',
    th: 'ทีมช่างเทคนิคคว้า 6 รางวัลจากการแข่งขันทักษะช่างระดับประเทศ',
    event: 'BYD Thailand Tech Star & Skill Contest 2024',
    level: 'national',
    count: 6,
  },
  {
    year: 2023,
    title: 'BYD Asia Pacific Outstanding Renovation Award',
    th: 'โชว์รูมสาขากาญจนาภิเษก ได้รับเลือกเป็นโชว์รูมปรับปรุงยอดเยี่ยมระดับเอเชียแปซิฟิก',
    event: 'BYD Award Ceremony 2024',
    level: 'apac',
  },
]

export const LEVEL_LABEL: Record<AwardLevel, string> = {
  national: 'ระดับประเทศ',
  apac: 'ระดับเอเชียแปซิฟิก',
}

/** ตัวเลขที่ใช้ทั้งหน้าแรกและหน้า /awards */
export const AWARD_STATS = {
  /** ปีล่าสุดที่ได้ Dealer of the Year */
  dealerOfYear: 2025,
  nationalAwardsLatest: 3,
  techAwardsTotal: 12,
  deliveredUnits: 10000,
  /** ข้อความกำกับที่มาของตัวเลข — แสดงคู่กับคำเคลม "อันดับ 1" เสมอ */
  asOf: 'ข้อมูล Hi-Class Group รวมทุกสาขา ณ กันยายน 2569',
}

/** ชื่อรางวัลสำหรับ schema.org `award` */
export const AWARD_NAMES = AWARDS.map((a) => `${a.title} ${a.year}${a.count ? ` (${a.count} awards)` : ''}`)

export const AWARD_YEARS = [...new Set(AWARDS.map((a) => a.year))].sort((a, b) => b - a)

/**
 * รูปจากงาน BYD Skill Contest 2026 (22 พ.ย. 2569 เจ้าของส่งรูปมา) — ใช้ทั้งหน้า /awards และ /service
 * ไฟล์อยู่ใน public/awards/ ครอป 4:3 ย่อแล้ว ลบ EXIF แล้ว
 * ข้อความอ้างเฉพาะสิ่งที่เห็นในรูป: โล่ The Winner | Tech Star 2 โล่ และเหรียญรางวัล 5 เหรียญ
 */
export type AwardPhoto = { src: string; alt: string; caption: string }
export const SKILL_2026 = {
  title: 'BYD Skill Contest 2026',
  lead: 'ทีมศูนย์บริการ Hi-Class รับโล่ The Winner สาขา Tech Star 2 โล่ และเหรียญรางวัล 5 เหรียญ จากเวทีแข่งขันทักษะของ BYD ประจำปี 2026',
  team: { src: '/awards/skill-2026-team.webp', alt: 'ทีมศูนย์บริการ BYD Hi-Class ถือโล่และสวมเหรียญรางวัลในงาน BYD Skill Contest 2026', caption: 'ทีม Hi-Class ในงาน BYD Skill Contest 2026' },
  trophies: { src: '/awards/skill-2026-trophies.webp', alt: 'โล่รางวัล The Winner สาขา Tech Star จากงาน BYD Skill Contest 2026 จำนวน 2 โล่', caption: 'โล่ The Winner | Tech Star' },
  medals: { src: '/awards/skill-2026-medals.webp', alt: 'เหรียญรางวัล BYD Skill Contest 2026 จำนวน 5 เหรียญ', caption: 'เหรียญรางวัล 5 เหรียญ' },
  trophies2: { src: '/awards/skill-2026-trophies-2.webp', alt: 'โล่และเหรียญรางวัล BYD Skill Contest 2026 ของทีม Hi-Class วางบนโต๊ะในงาน', caption: 'โล่และเหรียญรางวัลของทีม' },
} as const
