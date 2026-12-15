import path from 'path'
import type { CollectionConfig } from 'payload'
import { IMG } from '../lib/imageSpecs'
import { safeFilename } from '../lib/safeFilename'

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'รูปภาพ', plural: 'คลังรูปภาพ' },
  admin: { group: 'เนื้อหาเว็บ', description: IMG.library },
  access: { read: () => true },
  hooks: {
    // อัปไม่ผ่านเดิมขึ้นแค่ "Something went wrong" ทีมไม่รู้ต้องแก้อะไร จึงแปลงเป็นข้อความไทยที่บอกวิธีแก้
    afterError: [
      ({ error, result }) => {
        const msg = `${error?.name || ''} ${error?.message || ''}`
        let th = ''
        if (/InvalidKey|Invalid key/i.test(msg)) th = 'ชื่อไฟล์มีตัวอักษรที่ระบบเก็บรูปไม่รับ ให้เปลี่ยนชื่อไฟล์เป็นภาษาอังกฤษแล้วอัปใหม่'
        else if (/too large|file size|FileTooLarge|LIMIT_FILE_SIZE|413/i.test(msg)) th = 'ไฟล์ใหญ่เกิน 4 MB ให้ย่อรูปหรือบันทึกเป็น JPG ก่อนแล้วอัปใหม่'
        else if (/timeout|ECONNRESET|connect/i.test(msg)) th = 'ระบบเชื่อมต่อฐานข้อมูลไม่ทัน ให้รอสักครู่แล้วกดบันทึกอีกครั้ง'
        else if (!result?.errors?.length || /Something went wrong/i.test(String(result.errors[0]?.message))) {
          const t = new Date(Date.now() + 7 * 3600e3).toISOString().slice(11, 16)
          th = `อัปโหลดไม่สำเร็จ ลองกดบันทึกอีกครั้ง ถ้ายังไม่ผ่าน ให้แคปหน้าจอนี้ส่งผู้ดูแลเว็บ (เวลา ${t} น.)`
        }
        if (th) return { response: { errors: [{ message: th }] } }
      },
    ],
    // ชื่อไฟล์ภาษาไทยอัปขึ้น Supabase Storage ไม่ได้ (InvalidKey) จึงเปลี่ยนเป็นชื่ออังกฤษก่อนบันทึก
    beforeOperation: [
      ({ req, operation }) => {
        if ((operation === 'create' || operation === 'update') && req.file?.name) {
          req.file.name = safeFilename(req.file.name)
        }
      },
    ],
  },
  upload: {
    // เก็บไฟล์ไว้นอกโฟลเดอร์โปรแกรม ตั้งค่าผ่าน MEDIA_DIR
    // สำคัญมากตอน deploy บน Plesk — ไม่งั้นรูปที่อัปโหลดจะหายทุกครั้งที่อัปเดตเว็บ
    staticDir: process.env.MEDIA_DIR
      ? path.resolve(process.env.MEDIA_DIR)
      : path.resolve(process.cwd(), 'media'),
    mimeTypes: ['image/*'],
    // วางลิงก์รูปจากเว็บเก่าในช่องอัปโหลดได้เลย ระบบจะไปโหลดมาให้จากฝั่งเซิร์ฟเวอร์
    // (ถ้าไม่ระบุโดเมนไว้ตรงนี้ เบราว์เซอร์จะเป็นคนโหลด แล้วติด CORS ของ WordPress)
    pasteURL: {
      allowList: [
        { hostname: 'hiclassevcar.com', protocol: 'https' },
        { hostname: 'www.hiclassevcar.com', protocol: 'https' },
      ],
    },
    // ระบบย่อขนาดและแปลงเป็น WebP ให้อัตโนมัติ — อัปโหลดไฟล์ใหญ่มาได้เลย
    formatOptions: { format: 'webp', options: { quality: 82 } },
    imageSizes: [
      { name: 'thumb', width: 400, height: 250, position: 'centre' },
      { name: 'card', width: 800 },
      { name: 'hero', width: 1920 },
    ],
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      // ไม่บังคับแล้ว (zip #26) — ตอนอัปหลายสิบรูปพร้อมกันจะได้ไม่ต้องพิมพ์ทีละอัน
      // ถ้าเว้นว่าง ระบบจะเติมให้จากชื่อไฟล์ แล้วค่อยกลับมาแก้ให้ตรงทีหลังได้
      label: 'คำอธิบายรูป',
      admin: {
        description:
          'อธิบายสั้นๆ ว่ารูปนี้คืออะไร เช่น "BYD Sealion 7 สีขาว มุมหน้า" — Google ใช้ข้อความนี้ | เว้นว่างได้ ระบบจะเติมจากชื่อไฟล์ให้ก่อน แต่เขียนเองจะได้อันดับดีกว่า',
      },
      hooks: {
        beforeValidate: [
          ({ value, data }) => {
            if (value && String(value).trim()) return value
            const name = String(data?.filename || '')
              .replace(/\.[^.]+$/, '')
              .replace(/[-_]+/g, ' ')
              .replace(/\s+/g, ' ')
              .trim()
            return name || 'รูปภาพจาก BYD Hi-Class EV Car'
          },
        ],
      },
    },
    {
      // กล่องเตือนเมื่อเลือกไฟล์ใหญ่เกิน 4 MB (ไม่ได้เก็บข้อมูลอะไร)
      name: 'sizeGuard',
      type: 'ui',
      // disableListColumn: ไม่ให้ขึ้นเป็นคอลัมน์ "Size Guard" ว่างๆ ในหน้ารายการรูป
      admin: { disableListColumn: true, components: { Field: '@/components/admin/UploadSizeGuard#UploadSizeGuard' } },
    },
  ],
}
