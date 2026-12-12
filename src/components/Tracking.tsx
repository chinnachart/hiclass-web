'use client'

import { useEffect } from 'react'
import Script from 'next/script'
import { usePathname } from 'next/navigation'
import { ctaInfo, rememberAttribution, track, trackCta } from '@/lib/track'
import { CONSENT_KEY, CONSENT_EVENT } from './CookieConsent'
import type { SiteSettings } from '@/lib/types'

type Props = Pick<SiteSettings, 'gaMeasurementId' | 'googleAdsId' | 'adsLabelTestDrive' | 'adsLabelRegister' | 'adsLabelPhone' | 'adsLabelLine'>

const GRANTED = { ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted', analytics_storage: 'granted' }
const DENIED = { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied' }

/**
 * โหลด gtag (GA4 + Google Ads) แบบ Consent Mode v2
 * - ค่าเริ่มต้น = อนุญาต (วัดผลได้ตั้งแต่ครั้งแรก) · กด "ปฏิเสธ" ในแถบคุกกี้ → downgrade เป็น denied
 *   (เดิม default=denied + ads_data_redaction ทำให้ Google Ads ไม่นับ conversion ของคนที่ไม่กดยอมรับเลย)
 * - จำ gclid / utm จาก URL ไว้แนบกับฟอร์ม
 * - ดักคลิกลิงก์ tel: และ LINE ทั้งเว็บ → event phone_click / line_click (+ conversion ถ้าตั้ง label ไว้)
 * - ดักคลิกทุกปุ่มและลิงก์ → event cta_click (ชื่อปุ่ม ประเภท ปลายทาง ส่วนของหน้า) ดูอันดับปุ่มได้ใน GA4
 */
export default function Tracking(settings: Props) {
  const gaId = (settings.gaMeasurementId || '').trim()
  const adsId = (settings.googleAdsId || '').trim()
  const primary = gaId || adsId
  const pathname = usePathname()

  // จำที่มาทุกครั้งที่เปลี่ยนหน้า (คลิกแอดเข้าหน้าไหนก็ได้)
  useEffect(() => {
    rememberAttribution()
  }, [pathname])

  // ผู้ใช้เคยยอมรับแล้ว / เพิ่งกดยอมรับ → เปิดคุกกี้
  useEffect(() => {
    if (!primary) return
    const apply = (v: string | null) => {
      if (typeof window.gtag !== 'function') return
      if (v === 'accepted') window.gtag('consent', 'update', GRANTED)
      else if (v === 'declined') window.gtag('consent', 'update', DENIED)
    }
    try {
      apply(localStorage.getItem(CONSENT_KEY))
    } catch {}
    const onConsent = (e: Event) => apply((e as CustomEvent<string>).detail)
    window.addEventListener(CONSENT_EVENT, onConsent)
    return () => window.removeEventListener(CONSENT_EVENT, onConsent)
  }, [primary])

  // คลิกโทร / LINE ที่ไหนก็ได้ในเว็บ
  useEffect(() => {
    if (!primary) return
    const onClick = (e: MouseEvent) => {
      const info = ctaInfo(e.target as Element | null, window.location.origin)
      if (info) trackCta(info)
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
      if (!a) return
      const href = a.getAttribute('href') || ''
      if (href.startsWith('tel:')) track('phone_click', settings, { page: pathname })
      else if (/^(https?:\/\/([a-z0-9-]+\.)*(line\.me|lin\.ee)(\/|$)|line:)/i.test(href)) track('line_click', settings, { page: pathname })
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [primary, pathname, adsId, settings.adsLabelPhone, settings.adsLabelLine])

  if (!primary) return null

  return (
    <>
      <Script id="gtag-consent" strategy="afterInteractive">{`
        window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        window.gtag = gtag;
        gtag('consent', 'default', {
          ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted', analytics_storage: 'granted'
        });
        gtag('set', 'url_passthrough', true);
        gtag('js', new Date());
        ${gaId ? `gtag('config', '${gaId}', { anonymize_ip: true });` : ''}
        ${adsId ? `gtag('config', '${adsId}');` : ''}
        // โหลด gtag.js หลังตั้งค่า consent แล้วเท่านั้น (ลำดับสำคัญ ไม่งั้นครั้งแรกจะตั้งคุกกี้ก่อนถาม)
        // หน่วงโหลด (12 ธ.ค. 2569): โหลดเมื่อลูกค้าแตะ เลื่อน หรือกดปุ่มครั้งแรก หรือ 3.5 วินาทีหลังหน้าโหลดเสร็จ
        // คำสั่ง gtag() ที่เรียกก่อนหน้านั้นต่อคิวใน dataLayer แล้วถูกส่งครบเมื่อสคริปต์มาถึง
        (function(){
          var done=false, ev=['pointerdown','touchstart','keydown','scroll'];
          function load(){ if(done) return; done=true;
            ev.forEach(function(e){ window.removeEventListener(e, load, true); });
            var s=document.createElement('script'); s.async=true; s.src='https://www.googletagmanager.com/gtag/js?id=${primary}'; document.head.appendChild(s); }
          ev.forEach(function(e){ window.addEventListener(e, load, {capture:true, passive:true}); });
          function later(){ setTimeout(load, 3500); }
          if (document.readyState === 'complete') later(); else window.addEventListener('load', later, {once:true});
        })();
      `}</Script>
    </>
  )
}
