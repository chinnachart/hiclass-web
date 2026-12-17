import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * ผล audit GEO/AEO 17 ธ.ค. 2026
 * - สาขา: วิธีเดินทาง ที่จอดรถ และคำถามที่พบบ่อยของสาขา (ทีมกรอกเองในหลังบ้าน)
 * - รีวิว: ติ๊กเลือกว่าจะโชว์หน้าแรก/หน้ารุ่นไหม (ค่าเริ่มต้นโชว์ จึงไม่มีรีวิวไหนหายไปเอง)
 * - ข่าว: แหล่งอ้างอิงสเปก/ตัวเลข
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "cms"."branches" ADD COLUMN IF NOT EXISTS "directions" varchar;
  ALTER TABLE "cms"."branches" ADD COLUMN IF NOT EXISTS "parking" varchar;
  CREATE TABLE IF NOT EXISTS "cms"."branches_faqs" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"question" varchar NOT NULL,
  	"answer" varchar NOT NULL
  );
  DO $$ BEGIN
    ALTER TABLE "cms"."branches_faqs" ADD CONSTRAINT "branches_faqs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "cms"."branches"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN null; END $$;
  CREATE INDEX IF NOT EXISTS "branches_faqs_order_idx" ON "cms"."branches_faqs" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "branches_faqs_parent_id_idx" ON "cms"."branches_faqs" USING btree ("_parent_id");
  ALTER TABLE "cms"."reviews" ADD COLUMN IF NOT EXISTS "featured" boolean DEFAULT true;
  CREATE TABLE IF NOT EXISTS "cms"."news_sources" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"url" varchar
  );
  DO $$ BEGIN
    ALTER TABLE "cms"."news_sources" ADD CONSTRAINT "news_sources_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "cms"."news"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN null; END $$;
  CREATE INDEX IF NOT EXISTS "news_sources_order_idx" ON "cms"."news_sources" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "news_sources_parent_id_idx" ON "cms"."news_sources" USING btree ("_parent_id");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  DROP TABLE IF EXISTS "cms"."news_sources" CASCADE;
  DROP TABLE IF EXISTS "cms"."branches_faqs" CASCADE;
  ALTER TABLE "cms"."branches" DROP COLUMN IF EXISTS "directions";
  ALTER TABLE "cms"."branches" DROP COLUMN IF EXISTS "parking";
  ALTER TABLE "cms"."reviews" DROP COLUMN IF EXISTS "featured";
  `)
}
