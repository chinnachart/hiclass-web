// 17 ธ.ค. 2026: ให้ทีมการตลาดเขียนข่าวผ่าน Claude Desktop ของตัวเอง (MCP)
// Claude ต่อเข้ามาที่ /api/mcp ด้วยกุญแจ API ที่สร้างในหลังบ้าน (เมนู MCP)
// เปิดให้: อ่านข่าว รุ่นรถ โปร สาขา รูป เพื่ออ้างอิง | เขียนข่าวผ่านเครื่องมือ save_news_article เท่านั้น
// ไม่มีสิทธิ์ลบ ไม่มีสิทธิ์แก้รุ่นรถ ราคา โปร หรือผู้ใช้
import { mcpPlugin } from '@payloadcms/plugin-mcp'
import { convertMarkdownToLexical, editorConfigFactory } from '@payloadcms/richtext-lexical'
import { z } from 'zod/v3'

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

type ToolResult = { content: Array<{ type: 'text'; text: string }> }
const reply = (text: string): ToolResult => ({ content: [{ type: 'text', text }] })

const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'https://hiclassevcar.com'

export const mcpWriter = () =>
  mcpPlugin({
    userCollection: 'users',
    collections: {
      news: {
        enabled: { find: true },
        description: 'ข่าวสาร กิจกรรม บทความความรู้ บนเว็บ hiclassevcar.com (ใช้ดูข่าวที่มีอยู่ และเช็คว่า slug ซ้ำไหม)',
      },
      'car-models': {
        enabled: { find: true },
        description: 'รุ่นรถ BYD บนเว็บ พร้อมรุ่นย่อยและราคา | ใช้ราคาจากที่นี่เท่านั้น ห้ามเดาราคาเอง',
      },
      promotions: {
        enabled: { find: true },
        description: 'โปรโมชั่นที่ลงบนเว็บ',
      },
      branches: {
        enabled: { find: true },
        description: 'สาขาของ Hi-Class EV Car (ที่อยู่ เบอร์ เวลาเปิด)',
      },
      media: {
        enabled: { find: true },
        description: 'คลังรูปบนเว็บ ใช้หา id รูปเพื่อใส่เป็นรูปหน้าปกข่าว',
      },
    },
    // ปลั๊กอินรหัส 6 หลักปล่อยผ่านเฉพาะคนที่ใส่รหัสแล้ว หรือคำขอที่ใช้กุญแจ API
    // คำขอจาก MCP ใช้กุญแจ API ที่ผู้ดูแลสร้างในหลังบ้าน จึงจัดให้อยู่กลุ่ม api-key
    overrideAuth: async (_req, getDefaultMcpAccessSettings) => {
      const settings = await getDefaultMcpAccessSettings()
      const user = settings.user as unknown as { _strategy?: string } | undefined
      if (user) user._strategy = 'api-key'
      return settings
    },
    mcp: {
      serverOptions: {
        serverInfo: { name: 'hiclassevcar-cms', version: '1.0.0' },
      },
      tools: [
        {
          name: 'save_news_article',
          description: [
            'บันทึกข่าวหรือบทความลงเว็บ hiclassevcar.com (หมวดข่าวสารและกิจกรรม)',
            'เขียนเนื้อหาเป็น Markdown ภาษาไทย (หัวข้อ ##, ตัวหนา, รายการ, ลิงก์) ระบบแปลงให้เอง',
            'ถ้า slug นี้มีอยู่แล้วจะเป็นการแก้ข่าวเดิม ถ้ายังไม่มีจะสร้างใหม่',
            'publish=false เก็บเป็นฉบับร่างให้คนตรวจก่อน | publish=true ขึ้นเว็บทันที',
            'กติกา: ราคาและสเปกต้องมาจากข้อมูลรุ่นรถบนเว็บ (car-models) หรือแหล่งที่ใส่ใน sources เท่านั้น ห้ามแต่งตัวเลขเอง',
            'ห้ามใช้เครื่องหมายจุดกลาง (U+00B7) ในข้อความ ให้ใช้ขีดตั้ง | หรือขึ้นบรรทัดใหม่แทน',
            'รูปหน้าปก: ใส่ coverImageId จากคลังรูป (media) ถ้ายังไม่มีรูป ให้ทีมอัปรูปในหลังบ้านแล้วค่อยใส่ทีหลัง',
          ].join('\n'),
          // zod ของเว็บกับของปลั๊กอินเป็นคนละสำเนา ชนิดใน TypeScript ไม่ตรงกันแต่ทำงานเหมือนกัน
          parameters: {
            title: z.string().min(5).max(200).describe('หัวข้อข่าว'),
            slug: z
              .string()
              .regex(SLUG_RE)
              .max(120)
              .describe('ชื่อใน URL ภาษาอังกฤษตัวเล็กและขีดกลาง เช่น byd-sealion-7-review'),
            category: z.enum(['news', 'event', 'guide', 'service']).describe('news=ข่าวสาร event=กิจกรรม guide=ความรู้ service=บริการ'),
            excerpt: z.string().min(20).max(400).describe('สรุปสั้น 1 ถึง 2 ประโยค ขึ้นบนการ์ดและใน Google'),
            markdown: z.string().min(50).describe('เนื้อหาบทความเป็น Markdown'),
            sources: z
              .array(z.object({ label: z.string().min(2), url: z.string().url().optional() }))
              .optional()
              .describe('แหล่งอ้างอิงสเปกหรือตัวเลข'),
            publish: z.boolean().default(false).describe('true = ขึ้นเว็บทันที, false = เก็บเป็นฉบับร่าง'),
            coverImageId: z.number().int().positive().optional().describe('id ของรูปในคลังรูป (media)'),
            promoEndsAt: z
              .string()
              .regex(/^\d{4}-\d{2}-\d{2}$/)
              .optional()
              .describe('วันที่โปรสิ้นสุด YYYY-MM-DD เฉพาะข่าวโปรที่มีวันหมด'),
          } as never,
          handler: async (args, req) => {
            const a = args as {
              title: string
              slug: string
              category: 'news' | 'event' | 'guide' | 'service'
              excerpt: string
              markdown: string
              sources?: { label: string; url?: string }[]
              publish?: boolean
              coverImageId?: number
              promoEndsAt?: string
            }
            const text = [a.title, a.excerpt, a.markdown, ...(a.sources || []).map((s) => s.label)].join('\n')
            if (text.includes('\u00b7')) {
              return reply('ไม่บันทึก: มีเครื่องหมายจุดกลาง ให้เปลี่ยนเป็นขีดตั้ง | หรือขึ้นบรรทัดใหม่ แล้วส่งใหม่')
            }
            const payload = req.payload
            const editorConfig = await editorConfigFactory.default({ config: payload.config })
            const content = convertMarkdownToLexical({ editorConfig, markdown: a.markdown })
            const publish = a.publish === true
            const data: Record<string, unknown> = {
              title: a.title.trim(),
              slug: a.slug,
              category: a.category,
              excerpt: a.excerpt.trim(),
              content,
              sources: (a.sources || []).map((s) => ({ label: s.label, url: s.url || null })),
              _status: publish ? 'published' : 'draft',
            }
            if (a.coverImageId) data.coverImage = a.coverImageId
            if (a.promoEndsAt) data.promoEndsAt = `${a.promoEndsAt}T16:59:59.000Z`

            const existing = await payload.find({
              collection: 'news',
              where: { slug: { equals: a.slug } },
              limit: 1,
              depth: 0,
              draft: true,
              overrideAccess: false,
              req,
            })
            const doc = existing.docs[0]
            const saved = doc
              ? await payload.update({
                  collection: 'news',
                  id: doc.id,
                  data: data as never,
                  draft: !publish,
                  overrideAccess: false,
                  req,
                })
              : await payload.create({
                  collection: 'news',
                  data: { ...data, publishedAt: new Date().toISOString() } as never,
                  draft: !publish,
                  overrideAccess: false,
                  req,
                })
            const url = `${SITE}/news/${a.slug}`
            return reply(
              [
                `${doc ? 'แก้ข่าวเดิม' : 'สร้างข่าวใหม่'}แล้ว (id ${saved.id})`,
                publish ? `ขึ้นเว็บแล้ว: ${url}` : `เก็บเป็นฉบับร่าง ดูตัวอย่าง: ${url}?preview=1 (ต้องล็อกอินหลังบ้าน)`,
                `แก้ต่อในหลังบ้าน: ${SITE}/admin-evcar/collections/news/${saved.id}`,
              ].join('\n'),
            )
          },
        },
      ],
    },
  })
