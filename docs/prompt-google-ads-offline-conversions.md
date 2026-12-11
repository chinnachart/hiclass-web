---- เริ่ม prompt สำหรับ Claude Desktop ----
งาน: เชื่อมผลลัพธ์จริงจากระบบ CNC (ลีดที่ติดตามแล้ว ใบจอง ส่งมอบ) เข้า Google Ads แบบ offline conversion
ทำผ่านเบราว์เซอร์ที่ล็อกอิน Vercel และ Google Ads ของผมไว้แล้ว

พื้นหลัง
- เว็บ hiclassevcar.com มีลิงก์ https://hiclassevcar.com/api/ads-conversions ส่งไฟล์ CSV ให้ Google Ads
- ในไฟล์มีแค่ Google Click ID ชื่อ conversion และเวลา ไม่มีชื่อหรือเบอร์ลูกค้า
- ลิงก์นี้ต้องใส่รหัสผ่าน ตอนนี้ยังไม่ได้ตั้ง จึงตอบ 503 (not configured)
- ชื่อ conversion ในไฟล์มี 3 ตัว ต้องสะกดตรงทุกตัวอักษร: CNC Qualified Lead, CNC Booking, CNC Delivery

ขั้นที่ 1 ตั้งรหัสผ่านใน Vercel
1. สร้างรหัสผ่านสุ่มเอง ยาว 32 ตัว ใช้แค่ a-z A-Z 0-9 ห้ามบอกรหัสนี้ในรายงานหรือแชท
2. Vercel > team titleist > โปรเจกต์ hiclass-web > Settings > Environment Variables
   เพิ่ม Key: ADS_EXPORT_KEY | Value: รหัสที่สร้าง | Environment: Production เท่านั้น | ติ๊ก Sensitive ถ้ามี
3. ไปที่ Deployments กด Redeploy ที่ deployment Production ล่าสุด รอจนขึ้น Ready
4. ตรวจ: เปิด https://hiclassevcar.com/api/ads-conversions ต้องขึ้นหน้าต่างถามรหัส หรือคำว่า unauthorized (ถ้ายังขึ้น not configured แปลว่ายังไม่ได้ redeploy)

ขั้นที่ 2 สร้าง conversion action 3 ตัวใน Google Ads (บัญชี BYD Hi-Class Rama5)
Goals > Conversions > Summary > + New conversion action > Import > CRMs, files, or other data sources > Track conversions from clicks
สร้างทีละตัว ตั้งค่าดังนี้
- CNC Qualified Lead | Category: Qualified lead | Value: Don't use a value | Count: One | Click-through window: 90 days
- CNC Booking | Category: Converted lead | Value: Don't use a value | Count: One | Click-through window: 90 days
- CNC Delivery | Category: Purchase | Value: Don't use a value | Count: One | Click-through window: 90 days
ทั้ง 3 ตัวตั้ง Goal and action optimization เป็น Secondary (ยังไม่ใช้ในการประมูล ช่วงแรกเก็บข้อมูลดูก่อน)
ถ้าหน้าจอบังคับให้เพิ่มเข้า goal ใดเป็น Primary ให้หยุดแล้วรายงาน อย่ากดยืนยัน

ขั้นที่ 3 ตั้งรอบดึงไฟล์อัตโนมัติ
Goals > Conversions > Uploads > Schedules (หรือเมนู Data Manager ถ้าหน้าใหม่ย้ายไปที่นั่น)
- Source: HTTPS
- URL: https://hiclassevcar.com/api/ads-conversions
- Username: google | Password: รหัสจากขั้นที่ 1
- Frequency: Daily เวลา 06:00 (Asia/Bangkok)
กด Save แล้วกด Run now 1 ครั้ง
ถ้าไม่มีตัวเลือก HTTPS ให้หยุดแล้วรายงานว่าเห็นตัวเลือกอะไรบ้าง ห้ามเปลี่ยนไปใช้ Google Sheets หรือใส่รหัสในลิงก์

ขั้นที่ 4 ตรวจผลรอบแรก
Uploads > ดูผลของรอบที่เพิ่งรัน: จำนวนแถวที่รับ จำนวนที่ error และข้อความ error
error แบบ "click too old" หรือ "click not found" มีได้บ้าง ถือว่าปกติ (คลิกจากบัญชีอื่น หรือเกิน 90 วัน)

ห้ามทำ
- ห้ามแก้ conversion เดิม (Phone Click, LINE Click, Test Drive Form, YouTube) และห้ามแก้แคมเปญ งบ หรือกลยุทธ์ประมูล
- ห้ามเปิด Enhanced conversions for leads (ต้องให้ผมตัดสินเรื่องส่งเบอร์ลูกค้าแบบเข้ารหัสก่อน)
- ห้ามบอกรหัสผ่านในรายงาน

รายงานกลับเป็นภาษาไทย ข้อความธรรมดา ห้ามใช้เครื่องหมายจุดกลาง
- ตั้ง ADS_EXPORT_KEY และ redeploy แล้วหรือยัง ผลที่เปิดลิงก์ตอนตรวจ
- conversion action ที่สร้าง ชื่อ category และสถานะ Secondary
- รอบดึงไฟล์ที่ตั้ง (เวลา ความถี่) และผล Run now: รับกี่แถว error กี่แถว ข้อความ error
- ขั้นไหนทำไม่ได้ ติดอะไร
หมายเหตุ ตัวเลขใน Google Ads จะขึ้นภายใน 1 ถึง 2 วันหลังดึงไฟล์สำเร็จ
---- จบ prompt ----
