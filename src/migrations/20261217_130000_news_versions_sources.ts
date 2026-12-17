import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * ต่อจาก 20261217_120000: ข่าวเปิดระบบ draft (versions) ช่อง "แหล่งอ้างอิง" จึงต้องมีตารางในฝั่ง version ด้วย
 * ไม่งั้นกดบันทึกข่าวในหลังบ้านไม่ผ่าน | label ในตารางหลักต้องว่างได้ (คอลเลกชันที่มี draft ไม่บังคับ not null)
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  CREATE TABLE IF NOT EXISTS "cms"."_news_v_version_sources" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"url" varchar,
  	"_uuid" varchar
  );
  DO $$ BEGIN
    ALTER TABLE "cms"."_news_v_version_sources" ADD CONSTRAINT "_news_v_version_sources_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "cms"."_news_v"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN null; END $$;
  CREATE INDEX IF NOT EXISTS "_news_v_version_sources_order_idx" ON "cms"."_news_v_version_sources" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "_news_v_version_sources_parent_id_idx" ON "cms"."_news_v_version_sources" USING btree ("_parent_id");
  ALTER TABLE "cms"."news_sources" ALTER COLUMN "label" DROP NOT NULL;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`DROP TABLE IF EXISTS "cms"."_news_v_version_sources" CASCADE;`)
}
