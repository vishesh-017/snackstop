-- ============================================================================
-- Swiggy SnackStop — Controlled Demo Data Seed (Idempotent)
-- Safe to run after `202612180001_initial_snackstop_schema.sql`.
-- ============================================================================

insert into public.pickup_locations (id, name, area_detail, enabled)
values
  ('loc-main-gate', 'Nirma University Main Gate', 'SG Highway Entry Gate Bay', true),
  ('loc-hostel-area', 'Nirma University Hostel Area', 'Student Residences & Hostel Cluster Plaza', true),
  ('loc-canteen-side', 'Nirma University Canteen Side', 'Central Walkway & Lawns', true),
  ('loc-academic-block', 'Nirma University Academic Block', 'Engineering & Management Block Courtyard', true)
on conflict (id) do nothing;

insert into public.menu_categories (id, name, sort_order)
values
  ('cat-frankies', 'Frankies & Rolls', 1),
  ('cat-burgers', 'Burgers', 2),
  ('cat-sandwiches', 'Sandwiches', 3),
  ('cat-quick-bites', 'Quick Bites', 4),
  ('cat-beverages', 'Beverages', 5),
  ('cat-combos', 'Combos', 6)
on conflict (id) do nothing;

insert into public.platform_settings (setting_id, setting_name, setting_value)
values
  ('global-platform-config', 'platform_config', '{
    "platformName": "Swiggy SnackStop",
    "defaultCurrency": "INR",
    "primaryBrandColour": "#FC8019",
    "allowStudentCancellationBeforeAccept": true,
    "maxActiveCallRequestsPerVan": 1,
    "requireVanApprovalForNewVans": true,
    "maintenanceMode": false
  }'::jsonb)
on conflict (setting_id) do nothing;
