import path from 'path'
import { fileURLToPath } from 'url'
import { buildConfig } from 'payload'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { s3Storage } from '@payloadcms/storage-s3'
import { th } from '@payloadcms/translations/languages/th'
import { en } from '@payloadcms/translations/languages/en'
import { attachDatabasePool } from '@vercel/functions'
import { payloadTotp } from 'payload-totp'
import { mcpWriter } from './lib/mcpWriter'
import type { CollectionConfig, GlobalConfig } from 'payload'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { CarModels } from './collections/CarModels'
import { Promotions } from './collections/Promotions'
import { News } from './collections/News'
import { Branches } from './collections/Branches'
import { Reviews } from './collections/Reviews'
import { SmartIssues } from './collections/SmartIssues'
import { SiteSettings } from './globals/SiteSettings'
import { PageContent } from './globals/PageContent'

const dirname = path.dirname(fileURLToPath(import.meta.url))

// https://<ref>.supabase.co/storage/v1/s3 → https://<ref>.supabase.co/storage/v1/object/public/<bucket>
const MEDIA_PUBLIC_BASE =
  process.env.S3_ENDPOINT && process.env.S3_BUCKET && /\/storage\/v1\/s3\/?$/.test(process.env.S3_ENDPOINT)
    ? `${process.env.S3_ENDPOINT.replace(/\/s3\/?$/, '/object/public')}/${process.env.S3_BUCKET}`
    : ''

// 17 ธ.ค. 2026: ปลั๊กอินรหัส 6 หลัก (Authenticator) ปิดการอ่านทุกคอลเลกชันถ้าไม่ได้ล็อกอิน
// หน้าเว็บลูกค้าต้องอ่านรุ่นรถ ข่าว โปร รีวิว ฯลฯ ได้ตามเดิม เลยยกเว้นเฉพาะ "อ่าน" ให้ใช้สิทธิ์เดิมของคอลเลกชันนั้น
// ส่วนแก้ไข/ลบ/สร้าง ยังต้องผ่านรหัส 6 หลักทุกครั้ง
const keepPublicRead = <T extends CollectionConfig | GlobalConfig>(c: T): T => ({
  ...c,
  custom: { ...(c.custom || {}), totp: { ...((c.custom as any)?.totp || {}), disableAccessWrapper: { read: true } } },
})

