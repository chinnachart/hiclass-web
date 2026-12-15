import type { DefaultCellComponentProps } from 'payload'

/**
 * ช่องติ๊กในหน้ารายการ (แสดงบนเว็บ / โปรฯ เด่น) — เดิม Payload โชว์ true / false ดิบๆ
 * และค่าว่างโชว์ "general:null" (15 ธ.ค. 2026) จึงแปลงเป็นคำไทยที่ทีมอ่านเข้าใจทันที
 */
export function BoolCell({ cellData }: DefaultCellComponentProps) {
  const on = cellData === true
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '2px 10px',
        borderRadius: 999,
        fontSize: 13,
        background: on ? '#e8f5ec' : '#f1f1f1',
        color: on ? '#1d7a3e' : '#777',
      }}
    >
      {on ? 'ใช่' : 'ไม่'}
    </span>
  )
}
