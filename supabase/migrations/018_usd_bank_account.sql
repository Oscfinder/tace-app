-- ============================================================================
-- 018_usd_bank_account.sql
--
-- Adds a USD domiciliary account to the foundation settings, for donors giving
-- from outside Nigeria. Four new keys in site_settings (same table, same rules as
-- the Naira bank details): usd_bank_name, usd_account_name, usd_account_number
-- and an optional swift_code. The "known keys" CHECK from migration 013 is widened
-- to allow exactly these ten keys and nothing else.
--
-- The account details below are filled in ONLY where the value is still empty, so
-- anything already entered in Admin > Settings is never overwritten. Check them in
-- Admin > Settings afterwards (especially the USD account name, which must match
-- the bank's records exactly).
--
-- SAFE TO RUN: idempotent, changes no existing value.
-- ============================================================================

alter table public.site_settings drop constraint if exists site_settings_known_keys;
alter table public.site_settings add constraint site_settings_known_keys check (
  key in ('foundation_name', 'cac_number', 'bank_name', 'bank_account_name',
          'bank_account_number', 'contact_email',
          'usd_bank_name', 'usd_account_name', 'usd_account_number', 'swift_code')
);

insert into public.site_settings (key, value) values
  ('usd_bank_name', ''),
  ('usd_account_name', ''),
  ('usd_account_number', ''),
  ('swift_code', '')
on conflict (key) do nothing;

-- Fill the account details only where nothing has been entered yet.
update public.site_settings set value = 'Stanbic IBTC'
  where key in ('bank_name', 'usd_bank_name') and value = '';
update public.site_settings set value = '0088547300'
  where key = 'bank_account_number' and value = '';
update public.site_settings set value = 'TACE Welfare Foundation'
  where key = 'usd_account_name' and value = '';
update public.site_settings set value = '0088547317'
  where key = 'usd_account_number' and value = '';
