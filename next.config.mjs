import { withPayload } from '@payloadcms/next/withPayload'

/** @type {import('next').NextConfig} */
const nextConfig = {
  // รวมทุกอย่างที่ต้องใช้ตอนรันไว้ในโฟลเดอร์เดียว
  // ทำให้เอาขึ้น Plesk ได้โดยไม่ต้อง npm install บนเซิร์ฟเวอร์
  // Vercel จัดการ bundle เอง — standalone ใช้เฉพาะตอน build ไปวางบนเซิร์ฟเวอร์ของตัวเอง
  ...(process.env.VERCEL ? {} : { output: 'standalone', outputFileTracingRoot: process.cwd() }),
  images: {
    // 17 ธ.ค. 2026: เหลือ WebP อย่างเดียว (เดิม AVIF + WebP) ลดงานแปลงรูปของ Vercel ราวครึ่งหนึ่ง ประหยัดค่า Image Optimization
    formats: ['image/webp'],
    // Plesk ไม่มี CDN แปลงภาพให้ — ให้ Next แปลงเองแล้วแคชไว้
    minimumCacheTTL: 2678400,
    // รูปจาก Supabase Storage (bucket media) ที่ payload.config ส่ง URL ตรงมาให้
    remotePatterns: [{ protocol: 'https', hostname: '**.supabase.co', pathname: '/storage/v1/object/public/**' }],
  },
  serverExternalPackages: ['sharp'],

  // ความเร็วมือถือ (audit 17 ธ.ค. 2026): ทุกหน้าเป็น force-dynamic ทำให้ทุกครั้งที่มีคนเข้า ต้องรันฟังก์ชันใหม่ (x-vercel-cache: MISS ตลอด)
  // แก้โดยให้ CDN ของ Vercel เก็บหน้า HTML ไว้ 5 นาที และส่งของเดิมระหว่างทำของใหม่ได้ 1 วัน (stale-while-revalidate)
  // Vercel-CDN-Cache-Control มีผลกับ CDN ของ Vercel อย่างเดียว เบราว์เซอร์ยังไม่เก็บ (Cache-Control เดิมของ Next ไม่เปลี่ยน)
  // แก้เนื้อหาในหลังบ้าน → revalidateSite() สั่ง invalidateByTag('site-content') หน้าใหม่ขึ้นทันทีที่มีคนเข้าครั้งถัดไป
  // ไม่แคช: หลังบ้าน /api หน้าผลลัพธ์รายคน และเครื่องมือภายใน
  async headers() {
    return [
      {
        source: '/:path((?!admin|api|_next|ai-course/results|smart-report|gen-card|outing-2570).*)',
        headers: [
          { key: 'Vercel-CDN-Cache-Control', value: 'max-age=300, stale-while-revalidate=86400' },
          { key: 'Vercel-Cache-Tag', value: 'site-content' },
        ],
      },
    ]
  },

  // 301 จาก URL ของ WordPress เดิม (hiclassevcar.com ก่อน 10 ก.ย. 2569) → หน้าใหม่
  // เรียงจากเจาะจง → กว้าง (Next ใช้กฎแรกที่แมตช์) · แหล่งที่มา: sitemap ของ Rank Math บนเว็บเก่า
  async redirects() {
    const R = (source, destination) => ({ source, destination, permanent: true })
    // โดเมนอื่นที่บริษัทถือ → โดเมนหลัก (zip #22) · ต้องเพิ่มโดเมนเข้าโปรเจกต์ใน Vercel ก่อน ไม่งั้นกฎนี้ไม่ทำงาน
    const H = (host, destination, source = '/:path*') => ({ source, has: [{ type: 'host', value: host }], destination, permanent: true })
    const MAIN = 'https://hiclassevcar.com'
    const BR = '(ladprao|rama5|ratchada|kanchana|bonmarche)'
    return [
      // --- โดเมนเสริม: ต้องอยู่บนสุด (Next ใช้กฎแรกที่แมตช์) ---
      H('hiclass-web\\.vercel\\.app', `${MAIN}/:path`, '/:path((?!api/).*)'), // ไม่แตะ /api เผื่อระบบอื่นเรียก
      H('(www\\.)?bydhiclassladprao\\.com', `${MAIN}/branches/ladprao`),
      H('(www\\.)?bydhiclassratchada\\.com', `${MAIN}/branches/ratchada`),
      H('(www\\.)?bydhiclassrama5\\.com', `${MAIN}/branches/rama5`),
      H('(www\\.)?hiclassbangkok\\.com', `${MAIN}/branches/kanchana`),
      // --- เว็บสาขาเดิมบน hostatom (bydhiclass*.com) ส่งต่อมาพร้อมชื่อหน้า → จับคู่กับหน้าใหม่ (zip #23) ---
      // ต้องตั้ง Forwarding ใน Plesk ให้ปลายทางมี / ปิดท้าย เช่น https://hiclassevcar.com/branches/ladprao/
      R(`/branches/:code${BR}/byd-atto-3`, '/car-model/atto-3'),
      R(`/branches/:code${BR}/byd-atto-2`, '/car-model/atto-2'),
      R(`/branches/:code${BR}/byd-atto-1`, '/car-model/atto-1'),
      R(`/branches/:code${BR}/byd-dolphin`, '/car-model/dolphin'),
      R(`/branches/:code${BR}/byd-seal-5`, '/car-model/seal-5'),
      R(`/branches/:code${BR}/byd-seal-6`, '/car-model/seal-6'),
      R(`/branches/:code${BR}/byd-seal`, '/car-model/seal-6'),
      R(`/branches/:code${BR}/byd-seal-u`, '/car-model/sealion-6'),
      R(`/branches/:code${BR}/byd-sealion-7`, '/car-model/sealion-7'),
      R(`/branches/:code${BR}/byd-sealion-6`, '/car-model/sealion-6'),
      R(`/branches/:code${BR}/byd-sealion-5`, '/car-model/sealion-5'),
      R(`/branches/:code${BR}/byd-m6`, '/car-model/m6'),
      R(`/branches/:code${BR}/byd-model`, '/car-model'),
      R(`/branches/:code${BR}/byd-t3`, '/car-model'),
      R(`/branches/:code${BR}/category/promotion`, '/promotion'),
      R(`/branches/:code${BR}/category/:c*`, '/news'),
      R(`/branches/:code${BR}/tag/:t*`, '/news'),
      // ที่เหลือทั้งหมดของเว็บสาขาเดิม → หน้าสาขานั้น
      { source: `/branches/:code${BR}/:path+`, destination: '/branches/:code', permanent: true },
      // --- sitemap ของ Rank Math เดิม (Search Console ยังอ่านอยู่) ---
      // zip #40 — บทความซ้ำ (ชิ้นแรก 6 ก.ย. ตัวพิมพ์ใหญ่) → ชิ้นที่สมบูรณ์กว่า · ชิ้นเก่าตั้งเป็น draft ใน CMS แล้ว
      R('/news/Non-stop-special-deal', '/news/byd-non-stop-special-deal'),
      R('/news/non-stop-special-deal', '/news/byd-non-stop-special-deal'),
      R('/sitemap_index.xml', '/sitemap.xml'),
      R('/:file(.+-sitemap\\d*\\.xml)', '/sitemap.xml'),
      // --- แคมเปญ / landing page ที่ใช้ยิงแอด (ไม่อยู่ใน sitemap เดิม) ---
      R('/ev/car', '/test-drive'), // Final URL ของ Google Ads เดิม (ad group BYD Model) — ก่อนย้ายแอดมาชี้หน้าใหม่
      R('/ev/car/:path*', '/test-drive'),
      // โพสต์เพจ BYD RÊVER Thailand (แคมเปญ 10,000 Milestone 12–30 ก.ย. 69) พิมพ์ลิงก์ผิดเป็น /test-driver
      // ไม่ permanent (307) เผื่อเปลี่ยน utm ภายหลัง · utm ติดไปกับลีดใน Cinco
      { source: '/test-driver', destination: '/test-drive?utm_source=facebook&utm_medium=social&utm_campaign=rever-10000-milestone', permanent: false },
      { source: '/test-driver/:path*', destination: '/test-drive?utm_source=facebook&utm_medium=social&utm_campaign=rever-10000-milestone', permanent: false },
      R('/atto1-2-3-campaign', '/register'),
      R('/atto-campaign', '/register'),
      // --- หน้า (page-sitemap) ---
      R('/byd-seailon-5-dm-i', '/car-model/sealion-5'), // สะกดผิดในเว็บเก่า
      R('/byd-sealion-7', '/car-model/sealion-7'),
      R('/byd-sealion-6-dm-i', '/car-model/sealion-6'),
      R('/byd-seal-6', '/car-model/seal-6'),
      R('/byd-m6', '/car-model/m6'),
      R('/byd-dolphin', '/car-model/dolphin'),
      R('/byd-atto-1', '/car-model/atto-1'),
      R('/byd-atto-2', '/car-model/atto-2'),
      R('/elementor-2812', '/car-model/atto-3'), // หน้า ATTO 3 เดิม
      R('/3771-2', '/car-model/atto-2'), // หน้า ATTO 2 เดิม
      R('/byd', '/car-model/seal-5'), // หน้า SEAL 5 DM-i เดิม
      R('/ladprao', '/branches/ladprao'),
      R('/bonmarche', '/branches/bonmarche'),
      R('/rama5', '/branches/rama5'),
      R('/kanchanaphisek', '/branches/kanchana'),
      R('/ratchada', '/branches/ratchada'),
      R('/https-hiclassevcar-com-branches-byd-ev', '/branches'),
      R('/services', '/service'),
      R('/%E0%B8%9A%E0%B8%A3%E0%B8%B4%E0%B8%81%E0%B8%B2%E0%B8%A3%E0%B8%A3%E0%B8%96%E0%B9%83%E0%B8%AB%E0%B9%89%E0%B9%80%E0%B8%8A%E0%B9%88%E0%B8%B2', '/rental'), // /บริการรถให้เช่า,
      R('/%E0%B8%95%E0%B8%B4%E0%B8%94%E0%B8%95%E0%B9%88%E0%B8%AD%E0%B9%80%E0%B8%A3%E0%B8%B2', '/contact'), // /ติดต่อเรา,
      R('/blog', '/news'),
      R('/category/promotion', '/promotion'),
      R('/category/:path*', '/news'),
      // --- บทความ (post-sitemap) ที่ระบุรุ่นได้จาก slug ---
      R('/%E0%B8%95%E0%B8%B2%E0%B8%A3%E0%B8%B2%E0%B8%87%E0%B8%9C%E0%B9%88%E0%B8%AD%E0%B8%99%E0%B8%9B%E0%B8%B5-2026', '/news/byd-installment-plan-2026'), // /ตารางผ่อนปี-2026,
      R('/byd-atto-3-:rest(.*)', '/car-model/atto-3'),
      R('/byd-sealion-7-:rest(.*)', '/car-model/sealion-7'),
      R('/byd-sealion-6-:rest(.*)', '/car-model/sealion-6'),
      R('/byd-sealion-5-:rest(.*)', '/car-model/sealion-5'),
      R('/byd-seal-6-:rest(.*)', '/car-model/seal-6'),
      R('/byd-seal-5-:rest(.*)', '/car-model/seal-5'),
      R('/byd-dolphin:rest(.*)', '/car-model/dolphin'),
      // --- บทความอื่นทั้งหมด (byd-1234, byd-dm-i-*, dm-i-*, ev-123 …) → ข่าว ---
      R('/byd-:rest(.*)', '/news'),
      R('/byd:rest(\\d.*)', '/news'),
      R('/dm-i:rest(.*)', '/news'),
      R('/ev-123', '/news'),
      R('/feed', '/news'),
      // --- URL ระบบของ WordPress ที่ Google เคยเก็บไว้ (zip #21) ---
      R('/feed/:path*', '/news'),
      R('/comments/feed', '/news'),
      R('/tag/:path*', '/news'),
      R('/author/:path*', '/news'),
      R('/page/:n(\\d+)', '/news'), // หน้าแบ่งหน้าบทความของ WP
      R('/:slug/feed', '/news'),
      // /?p=123 (ลิงก์สั้นของ WP) → ข่าว · /wp-content/uploads/* ปล่อย 404 (รูปเก่าไม่มีแล้ว = ถูกต้องสำหรับ Google)
      { source: '/', has: [{ type: 'query', key: 'p' }], destination: '/news', permanent: true },
    ]
  },
}

export default withPayload(nextConfig)
