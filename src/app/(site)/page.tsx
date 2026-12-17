import type { Metadata } from 'next'
import { baht } from '@/lib/format'
import Image from 'next/image'
import Link from 'next/link'
import Icon from '@/components/Icons'
import ModelGrid from '@/components/ModelGrid'
import PaymentCalculator from '@/components/PaymentCalculator'
import { BranchRow, NewsCard, PromoGrid } from '@/components/Cards'
import { allPrices } from '@/lib/localbiz'
import Jsonld, { dealerLd, organizationLd, webSiteLd } from '@/components/Jsonld'
import { AwardsStrip } from '@/components/Awards'
import HomePopup from '@/components/HomePopup'
import { isPromoLiveToday } from '@/lib/bkkDay'
import ModelCarousel from '@/components/ModelCarousel'
import ShowroomSlider from '@/components/ShowroomSlider'
import { mediaOf } from '@/components/CarImage'
import { SVC_PHOTO } from '@/lib/serviceMedia'
import { getSiteData, getDeliveryPhotos, getFeaturedReviews } from '@/lib/data'
import { ReviewGrid } from '@/components/Reviews'
import { sceneOf } from '@/lib/scenes'
import { TIKTOK_URL } from '@/components/Footer'

export const dynamic = 'force-dynamic'

/**
 * หน้าแรกไม่มี canonical → /?utm=… /?fbclid=… ถูกนับเป็นคนละหน้า
 * 11 ธ.ค. 2026 ชื่อหน้าใส่คำที่คนค้น (ราคา โปรโมชั่น ตารางผ่อน ทดลองขับ) และบอกว่ามีทั้งรถไฟฟ้าและ DM-i
 * เดิมเขียนแค่ "รถยนต์ไฟฟ้า" ทั้งที่ครึ่งหนึ่งของรุ่นเป็นปลั๊กอินไฮบริด
 */
export async function generateMetadata(): Promise<Metadata> {
  const { models, branches } = await getSiteData()
  const priced = models.filter((m) => m.priceFrom > 0)
  const from = priced.length ? Math.min(...priced.map((m) => m.priceFrom)) : 0
  const names = branches.map((b) => b.name).join(' ')
  return {
    title: { absolute: `BYD กรุงเทพฯ ${branches.length} สาขา ราคา โปรโมชั่น ตารางผ่อน ทดลองขับ | BYD Hi-Class EV Car` },
    description:
      `ตัวแทนจำหน่าย BYD อย่างเป็นทางการ รถไฟฟ้าและปลั๊กอินไฮบริด DM-i ครบ ${models.length} รุ่น` +
      (from ? ` ราคาเริ่มต้น ${baht(from)} บาท` : '') +
      ` ดูราคา ตารางผ่อน โปรโมชั่นเดือนนี้ นัดทดลองขับฟรี ${branches.length} สาขา ${names}`,
    alternates: { canonical: '/' },
  }
}


// รุ่นที่ให้ขึ้นการ์ดแรกๆ ของ hero (ตามลำดับ) — แก้ตรงนี้ถ้าอยากเปลี่ยน
const HERO_FIRST = ['atto-3', 'sealion-6', 'sealion-7']
const rank = (slug: string) => {
  const i = HERO_FIRST.indexOf(slug)
  return i < 0 ? HERO_FIRST.length : i
}

