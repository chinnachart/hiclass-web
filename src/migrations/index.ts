import * as migration_20260823_150027_initial from './20260823_150027_initial';
import * as migration_20260905_093905_add_rental_and_faq from './20260905_093905_add_rental_and_faq';
import * as migration_20260906_001417_add_variants_line_analytics from './20260906_001417_add_variants_line_analytics';
import * as migration_20260908_090000_add_rental_rates from './20260908_090000_add_rental_rates';
import * as migration_20260909_000000_add_branch_social from './20260909_000000_add_branch_social';
import * as migration_20260909_045543_add_page_content from './20260909_045543_add_page_content';
import * as migration_20260909_080000_add_contact_email from './20260909_080000_add_contact_email';
import * as migration_20260909_090000_add_powertrain from './20260909_090000_add_powertrain';
import * as migration_20260910_200000_add_google_ads from './20260910_200000_add_google_ads';
import * as migration_20260911_090000_add_finance_rates from './20260911_090000_add_finance_rates';
import * as migration_20260913_120000_add_home_popup from './20260913_120000_add_home_popup';
import * as migration_20260914_120000_add_hero_slides from './20260914_120000_add_hero_slides';
import * as migration_20260923_120000_add_reviews from './20260923_120000_add_reviews';
import * as migration_20260928_010000_add_model_colors from './20260928_010000_add_model_colors';
import * as migration_20261001_120000_add_news_promo_ends_at from './20261001_120000_add_news_promo_ends_at';
import * as migration_20261119_120000_add_smart_issues from './20261119_120000_add_smart_issues';
import * as migration_20261119_130000_add_smart_issue_position from './20261119_130000_add_smart_issue_position';
import * as migration_20261217_120000_add_branch_visit_info from './20261217_120000_add_branch_visit_info';
import * as migration_20261217_130000_news_versions_sources from './20261217_130000_news_versions_sources';
import * as migration_20261217_140000_admin_totp from './20261217_140000_admin_totp';
import * as migration_20261217_160000_mcp_api_keys from './20261217_160000_mcp_api_keys';

export const migrations = [
  {
    up: migration_20260823_150027_initial.up,
    down: migration_20260823_150027_initial.down,
    name: '20260823_150027_initial',
  },
  {
    up: migration_20260905_093905_add_rental_and_faq.up,
    down: migration_20260905_093905_add_rental_and_faq.down,
    name: '20260905_093905_add_rental_and_faq',
  },
  {
    up: migration_20260906_001417_add_variants_line_analytics.up,
    down: migration_20260906_001417_add_variants_line_analytics.down,
    name: '20260906_001417_add_variants_line_analytics',
  },
  {
    up: migration_20260908_090000_add_rental_rates.up,
    down: migration_20260908_090000_add_rental_rates.down,
    name: '20260908_090000_add_rental_rates',
  },
  {
    up: migration_20260909_000000_add_branch_social.up,
    down: migration_20260909_000000_add_branch_social.down,
    name: '20260909_000000_add_branch_social',
  },
  {
    up: migration_20260909_045543_add_page_content.up,
    down: migration_20260909_045543_add_page_content.down,
    name: '20260909_045543_add_page_content'
  },
  {
    up: migration_20260909_080000_add_contact_email.up,
    down: migration_20260909_080000_add_contact_email.down,
    name: '20260909_080000_add_contact_email',
  },
  {
    up: migration_20260909_090000_add_powertrain.up,
    down: migration_20260909_090000_add_powertrain.down,
    name: '20260909_090000_add_powertrain',
  },
  {
    up: migration_20260910_200000_add_google_ads.up,
    down: migration_20260910_200000_add_google_ads.down,
    name: '20260910_200000_add_google_ads',
  },
  {
    up: migration_20260911_090000_add_finance_rates.up,
    down: migration_20260911_090000_add_finance_rates.down,
    name: '20260911_090000_add_finance_rates',
  },
  {
    up: migration_20260913_120000_add_home_popup.up,
    down: migration_20260913_120000_add_home_popup.down,
    name: '20260913_120000_add_home_popup',
  },
  {
    up: migration_20260914_120000_add_hero_slides.up,
    down: migration_20260914_120000_add_hero_slides.down,
    name: '20260914_120000_add_hero_slides',
  },
  {
    up: migration_20260923_120000_add_reviews.up,
    down: migration_20260923_120000_add_reviews.down,
    name: '20260923_120000_add_reviews',
  },
  {
    up: migration_20260928_010000_add_model_colors.up,
    down: migration_20260928_010000_add_model_colors.down,
    name: '20260928_010000_add_model_colors',
  },
  {
    up: migration_20261001_120000_add_news_promo_ends_at.up,
    down: migration_20261001_120000_add_news_promo_ends_at.down,
    name: '20261001_120000_add_news_promo_ends_at',
  },
  {
    up: migration_20261119_120000_add_smart_issues.up,
    down: migration_20261119_120000_add_smart_issues.down,
    name: '20261119_120000_add_smart_issues',
  },
  {
    up: migration_20261119_130000_add_smart_issue_position.up,
    down: migration_20261119_130000_add_smart_issue_position.down,
    name: '20261119_130000_add_smart_issue_position',
  },
  {
    up: migration_20261217_120000_add_branch_visit_info.up,
    down: migration_20261217_120000_add_branch_visit_info.down,
    name: '20261217_120000_add_branch_visit_info',
  },
  {
    up: migration_20261217_130000_news_versions_sources.up,
    down: migration_20261217_130000_news_versions_sources.down,
    name: '20261217_130000_news_versions_sources',
  },
  {
    up: migration_20261217_140000_admin_totp.up,
    down: migration_20261217_140000_admin_totp.down,
    name: '20261217_140000_admin_totp',
  },
  {
    up: migration_20261217_160000_mcp_api_keys.up,
    down: migration_20261217_160000_mcp_api_keys.down,
    name: '20261217_160000_mcp_api_keys',
  },
];
