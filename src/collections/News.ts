import type { CollectionConfig } from 'payload'
import { revalidateSite, revalidateAndPing } from '../lib/revalidate'
import { IMG } from '../lib/imageSpecs'

export const News: CollectionConfig = {
  slug: 'news',
  labels: { singular: 'ข่าว/กิจกรรม', plural: 'ข่าวสารและกิจกรรม' },
  admin: {
    group: 'เนื้อหาเว็บ',
    useAsTitle: 'title',
    defaultColumns: ['title', 'category', 'publishedAt', '_status'],
    // 17 ธ.ค. 2026: ปุ่ม Preview ในหน้าแก้ข่าว เปิดหน้าข่าวแบบร่างให้ทีมตรวจคำก่อนกดเผยแพร่ (เห็นเฉพาะคนที่ล็อกอินหลังบ้าน)
    preview: (doc) => (doc?.slug ? `/news/${doc.slug}?preview=1` : null),
  },
  // คนทั่วไปอ่านผ่าน API ได้เฉพาะข่าวที่เผยแพร่แล้ว ข่าวร่างเห็นเฉพาะคนที่ล็อกอินหลังบ้าน (เดิม /api/news เปิดข่าวร่างให้ทุกคนเห็น)
  access: { read: ({ req }) => (req.user ? true : { _status: { equals: 'published' } }) },
  hooks: {
    afterChange: [revalidateAndPing((d) => ['/news', `/news/${d.slug}`])],
    afterDelete: [revalidateSite],
  },
  versions: { drafts: true },
  defaultSort: '-publishedAt',
  fields: [
    { name: 'title', type: 'text', required: true, label: 'หัวข้อ' },
    {
      type: 'row',
      fields: [
        {
          name: 'slug',
          type: 'text',
          required: true,
          unique: true,
          label: 'ชื่อใน URL',
          admin: { width: '50%', description: 'ตัวพิมพ์เล็กและขีดกลาง เช่น byd-big-motor-sale-2026' },
        },
        {
          name: 'category',
          type: 'select',
          label: 'หมวด',
          defaultValue: 'news',
          admin: { width: '50%' },
          options: [
            { label: 'ข่าวสาร', value: 'news' },
            { label: 'กิจกรรม', value: 'event' },
            { label: 'ความรู้', value: 'guide' },
            { label: 'บริการ', value: 'service' },
          ],
        },
      ],
    },
    {
      name: 'publishedAt',
      type: 'date',
      required: true,
      label: 'วันที่เผยแพร่',
      defaultValue: () => new Date().toISOString(),
    },
    {
      name: 'promoEndsAt',
      type: 'date',
      label: 'โปรสิ้นสุดวันที่ (เฉพาะข่าวโปรโมชั่น/ดีลที่มีวันหมด)',
      admin: {
        description:
          'หลังวันนี้ หน้าจะขึ้นป้าย "โปรนี้สิ้นสุดแล้ว" ชี้ไปหน้าโปรเดือนนี้ และถอดออกจาก Google (noindex) อัตโนมัติ — เนื้อหายังเปิดอ่านได้ ลิงก์ที่แชร์ไว้ไม่เสีย | ข่าว/ความรู้ทั่วไปเว้นว่าง',
        date: { pickerAppearance: 'dayOnly', displayFormat: 'd MMM yyyy' },
      },
    },
    { name: 'excerpt', type: 'textarea', required: true, label: 'สรุปสั้น', admin: { description: 'ข้อความที่ขึ้นบนการ์ดและใน Google' } },
    { name: 'coverImage', type: 'upload', relationTo: 'media', label: 'รูปหน้าปก', admin: { description: IMG.cover169 } },
    { name: 'content', type: 'richText', label: 'เนื้อหา' },
    {
      name: 'sources',
      type: 'array',
      label: 'แหล่งอ้างอิงสเปก/ตัวเลข',
      labels: { singular: 'แหล่งอ้างอิง', plural: 'แหล่งอ้างอิง' },
      admin: {
        description: 'บทความที่มีสเปก ราคา หรือตัวเลข ใส่ที่มาจริง เช่น หน้ารุ่นบน byd.com/th หรือข่าวจาก BYD ประเทศไทย | ขึ้นท้ายบทความ และให้ Google/ChatGPT เห็นว่าตัวเลขมาจากไหน',
        initCollapsed: true,
      },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'label', type: 'text', required: true, label: 'ชื่อแหล่ง', admin: { width: '40%' } },
            { name: 'url', type: 'text', label: 'ลิงก์', admin: { width: '60%' } },
          ],
        },
      ],
    },
  ],
}
