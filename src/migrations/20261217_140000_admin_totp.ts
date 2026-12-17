import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * 17 ธ.ค. 2026: หลังบ้านใช้รหัส 6 หลักจากแอป Authenticator (ปลั๊กอิน payload-totp)
 * users.totp_secret = กุญแจของแต่ละคน (ล้างเป็น null = ให้คนนั้นตั้งใหม่ เช่นทำโทรศัพท์หาย)
 * totp_attempts = นับรหัส 6 หลักที่ใส่ผิด เพื่อล็อกชั่วคราว (ปลั๊กอินใช้เองเท่านั้น)
 * ล็อกเมื่อรหัสผ่านผิด 5 ครั้ง ใช้คอลัมน์ login_attempts / lock_until เดิมที่มีอยู่แล้ว
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "cms"."users" ADD COLUMN IF NOT EXISTS "totp_secret" varchar;
  CREATE TABLE IF NOT EXISTS "cms"."totp_attempts" (
  	"id" varchar PRIMARY KEY NOT NULL,
  	"attempts" numeric DEFAULT 0 NOT NULL,
  	"lock_until" timestamp(3) with time zone
  );
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  DROP TABLE IF EXISTS "cms"."totp_attempts";
  ALTER TABLE "cms"."users" DROP COLUMN IF EXISTS "totp_secret";
  `)
}
