import type { CollectionConfig } from 'payload'

export const Users: CollectionConfig = {
  slug: 'users',
  // 17 ธ.ค. 2026: ใส่รหัสผ่านผิด 5 ครั้ง ล็อกบัญชี 15 นาที
  auth: { maxLoginAttempts: 5, lockTime: 15 * 60 * 1000 },
  labels: { singular: 'ผู้ใช้งาน', plural: 'ผู้ใช้งาน' },
  admin: { useAsTitle: 'email', group: 'ตั้งค่าระบบ' },
  fields: [
    {
      name: 'fullName',
      type: 'text',
      label: 'ชื่อ-นามสกุล',
    },
    {
      name: 'role',
      type: 'select',
      label: 'สิทธิ์การใช้งาน',
      defaultValue: 'editor',
      required: true,
      options: [
        { label: 'ผู้ดูแลระบบ (แก้ได้ทุกอย่าง)', value: 'admin' },
        { label: 'ทีมการตลาด (แก้เนื้อหาได้)', value: 'editor' },
      ],
      admin: { description: 'ทีมการตลาดเลือก "ทีมการตลาด" พอครับ' },
    },
  ],
}