export default buildConfig({
  // 17 ธ.ค. 2026: ย้ายหลังบ้านจาก /admin เป็น /admin-evcar ให้เดายากขึ้น (/admin เดิมขึ้น 404)
  routes: { admin: '/admin-evcar' },
  admin: {
    user: Users.slug,
    meta: {
      titleSuffix: ' — หลังบ้าน Hi-Class EV Car',
    },
    components: {
      graphics: {
        Logo: '@/components/admin/Logo#AdminLogo',
        Icon: '@/components/admin/Logo#AdminIcon',
      },
      // ทางลัดในเมนูซ้าย: แก้ราคา / เพิ่มโปร / อัปรูป / เปิดเว็บจริง
      afterNavLinks: ['@/components/admin/NavLinks#AfterNavLinks'],
      views: {
        // หน้าแรกหลังบ้านแบบ "วันนี้อยากทำอะไร" สำหรับทีมการตลาด
        dashboard: { Component: '@/components/admin/Dashboard#Dashboard' },
        // แก้ราคาทุกรุ่นในหน้าเดียว
        prices: { Component: '@/components/admin/PricesView#PricesView', path: '/prices', exact: true, meta: { title: 'แก้ราคาทุกรุ่น' } },
        // ย้ายรูปจากเว็บ WordPress เก่าเข้าคลังรูป
        wpImport: { Component: '@/components/admin/WpImportView#WpImportView', path: '/wp-import', exact: true, meta: { title: 'ย้ายรูปจากเว็บเก่า' } },
      },
    },
    // ไม่ต้องใช้รูปโปรไฟล์จากอินเทอร์เน็ต
    avatar: 'default',
    // ล็อกหลังบ้านเป็นธีมสว่างอย่างเดียว — ดีไซน์ทั้งชุดเป็นพื้นขาว/แดง BYD
    // ถ้าปล่อยให้เป็น 'all' เครื่องที่ตั้ง dark mode จะเห็นการ์ดขาวคู่กับตัวหนังสือขาว
    theme: 'light',
  },
  // หลังบ้านเป็นภาษาไทยโดยค่าเริ่มต้น สลับเป็นอังกฤษได้จากหน้าโปรไฟล์
  i18n: {
    fallbackLanguage: 'th',
    supportedLanguages: { th, en },
  },
  collections: [...[CarModels, Promotions, News, Reviews, Branches, Media].map(keepPublicRead), SmartIssues, Users],
  globals: [SiteSettings, PageContent].map(keepPublicRead),
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  db: postgresAdapter({
    // เนื้อหาเว็บอยู่ใน schema ชื่อ cms — แยกออกจากตารางของ CRM ที่อยู่ใน public
    schemaName: 'cms',
    // บน Vercel ทุก function เปิด pool ของตัวเอง → จำกัดให้เล็ก และใช้ Supabase pooler
    // แบบ transaction mode (พอร์ต 6543) ไม่งั้นจะชน "max clients reached" ของ session mode
    pool: {
      connectionString: process.env.DATABASE_URI || '',
      max: process.env.VERCEL ? 5 : 10,
      // ปล่อยการเชื่อมต่อที่ว่างเร็วขึ้น ไม่ให้ค้างตอน Vercel พักฟังก์ชัน
      idleTimeoutMillis: 5_000,
      connectionTimeoutMillis: 15_000,
    },
  }),
  // 15 ธ.ค. 2026: Vercel พักฟังก์ชันทันทีหลังส่งหน้าเว็บเสร็จ ระหว่างที่แคชกำลังดึงข้อมูลใหม่อยู่เบื้องหลัง
  // ทำให้การเชื่อมต่อฐานข้อมูลค้างกลางทาง แล้ว error "Connection terminated" / "timeout" วันละหลายร้อยครั้ง
  // attachDatabasePool บอก Vercel ให้รอจนปล่อยการเชื่อมต่อครบก่อนพักฟังก์ชัน (นอก Vercel ไม่มีผลอะไร)
  onInit: (payload) => {
    const pool = (payload.db as unknown as { pool?: Parameters<typeof attachDatabasePool>[0] }).pool
    if (process.env.VERCEL && pool) attachDatabasePool(pool)
  },
  upload: { limits: { fileSize: 20_000_000 } },
  plugins: [
    // เก็บรูปไว้บน Supabase Storage เมื่อ deploy ขึ้น Vercel (ซึ่งไม่มีดิสก์ถาวร)
    // ถ้าไม่ได้ตั้งค่า S3_* ไว้ ปลั๊กอินจะปิดตัวเอง แล้วเก็บลงดิสก์ตาม MEDIA_DIR เหมือนเดิม
    //
    // สำคัญ: ต้องใส่ปลั๊กอินไว้เสมอ (ไม่ใช่ใส่แบบมีเงื่อนไข) ไม่งั้นตอนสร้าง importMap
    // บนเครื่อง dev ที่ไม่มี S3_* จะไม่มีคอมโพเนนต์ของปลั๊กอินอยู่ในไฟล์
    // แล้วหลังบ้านบน production จะจอขาวเพราะหาคอมโพเนนต์ไม่เจอ
    s3Storage({
      enabled: Boolean(process.env.S3_BUCKET),
      // รูปชี้ไปที่ public URL ของ Supabase Storage ตรงๆ (bucket media เปิด public)
      // ไม่ต้องผ่าน /api/media/file ที่ต้องปลุก function ทุกครั้ง และเลี่ยง error ของ /_next/image
      // ลิงก์เก่า /api/media/file/... ยังใช้ได้ เพราะไม่ได้ปิด static handler
      collections: {
        media: MEDIA_PUBLIC_BASE
          ? {
              generateFileURL: ({ filename, prefix }) =>
                `${MEDIA_PUBLIC_BASE}/${prefix ? `${prefix}/` : ''}${encodeURIComponent(filename)}`,
            }
          : true,
      },
      bucket: process.env.S3_BUCKET || '',
      config: {
        endpoint: process.env.S3_ENDPOINT,
        region: process.env.S3_REGION || 'ap-southeast-1',
        forcePathStyle: true,
        credentials: {
          accessKeyId: process.env.S3_ACCESS_KEY_ID || '',
          secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || '',
        },
      },
    }),
    // 17 ธ.ค. 2026: ให้ทีมการตลาดเขียนข่าวผ่าน Claude Desktop (MCP ที่ /api/mcp ใช้กุญแจ API จากเมนู MCP ในหลังบ้าน)
    mcpWriter(),
    // 17 ธ.ค. 2026: ยืนยันตัวตน 2 ชั้น ล็อกอินแล้วต้องใส่รหัส 6 หลักจากแอป Google Authenticator
    // ทุกคนต้องตั้งค่าครั้งแรก (forceSetup) | ต้องอยู่ท้ายสุดของรายการปลั๊กอินเสมอ
    // ทำโทรศัพท์หาย: ผู้ดูแลล้างค่า totp_secret ของคนนั้นใน cms.users แล้วให้ตั้งใหม่
    payloadTotp({
      collection: 'users',
      forceSetup: true,
      forceWhiteBackgroundOnQrCode: true,
      totp: { issuer: 'Hi-Class EV Car' },
    }),
  ],
  sharp: (await import('sharp')).default,
})