export default async function HomePage() {
  const { models, branches, promotions, news, settings } = await getSiteData()
  const deliveryPhotos = await getDeliveryPhotos(8)
  // รีวิวที่อนุมัติแล้ว 6 อันล่าสุด — DB ล่ม/ยังไม่มีตาราง = ซ่อน section ไม่ให้หน้าแรกพัง (zip #35)
  const reviews = await getFeaturedReviews(6).catch(() => [])
  // Hero: การ์ดรถทุกรุ่น — รุ่นใน HERO_FIRST ขึ้นก่อน ที่เหลือตามลำดับในหลังบ้าน
  const heroModels = [...models].sort((a, b) => rank(a.slug) - rank(b.slug)).map((m) => {
    const img = mediaOf(m.heroImage)
    return { name: m.name, slug: m.slug, tagline: m.tagline, priceFrom: m.priceFrom, rangeKm: m.rangeKm, powertrain: m.powertrain, img: img?.url, alt: img?.alt }
  })
  const heroScene = heroModels[0] ? sceneOf(heroModels[0].slug) : undefined
  // สไลด์โชว์รูม: รูปแรกของแต่ละสาขาที่อัปรูปไว้แล้ว — สาขาไหนยังไม่มีรูปก็แค่ไม่อยู่ในสไลด์ (zip #29)
  const showroomSlides = branches
    .map((b) => ({ b, pic: mediaOf((b.photos || [])[0]) }))
    .filter((x) => x.pic?.url)
    .map(({ b, pic }) => ({
      url: pic!.url as string,
      alt: pic!.alt || `โชว์รูม BYD Hi-Class ${b.name}`,
      caption: `BYD Hi-Class ${b.name}`,
      href: `/branches/${b.code}`,
    }))

  // ป๊อปอัพแคมเปญ — เด้งเฉพาะเมื่อเปิดสวิตช์ + มีรูป + อยู่ในช่วงวันที่ตั้งไว้ (แก้ทั้งหมดที่หลังบ้าน แท็บ "ป๊อปอัพหน้าแรก")
  const popImg = settings.popupEnabled ? mediaOf(settings.popupImage) : null
  // นับวันตามเวลาไทยแบบเดียวกับโปรโมชั่น: เริ่ม 00:00 น. ของวันเริ่ม ถึง 23:59 น. ของวันสิ้นสุด (ดู lib/bkkDay.ts)
  // เดิมเทียบเวลาตรงๆ ช่องวันที่เก็บเป็นเที่ยงวัน UTC ป๊อปอัพจึงเริ่มเด้ง 19:00 น. และเด้งเลยไปถึง 19:00 น. ของวันถัดไป
  const popOn =
    !!popImg?.url &&
    isPromoLiveToday({ startDate: settings.popupStart, endDate: settings.popupEnd })

  return (
    <>
      {popOn && popImg?.url ? (
        <HomePopup
          src={popImg.url}
          href={settings.popupHref || '/test-drive'}
          alt={settings.popupAlt || popImg.alt || 'โปรโมชั่น BYD Hi-Class EV Car'}
          width={popImg.width}
          height={popImg.height}
          imageId={popImg.id}
        />
      ) : null}
      <Jsonld data={dealerLd(branches, allPrices(models))} />
      <Jsonld data={organizationLd({ phone: settings.mainPhone, email: settings.contactEmail, sameAs: [settings.facebookUrl, settings.lineUrl, TIKTOK_URL, ...branches.flatMap((b) => [b.facebookUrl, b.instagramUrl, b.tiktokUrl, b.youtubeUrl])] })} />
      <Jsonld data={webSiteLd()} />

      {/* ความเร็วมือถือ: ฉากหลังการ์ดใบแรกคือชิ้นใหญ่สุดบนจอ (LCP) แต่เป็น background ที่เบราว์เซอร์เจอช้า → สั่งโหลดล่วงหน้า */}
      {heroScene ? <link rel="preload" as="image" href={heroScene} fetchPriority="high" /> : null}
      {/* ---------- Hero: การ์ดรถปัดดูทุกรุ่น (แทนสไลด์ข้อเสนอเดิม) ---------- */}
      <ModelCarousel models={heroModels} lineUrl={settings.lineUrl} branches={branches} />

      {/* ---------- รางวัล: แถบเต็มความกว้างจอ ต่อจากแถบรถ ---------- */}
      <AwardsStrip />

      <main className="container">

        {/* ---------- โปรโมชั่น ---------- */}
        {promotions.length > 0 ? (
          <section className="section" id="promotion">
            <div className="sec-head">
              <div>
                <h2>โปรโมชั่นเดือนนี้</h2>
                <p>ข้อเสนอที่ใช้ได้ตอนนี้ทุกสาขา</p>
              </div>
              <Link className="sec-link" href="/promotion">ดูทั้งหมด <Icon name="chev" size={16} /></Link>
            </div>
            <PromoGrid promotions={promotions} limit={3} />
          </section>
        ) : null}

        {/* ---------- ภาพส่งมอบ (zip #27) ---------- */}
        {deliveryPhotos.length > 0 ? (
          <section className="section" id="delivery">
            <div className="sec-head">
              <div>
                <h2>ลูกค้าที่รับรถไปแล้ว</h2>
                <p>บรรยากาศวันส่งมอบจริงจากทุกสาขา</p>
              </div>
              <Link className="sec-link" href="/delivery">ดูทั้งหมด <Icon name="chev" size={16} /></Link>
            </div>
            <div className="gallery gallery-sq">
              {deliveryPhotos.map((p) => (
                <div className="g" key={p.id}>
                  <Image
                    src={p.url as string}
                    alt={p.alt || 'ลูกค้ารับมอบรถ BYD ที่โชว์รูม BYD Hi-Class EV Car'}
                    fill
                    sizes="(max-width: 900px) 50vw, 300px"
                    style={{ objectFit: 'cover' }}
                  />
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* ---------- รุ่นรถ ---------- */}
        <section className="section" id="models">
          <div className="sec-head">
            <div>
              <h2>เลือกรุ่นที่ใช่</h2>
              <p>{models.length} รุ่น ทั้ง EV และ DM-i | ราคาเริ่มต้นและค่างวดอัปเดตล่าสุด</p>
            </div>
            <Link className="sec-link" href="/car-model">ทุกรุ่น <Icon name="chev" size={16} /></Link>
          </div>
          <ModelGrid models={models} limit={8} />
        </section>

        {/* ---------- คำนวณค่างวด ---------- */}
        <section className="section" id="calc">
          <div className="sec-head">
            <div>
              <h2>คำนวณค่างวด</h2>
              <p>เลือกรุ่น ปรับดาวน์และจำนวนงวด ดูค่างวดทันที</p>
            </div>
            <Link className="sec-link" href="/price">ตารางทุกรุ่น <Icon name="chev" size={16} /></Link>
          </div>
          <div className="grid-2" style={{ alignItems: 'start' }}>
            <PaymentCalculator models={models} settings={settings} compact />
            <div className="stats" style={{ gridTemplateColumns: '1fr', gap: 10 }}>
              {settings.deliveredCount ? (
                <div className="card stat"><b>{settings.deliveredCount.toLocaleString('th-TH')}+ คัน</b><span>ส่งมอบให้ลูกค้าแล้ว{settings.yearsOpen ? ` ตลอด ${settings.yearsOpen} ปีที่เปิดให้บริการ` : ''}</span></div>
              ) : null}
              {settings.googleRating ? (
                <div className="card stat"><b>{settings.googleRating.toFixed(1)} ★</b><span>คะแนนรีวิวจากลูกค้าบน Google{settings.trustNote ? ` | ${settings.trustNote}` : ''}</span></div>
              ) : null}
              <div className="card stat"><b>{branches.length} สาขา</b><span>ในกรุงเทพฯ และปริมณฑล เลือกสาขาที่ใกล้บ้านได้เอง</span></div>
              <div className="card stat"><b>25 นาที</b><span>ทีมขายโทรยืนยันนัดทดลองขับกลับภายใน 25 นาที (เวลาทำการ)</span></div>
              {!settings.deliveredCount ? <div className="card stat"><b>ฟรี</b><span>ทดลองขับทุกรุ่น ไม่มีค่าใช้จ่าย ไม่มีข้อผูกมัด</span></div> : null}
            </div>
          </div>
        </section>

        {/* ---------- สาขา ---------- */}
        <section className="section" id="branches">
          <div className="sec-head">
            <div>
              <h2>สาขาใกล้คุณ</h2>
              <p>โทรหาสาขาโดยตรง ไม่ต้องผ่านคอลเซ็นเตอร์</p>
            </div>
            <Link className="sec-link" href="/branches">ทุกสาขา <Icon name="chev" size={16} /></Link>
          </div>
          <div className="branches">
            {branches.map((b) => <BranchRow key={b.id} b={b} />)}
          </div>
        </section>

        {/* ---------- สไลด์โชว์รูม (zip #29) ---------- */}
        {showroomSlides.length > 0 ? (
          <section className="section" id="showrooms">
            <div className="sec-head">
              <div>
                <h2>โชว์รูมของเรา</h2>
                <p>ภาพถ่ายจริงจากทุกสาขา กดที่รูปเพื่อดูรายละเอียดสาขานั้น</p>
              </div>
              <Link className="sec-link" href="/branches">ทุกสาขา <Icon name="chev" size={16} /></Link>
            </div>
            <ShowroomSlider slides={showroomSlides} ratio="16x9" />
          </section>
        ) : null}

        {/* ---------- บริการ ---------- */}
        <section className="section" id="service">
          <div className="sec-head">
            <div>
              <h2>บริการหลังการขาย</h2>
              <p>ดูแลต่อเนื่องหลังส่งมอบ</p>
            </div>
          </div>
          <div className="grid-2">
            <div className="card svc has-photo">
              <Link className="svc-photo" href="/service" tabIndex={-1} aria-hidden="true">
                <Image src={SVC_PHOTO.lift.src} alt="" fill sizes="(max-width: 700px) 66vw, 540px" style={{ objectFit: 'cover' }} />
              </Link>
              <span className="branch-ico"><Icon name="wrench" size={20} /></span>
              <h3>ศูนย์บริการ</h3>
              <p>เช็กระยะ ตรวจแบตเตอรี่ อะไหล่แท้ ช่างที่ผ่านการอบรมจาก BYD ทุกสาขา</p>
              <Link className="more" href="/service">จองคิว <Icon name="chev" size={14} /></Link>
            </div>
            <div className="card svc has-photo">
              <Link className="svc-photo" href="/service#body-paint" tabIndex={-1} aria-hidden="true">
                <Image src={SVC_PHOTO.booth.src} alt="" fill sizes="(max-width: 700px) 66vw, 540px" style={{ objectFit: 'cover' }} />
              </Link>
              <span className="branch-ico"><Icon name="shield" size={20} /></span>
              <h3>อู่สีและซ่อมตัวถัง</h3>
              <p>ศูนย์ซ่อมสีและตัวถังมาตรฐาน BYD อะไหล่แท้ ประสานงานเคลมประกันให้</p>
              <Link className="more" href="/service#body-paint">ดูรายละเอียด <Icon name="chev" size={14} /></Link>
            </div>
            <div className="card svc has-photo">
              <Link className="svc-photo" href="/ev-care" tabIndex={-1} aria-hidden="true">
                <Image src="/partners/hiclass-ev-care.jpg" alt="" fill sizes="(max-width: 700px) 66vw, 540px" style={{ objectFit: 'cover' }} />
              </Link>
              <span className="branch-ico"><Icon name="shield" size={20} /></span>
              <h3>ประกันรถยนต์ไฟฟ้า Hi-Class EV Care</h3>
              <p>ประกันภัยรถยนต์ไฟฟ้าสำหรับรถ BYD ร่วมกับ Coronet Brokers กรอกข้อมูลรับใบเสนอราคาเบี้ยประกันได้ฟรี</p>
              <Link className="more" href="/ev-care">ขอใบเสนอราคา <Icon name="chev" size={14} /></Link>
            </div>
            <div className="card svc has-photo">
              <Link className="svc-photo" href="/rental" tabIndex={-1} aria-hidden="true">
                <Image src="/rental/home-card.webp" alt="" fill sizes="(max-width: 700px) 66vw, 540px" style={{ objectFit: 'cover' }} />
              </Link>
              <span className="branch-ico"><Icon name="key" size={20} /></span>
              <h3>บริการรถให้เช่า</h3>
              <p>รถเช่าระหว่างซ่อม และเช่าระยะสั้น–ยาว สำหรับลูกค้าบุคคลและองค์กร</p>
              <Link className="more" href="/rental">ดูรายละเอียด <Icon name="chev" size={14} /></Link>
            </div>
            <div className="card svc has-photo">
              <Link className="svc-photo" href="/trade-in" tabIndex={-1} aria-hidden="true">
                <Image src="/brand/trade-in-hero.webp" alt="" fill sizes="(max-width: 700px) 66vw, 540px" style={{ objectFit: 'cover' }} />
              </Link>
              <span className="branch-ico"><Icon name="swap" size={20} /></span>
              <h3>เทิร์นรถเก่า</h3>
              <p>ประเมินราคาให้ก่อนเข้าโชว์รูม ใช้เป็นเงินดาวน์คันใหม่ได้ทันที</p>
              <Link className="more" href="/trade-in">ขอประเมินราคา <Icon name="chev" size={14} /></Link>
            </div>
          </div>
        </section>

        {/* ---------- รีวิวจากลูกค้า (zip #35) ---------- */}
        <section className="section" id="reviews">
          <div className="sec-head">
            <div>
              <h2>รีวิวจากลูกค้า</h2>
              <p>เสียงจากลูกค้าที่ออกรถกับ BYD Hi-Class</p>
            </div>
            {reviews.length > 0 ? <Link className="sec-link" href="/reviews">ทั้งหมด <Icon name="chev" size={16} /></Link> : null}
          </div>
          {reviews.length > 0 ? <ReviewGrid reviews={reviews} /> : null}
          <div className="rv-cta">
            <span>ออกรถกับเราแล้ว? เล่าประสบการณ์ให้คนอื่นฟังหน่อย</span>
            <Link className="btn btn-outline" href="/reviews#write">เขียนรีวิว <Icon name="arrow" size={16} /></Link>
          </div>
        </section>

        {/* ---------- ข่าว ---------- */}
        {news.length > 0 ? (
          <section className="section" id="news">
            <div className="sec-head">
              <div>
                <h2>ข่าวสารและกิจกรรม</h2>
              </div>
              <Link className="sec-link" href="/news">ทั้งหมด <Icon name="chev" size={16} /></Link>
            </div>
            <div className="grid-3">
              {news.map((n) => <NewsCard key={n.id} n={n} />)}
            </div>
          </section>
        ) : null}
      </main>
    </>
  )
}
