ช่วยตั้งค่า Google Analytics 4 ของเว็บ hiclassevcar.com ให้หน่อย ใช้ Chrome ที่ล็อกอินบัญชี Google ของผมอยู่แล้ว

ข้อมูล
- GA4 property ของเว็บ hiclassevcar.com (Property ID 526248071)
- เว็บเพิ่งเริ่มส่ง event ใหม่ 3 ตัวเมื่อ 11 ธ.ค. 2569
  1. cta_click = ทุกครั้งที่มีคนกดปุ่มหรือลิงก์ในเว็บ มีพารามิเตอร์ cta_text (ชื่อปุ่ม) cta_section (ส่วนของหน้า) cta_type (ประเภทปุ่ม เช่น internal external line phone submit) cta_url (ปลายทาง)
  2. trade_in_submit = ส่งฟอร์มเทิร์นรถสำเร็จ
  3. service_appt_submit = ส่งฟอร์มนัดเข้าศูนย์บริการสำเร็จ

งานที่ต้องทำ
1. ไปที่ Admin > Data display > Custom definitions > Custom dimensions กด Create custom dimension สร้าง 4 ตัว ทุกตัว Scope เป็น Event
   - ชื่อ "ชื่อปุ่ม" Event parameter: cta_text
   - ชื่อ "ส่วนของหน้า" Event parameter: cta_section
   - ชื่อ "ประเภทปุ่ม" Event parameter: cta_type
   - ชื่อ "ปลายทางปุ่ม" Event parameter: cta_url
   ถ้ามีตัวไหนสร้างไว้แล้ว ให้ข้าม ห้ามลบหรือแก้ custom dimension อื่นที่มีอยู่เดิม
2. ไปที่ Admin > Data display > Events ถ้าเห็น trade_in_submit และ service_appt_submit แล้ว ให้เปิด Mark as key event ทั้งสองตัว ถ้ายังไม่เห็น (event ใหม่อาจใช้เวลาถึง 24 ชั่วโมงกว่าจะขึ้น) ให้ไปที่ Admin > Data display > Key events กด New key event แล้วพิมพ์ชื่อ trade_in_submit และ service_appt_submit ทีละตัว
   ห้ามผูก 2 event นี้เข้า Google Ads และห้ามแก้ key event เดิม (generate_lead phone_click line_click)
3. ไปที่ Explore สร้าง Free form ใหม่ ตั้งชื่อ "อันดับปุ่มที่ถูกกด"
   - Date range: Last 7 days
   - Dimensions เพิ่ม: ชื่อปุ่ม, ส่วนของหน้า, ประเภทปุ่ม, ปลายทางปุ่ม, Page path and screen class
   - Metrics เพิ่ม: Event count, Total users
   - Rows: ชื่อปุ่ม และ ส่วนของหน้า | Values: Event count และ Total users
   - Filters: Event name exactly matches cta_click
   - เรียง Event count จากมากไปน้อย แสดงอย่างน้อย 100 แถว
   - เพิ่มแท็บที่สองในไฟล์เดียวกัน ตั้งชื่อ "แยกตามหน้า" ใช้ค่าเดิม แต่ Rows เป็น Page path and screen class แล้วตามด้วย ชื่อปุ่ม
   ถ้า custom dimension ยังไม่ขึ้นให้เลือกใน Explore ให้รอ 5 ถึง 10 นาที แล้วรีเฟรชหน้า
4. ห้ามเปลี่ยนการตั้งค่าอื่นของ GA4 เช่น data retention, data stream, การเชื่อม Google Ads, ผู้ใช้และสิทธิ์

รายงานกลับเป็นภาษาไทย ข้อความธรรมดา ห้ามใช้เครื่องหมายจุดกลาง
- custom dimension ที่สร้างแล้ว (และตัวที่มีอยู่ก่อน)
- key event ที่ตั้งแล้ว หรือยังตั้งไม่ได้เพราะอะไร
- ลิงก์ของ Exploration "อันดับปุ่มที่ถูกกด"
- ขั้นไหนทำไม่ได้ ติดอะไร (เช่น ไม่มีสิทธิ์ Editor)
หมายเหตุ ข้อมูลในรายงานจะเริ่มมีหลังสร้าง custom dimension แล้วราว 24 ถึง 48 ชั่วโมง ย้อนหลังไม่ได้ ตอนนี้ตารางว่างถือว่าปกติ
