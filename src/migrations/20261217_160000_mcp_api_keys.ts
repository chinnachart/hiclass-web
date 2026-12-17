import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * 17 ธ.ค. 2026: กุญแจ API ให้ Claude Desktop ของทีมการตลาดเขียนข่าวผ่าน MCP (/api/mcp)
 * แต่ละกุญแจผูกกับผู้ใช้ 1 คน และเลือกได้ว่าอ่านอะไรได้บ้าง (ข่าว รุ่นรถ โปร สาขา รูป) + ใช้เครื่องมือบันทึกข่าว
 * ลบผู้ใช้ = กุญแจของคนนั้นหายไปด้วย
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  CREATE TABLE IF NOT EXISTS "cms"."payload_mcp_api_keys" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"user_id" integer NOT NULL REFERENCES "cms"."users"("id") ON DELETE CASCADE,
  	"label" varchar,
  	"description" varchar,
  	"news_find" boolean DEFAULT false,
  	"car_models_find" boolean DEFAULT false,
  	"promotions_find" boolean DEFAULT false,
  	"branches_find" boolean DEFAULT false,
  	"media_find" boolean DEFAULT false,
  	"payload_mcp_tool_save_news_article" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"enable_a_p_i_key" boolean,
  	"api_key" varchar,
  	"api_key_index" varchar
  );
  CREATE INDEX IF NOT EXISTS "payload_mcp_api_keys_user_idx" ON "cms"."payload_mcp_api_keys" USING btree ("user_id");
  CREATE INDEX IF NOT EXISTS "payload_mcp_api_keys_updated_at_idx" ON "cms"."payload_mcp_api_keys" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "payload_mcp_api_keys_created_at_idx" ON "cms"."payload_mcp_api_keys" USING btree ("created_at");
  CREATE INDEX IF NOT EXISTS "payload_mcp_api_keys_api_key_index_idx" ON "cms"."payload_mcp_api_keys" USING btree ("api_key_index");
  ALTER TABLE "cms"."payload_locked_documents_rels" ADD COLUMN IF NOT EXISTS "payload_mcp_api_keys_id" integer REFERENCES "cms"."payload_mcp_api_keys"("id") ON DELETE CASCADE;
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_payload_mcp_api_keys_id_idx" ON "cms"."payload_locked_documents_rels" USING btree ("payload_mcp_api_keys_id");
  ALTER TABLE "cms"."payload_preferences_rels" ADD COLUMN IF NOT EXISTS "payload_mcp_api_keys_id" integer REFERENCES "cms"."payload_mcp_api_keys"("id") ON DELETE CASCADE;
  CREATE INDEX IF NOT EXISTS "payload_preferences_rels_payload_mcp_api_keys_id_idx" ON "cms"."payload_preferences_rels" USING btree ("payload_mcp_api_keys_id");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "cms"."payload_preferences_rels" DROP COLUMN IF EXISTS "payload_mcp_api_keys_id";
  ALTER TABLE "cms"."payload_locked_documents_rels" DROP COLUMN IF EXISTS "payload_mcp_api_keys_id";
  DROP TABLE IF EXISTS "cms"."payload_mcp_api_keys";
  `)
}
