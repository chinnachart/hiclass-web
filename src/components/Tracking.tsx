'use client'

import { useEffect, useState } from 'react'
import Script from 'next/script'
import { usePathname } from 'next/navigation'
import { contactKind, ctaInfo, deptFor, DEPT_KEY, rememberAttribution, trackContact, trackCta, type Dept } from '@/lib/track'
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
 * - โทร/LINE จากหน้ากลาง ถามก่อนว่าติดต่อฝ่ายขายหรือศูนย์บริการ (ครั้งเดียวต่อการเข้าเว็บ)
 *   ศูนย์บริการ = นับใน GA4 แต่ไม่ยิง conversion Google Ads (ดู deptFor ใน lib/track.ts)
 */

type Pending = { href: string; kind: 'phone' | 'line'; newTab: boolean }

const readDept = (): Dept | null => {
  try {
    const v = sessionStorage.getItem(DEPT_KEY)
    return v === 'sales' || v === 'service' ? v : null
  } catch {
    return null
  }
}

const go = (p: Pending) => {
  if (p.newTab && /^https?:/i.test(p.href)) window.open(p.href, '_blank', 'noopener,noreferrer')
  else window.location.href = p.href
}
export default function Tracking(settings: Props) {
  const gaId = (settings.gaMeasurementId || '').trim()
  const adsId = (settings.googleAdsId || '').trim()
  const primary = gaId || adsId
  const pathname = usePathname()
  const [pending, setPending] = useState<Pending | null>(null)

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
      const target = e.target as Element | null
      const info = ctaInfo(target, window.location.origin)
      if (info) trackCta(info)
      const a = target?.closest?.('a[href]') as HTMLAnchorElement | null
      if (!a) return
      const href = a.getAttribute('href') || ''
      const kind = contactKind(href)
      if (!kind) return
      const dept = deptFor(a, pathname || window.location.pathname) || readDept()
      if (dept) {
        trackContact(kind, dept, settings, { page: pathname })
        return
      }
      // เปิดแท็บใหม่ด้วย ctrl/cmd หรือคลิกกลาง ไม่ขวาง
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
      e.preventDefault()
      setPending({ href, kind, newTab: a.target === '_blank' })
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [primary, pathname, adsId, settings.adsLabelPhone, settings.adsLabelLine])

  useEffect(() => {
    if (!pending) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPending(null)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [pending])

  if (!primary) return null

  const choose = (dept: Dept) => {
    if (!pending) return
    try {
      sessionStorage.setItem(DEPT_KEY, dept)
    } catch {}
    trackContact(pending.kind, dept, settings, { page: pathname })
    const p = pending
    setPending(null)
    go(p)
  }

  return (
    <>
      {pending ? (
        <>
          <div className="callpick-bg" onClick={() => setPending(null)} />
          <div className="callpick" role="dialog" aria-modal="true" aria-label="ติดต่อเรื่องอะไร" data-track-section="เลือกฝ่ายที่ติดต่อ">
            <div className="callpick-head">
              <strong>{pending.kind === 'phone' ? 'โทรติดต่อเรื่องอะไร' : 'แชท LINE เรื่องอะไร'}</strong>
              <button type="button" className="icon-btn" onClick={() => setPending(null)} aria-label="ปิด">
                <span aria-hidden="true" style={{ fontSize: 22, lineHeight: 1 }}>×</span>
              </button>
            </div>
            <div className="callpick-list">
              <button type="button" className="callpick-opt" data-track="เลือกฝ่ายขาย" onClick={() => choose('sales')} autoFocus>
                <span className="callpick-txt">
                  <b>ฝ่ายขาย</b>
                  <small>ซื้อรถ ราคา โปรโมชั่น นัดทดลองขับ เทิร์นรถ</small>
                </span>
              </button>
              <button type="button" className="callpick-opt" data-track="เลือกศูนย์บริการ" onClick={() => choose('service')}>
                <span className="callpick-txt">
                  <b>ศูนย์บริการ</b>
                  <small>เช็คระยะ ซ่อม เคลม นัดเข้าศูนย์</small>
                </span>
              </button>
            </div>
          </div>
        </>
      ) : null}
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
