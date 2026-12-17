/** เมนูหลัก — ชื่อและลำดับเหมือนเว็บปัจจุบันทุกประการ */
export const NAV = [
  { href: '/', label: 'Home' },
  { href: '/promotion', label: 'Promotion' },
  { href: '/car-model', label: 'Car Model', drop: 'models' },
  { href: '/price', label: 'ราคา/ผ่อน' },
  { href: '/service', label: 'Service' },
  { href: '/rental', label: 'บริการรถให้เช่า' },
  { href: '/branches', label: 'สาขาของเรา', drop: 'branches' },
  { href: '/contact', label: 'ติดต่อเรา' },
  { href: '/news', label: 'ข่าวสารและกิจกรรม' },
  // เมนูมือถือเท่านั้น (แถบบนจอคอมเต็มแล้ว จอคอมมีลิงก์ที่ footer)
  // ใช้คำ "ต่อประกันรถ" แทนชื่อโครงการ ให้ลูกค้าเห็นชัดและเป็นข้อความลิงก์ตรงคำค้น (17 ธ.ค. 2026)
  { href: '/ev-care', label: 'ต่อประกันรถ', mobileOnly: true },
  { href: '/careers', label: 'ร่วมงานกับเรา', mobileOnly: true },
] as const
