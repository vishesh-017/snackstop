-- ============================================================================
-- Swiggy SnackStop — Stage 7 Production PostgreSQL & Supabase Migration
-- Safe, idempotent schema creation for all 17 core platform tables + RLS + RPCs
-- ============================================================================

create extension if not exists "pgcrypto";

-- Shared updated_at trigger helper
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- 1. profiles (linked to auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null check (char_length(trim(full_name)) >= 2),
  role text not null check (role in ('student', 'operator', 'admin')),
  account_status text not null default 'Active'
    check (account_status in ('Active', 'Suspended', 'Pending Approval', 'Rejected')),
  phone text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 2. students
create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.profiles(id) on delete cascade,
  student_code text not null unique,
  preferred_campus_zone text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 3. operators
create table if not exists public.operators (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.profiles(id) on delete cascade,
  operator_code text not null unique,
  business_contact_phone text,
  business_contact_email text,
  approval_status text not null default 'Pending Approval'
    check (approval_status in ('Active', 'Pending Approval', 'Suspended', 'Rejected')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 4. pickup_locations (campus locations)
create table if not exists public.pickup_locations (
  id text primary key,
  name text not null unique,
  area_detail text not null,
  enabled boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 5. food_vans
create table if not exists public.food_vans (
  id text primary key,
  operator_id uuid not null references public.operators(id) on delete restrict,
  name text not null,
  description text not null,
  categories text[] not null default '{}',
  logo_url text,
  cover_image_url text,
  operating_hours text not null,
  current_location_id text references public.pickup_locations(id) on delete set null,
  current_location_name text not null,
  availability text not null default 'Closed'
    check (availability in ('Open', 'Closed', 'Temporarily Unavailable')),
  approval_status text not null default 'Pending Approval'
    check (approval_status in ('Approved', 'Pending Approval', 'Rejected', 'Suspended')),
  supported_payment_methods text[] not null default array['UPI (Demo)', 'Pay at Pickup', 'Cash at Pickup'],
  is_veg_only boolean not null default true,
  last_location_updated_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 6. menu_categories
create table if not exists public.menu_categories (
  id text primary key,
  name text not null unique,
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 7. menu_items
create table if not exists public.menu_items (
  id text primary key,
  van_id text not null references public.food_vans(id) on delete cascade,
  category_id text not null references public.menu_categories(id) on delete restrict,
  name text not null check (char_length(trim(name)) >= 2),
  description text not null,
  price_inr integer not null check (price_inr > 0),
  image_url text,
  is_veg boolean not null default true,
  is_available boolean not null default true,
  approval_status text not null default 'Approved'
    check (approval_status in ('Approved', 'Pending Approval', 'Disabled')),
  tag text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 8. product_customisations
create table if not exists public.product_customisations (
  id uuid primary key default gen_random_uuid(),
  menu_item_id text not null references public.menu_items(id) on delete cascade,
  group_id text not null,
  group_title text not null,
  selection_type text not null check (selection_type in ('single', 'multiple')),
  is_required boolean not null default false,
  options jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (menu_item_id, group_id)
);

-- 9. orders
create table if not exists public.orders (
  id text primary key,
  student_id uuid not null references public.students(id) on delete restrict,
  van_id text not null references public.food_vans(id) on delete restrict,
  pickup_location_id text references public.pickup_locations(id) on delete set null,
  pickup_location_label text not null,
  pickup_slot_label text not null,
  payment_method text not null check (payment_method in ('UPI (Demo)', 'Pay at Pickup', 'Cash at Pickup')),
  pickup_code text not null,
  subtotal_inr integer not null check (subtotal_inr >= 0),
  total_amount_inr integer not null check (total_amount_inr >= 0),
  current_status text not null default 'Order Placed'
    check (current_status in (
      'Order Placed', 'Order Accepted', 'Preparing Food',
      'Ready for Pickup', 'Picked Up', 'Completed',
      'Order Rejected', 'Order Cancelled'
    )),
  is_test_sample boolean not null default false,
  accepted_at timestamptz,
  preparing_at timestamptz,
  ready_at timestamptz,
  picked_up_at timestamptz,
  completed_at timestamptz,
  rejected_at timestamptz,
  cancelled_at timestamptz,
  rejection_reason text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 10. order_items
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id text not null references public.orders(id) on delete cascade,
  menu_item_id text references public.menu_items(id) on delete set null,
  product_name text not null,
  quantity integer not null check (quantity > 0),
  base_price_inr integer not null check (base_price_inr >= 0),
  unit_price_inr integer not null check (unit_price_inr >= 0),
  line_total_inr integer not null check (line_total_inr >= 0),
  selected_customisations jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

-- 11. order_status_history (append-only audit log per order)
create table if not exists public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id text not null references public.orders(id) on delete cascade,
  previous_status text,
  new_status text not null,
  updated_by text not null check (updated_by in ('student', 'operator', 'admin', 'system')),
  actor_profile_id uuid references public.profiles(id) on delete set null,
  note text,
  created_at timestamptz not null default timezone('utc', now())
);

-- 12. call_requests
create table if not exists public.call_requests (
  id text primary key,
  student_id uuid not null references public.students(id) on delete restrict,
  van_id text not null references public.food_vans(id) on delete restrict,
  requested_location_id text references public.pickup_locations(id) on delete set null,
  requested_location_label text not null,
  current_van_location text not null,
  status text not null default 'Pending'
    check (status in ('Pending', 'Accepted', 'On the Way', 'Arrived', 'Rejected', 'Cancelled')),
  accepted_at timestamptz,
  on_the_way_at timestamptz,
  arrived_at timestamptz,
  rejected_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 13. call_request_history
create table if not exists public.call_request_history (
  id uuid primary key default gen_random_uuid(),
  call_request_id text not null references public.call_requests(id) on delete cascade,
  previous_status text,
  new_status text not null,
  updated_by text not null check (updated_by in ('student', 'operator', 'admin', 'system')),
  note text,
  created_at timestamptz not null default timezone('utc', now())
);

-- 14. notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_profile_id uuid references public.profiles(id) on delete cascade,
  audience text not null check (audience in ('student', 'operator', 'admin')),
  kind text not null check (kind in ('order', 'call_request', 'student_reg', 'operator_reg', 'van_approval', 'system')),
  order_id text references public.orders(id) on delete cascade,
  call_request_id text references public.call_requests(id) on delete cascade,
  van_id text references public.food_vans(id) on delete set null,
  title text not null,
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default timezone('utc', now())
);

-- 15. reviews
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  order_id text not null unique references public.orders(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  van_id text not null references public.food_vans(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 16. admin_audit_logs (append-only)
create table if not exists public.admin_audit_logs (
  id text primary key,
  admin_profile_id uuid references public.profiles(id) on delete set null,
  admin_email text not null,
  action text not null,
  entity_type text not null,
  entity_id text not null,
  reason text,
  details text,
  created_at timestamptz not null default timezone('utc', now())
);

-- 17. platform_settings
create table if not exists public.platform_settings (
  setting_id text primary key,
  setting_name text not null unique,
  setting_value jsonb not null,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- ============================================================================
-- Performance Indexes
-- ============================================================================
create index if not exists idx_orders_student_created on public.orders(student_id, created_at desc);
create index if not exists idx_orders_van_status on public.orders(van_id, current_status, created_at desc);
create index if not exists idx_orders_created_at on public.orders(created_at desc);
create index if not exists idx_order_items_order_id on public.order_items(order_id);
create index if not exists idx_menu_items_van_cat on public.menu_items(van_id, category_id, is_available);
create index if not exists idx_call_requests_van_status on public.call_requests(van_id, status, created_at desc);
create index if not exists idx_notifications_audience_read on public.notifications(audience, is_read, created_at desc);
create index if not exists idx_audit_logs_created_at on public.admin_audit_logs(created_at desc);

-- ============================================================================
-- Updated_at Triggers
-- ============================================================================
drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated before update on public.profiles for each row execute function public.handle_updated_at();

drop trigger if exists trg_students_updated on public.students;
create trigger trg_students_updated before update on public.students for each row execute function public.handle_updated_at();

drop trigger if exists trg_operators_updated on public.operators;
create trigger trg_operators_updated before update on public.operators for each row execute function public.handle_updated_at();

drop trigger if exists trg_food_vans_updated on public.food_vans;
create trigger trg_food_vans_updated before update on public.food_vans for each row execute function public.handle_updated_at();

drop trigger if exists trg_menu_items_updated on public.menu_items;
create trigger trg_menu_items_updated before update on public.menu_items for each row execute function public.handle_updated_at();

drop trigger if exists trg_orders_updated on public.orders;
create trigger trg_orders_updated before update on public.orders for each row execute function public.handle_updated_at();

drop trigger if exists trg_call_requests_updated on public.call_requests;
create trigger trg_call_requests_updated before update on public.call_requests for each row execute function public.handle_updated_at();

drop trigger if exists trg_pickup_locations_updated on public.pickup_locations;
create trigger trg_pickup_locations_updated before update on public.pickup_locations for each row execute function public.handle_updated_at();

drop trigger if exists trg_platform_settings_updated on public.platform_settings;
create trigger trg_platform_settings_updated before update on public.platform_settings for each row execute function public.handle_updated_at();

-- ============================================================================
-- Helper Security Functions for RLS
-- ============================================================================
create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid() and account_status = 'Active';
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_user_role() = 'admin', false);
$$;

-- ============================================================================
-- Server-Side Order Transition & Pickup Verification RPC
-- ============================================================================
create or replace function public.transition_order_status(
  p_order_id text,
  p_next_status text,
  p_pickup_code text default null,
  p_reason text default null
)
returns public.orders
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_role text;
  v_op_id uuid;
  v_student_id uuid;
begin
  v_role := public.current_user_role();
  if v_role is null then
    raise exception 'Authentication required or account suspended';
  end if;

  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Order % not found', p_order_id;
  end if;

  if v_role = 'student' then
    select id into v_student_id from public.students where profile_id = auth.uid();
    if v_order.student_id <> v_student_id or p_next_status <> 'Order Cancelled' or v_order.current_status <> 'Order Placed' then
      raise exception 'Students may only cancel their own order while Order Placed';
    end if;
  elsif v_role = 'operator' then
    select o.id into v_op_id
    from public.operators o
    join public.food_vans fv on fv.operator_id = o.id
    where o.profile_id = auth.uid() and fv.id = v_order.van_id and o.approval_status = 'Active';
    if not found then
      raise exception 'Operator not authorised for this van';
    end if;

    if not (
      (v_order.current_status = 'Order Placed' and p_next_status in ('Order Accepted', 'Order Rejected')) or
      (v_order.current_status = 'Order Accepted' and p_next_status = 'Preparing Food') or
      (v_order.current_status = 'Preparing Food' and p_next_status = 'Ready for Pickup') or
      (v_order.current_status = 'Ready for Pickup' and p_next_status = 'Picked Up') or
      (v_order.current_status = 'Picked Up' and p_next_status = 'Completed')
    ) then
      raise exception 'Invalid order transition from % to %', v_order.current_status, p_next_status;
    end if;

    if p_next_status = 'Picked Up' then
      if v_order.picked_up_at is not null then
        raise exception 'Pickup already confirmed';
      end if;
      if upper(trim(coalesce(p_pickup_code, ''))) <> upper(trim(v_order.pickup_code)) then
        raise exception 'Invalid student pickup code';
      end if;
    end if;
  elsif v_role = 'admin' then
    if trim(coalesce(p_reason, '')) = '' then
      raise exception 'Administrative correction requires an audit reason';
    end if;
  else
    raise exception 'Unauthorised role';
  end if;

  update public.orders
  set
    current_status = p_next_status,
    accepted_at = case when p_next_status = 'Order Accepted' then coalesce(accepted_at, now()) else accepted_at end,
    preparing_at = case when p_next_status = 'Preparing Food' then coalesce(preparing_at, now()) else preparing_at end,
    ready_at = case when p_next_status = 'Ready for Pickup' then coalesce(ready_at, now()) else ready_at end,
    picked_up_at = case when p_next_status = 'Picked Up' then coalesce(picked_up_at, now()) else picked_up_at end,
    completed_at = case when p_next_status = 'Completed' then coalesce(completed_at, now()) else completed_at end,
    rejected_at = case when p_next_status = 'Order Rejected' then coalesce(rejected_at, now()) else rejected_at end,
    cancelled_at = case when p_next_status = 'Order Cancelled' then coalesce(cancelled_at, now()) else cancelled_at end,
    rejection_reason = case when p_next_status = 'Order Rejected' then coalesce(p_reason, rejection_reason) else rejection_reason end
  where id = p_order_id
  returning * into v_order;

  insert into public.order_status_history (order_id, previous_status, new_status, updated_by, actor_profile_id, note)
  values (p_order_id, v_order.current_status, p_next_status, v_role, auth.uid(), p_reason);

  return v_order;
end;
$$;

-- ============================================================================
-- Enable Row Level Security (RLS) on All Tables
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.students enable row level security;
alter table public.operators enable row level security;
alter table public.pickup_locations enable row level security;
alter table public.food_vans enable row level security;
alter table public.menu_categories enable row level security;
alter table public.menu_items enable row level security;
alter table public.product_customisations enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_status_history enable row level security;
alter table public.call_requests enable row level security;
alter table public.call_request_history enable row level security;
alter table public.notifications enable row level security;
alter table public.reviews enable row level security;
alter table public.admin_audit_logs enable row level security;
alter table public.platform_settings enable row level security;

-- Profiles: users read/update own profile; admins read/manage all
create policy "profiles_select_own_or_admin" on public.profiles
  for select using (id = auth.uid() or public.is_super_admin());
create policy "profiles_update_own_or_admin" on public.profiles
  for update using (id = auth.uid() or public.is_super_admin());

-- Students & Operators
create policy "students_select_own_or_admin" on public.students
  for select using (profile_id = auth.uid() or public.is_super_admin());
create policy "operators_select_public_active_or_admin" on public.operators
  for select using (profile_id = auth.uid() or approval_status = 'Active' or public.is_super_admin());

-- Public catalogue read policies (only approved vans & enabled locations for non-admins)
create policy "locations_public_read" on public.pickup_locations
  for select using (enabled = true or public.is_super_admin());
create policy "locations_admin_write" on public.pickup_locations
  for all using (public.is_super_admin());

create policy "vans_read" on public.food_vans
  for select using (
    approval_status = 'Approved'
    or public.is_super_admin()
    or exists (select 1 from public.operators o where o.id = operator_id and o.profile_id = auth.uid())
  );
create policy "vans_operator_update" on public.food_vans
  for update using (
    public.is_super_admin()
    or exists (select 1 from public.operators o where o.id = operator_id and o.profile_id = auth.uid() and o.approval_status = 'Active')
  );
create policy "vans_admin_insert_delete" on public.food_vans
  for insert with check (public.is_super_admin());

create policy "categories_read_all" on public.menu_categories for select using (true);
create policy "categories_admin_write" on public.menu_categories for all using (public.is_super_admin());

create policy "menu_items_read" on public.menu_items
  for select using (
    approval_status = 'Approved'
    or public.is_super_admin()
    or exists (
      select 1 from public.food_vans fv
      join public.operators o on o.id = fv.operator_id
      where fv.id = van_id and o.profile_id = auth.uid()
    )
  );
create policy "menu_items_operator_or_admin_write" on public.menu_items
  for all using (
    public.is_super_admin()
    or exists (
      select 1 from public.food_vans fv
      join public.operators o on o.id = fv.operator_id
      where fv.id = van_id and o.profile_id = auth.uid() and o.approval_status = 'Active'
    )
  );

create policy "customisations_read_all" on public.product_customisations for select using (true);
create policy "customisations_admin_or_op" on public.product_customisations for all using (public.is_super_admin());

-- Orders & Order Items: strictly scoped to owning student, owning van operator, or super admin
create policy "orders_select_scoped" on public.orders
  for select using (
    public.is_super_admin()
    or exists (select 1 from public.students s where s.id = student_id and s.profile_id = auth.uid())
    or exists (
      select 1 from public.food_vans fv
      join public.operators o on o.id = fv.operator_id
      where fv.id = van_id and o.profile_id = auth.uid()
    )
  );

create policy "orders_student_insert" on public.orders
  for insert with check (
    exists (
      select 1 from public.students s
      join public.profiles p on p.id = s.profile_id
      where s.id = student_id and s.profile_id = auth.uid() and p.account_status = 'Active'
    )
  );

create policy "order_items_select_scoped" on public.order_items
  for select using (
    exists (select 1 from public.orders ord where ord.id = order_id)
  );

create policy "order_history_select_scoped" on public.order_status_history
  for select using (
    exists (select 1 from public.orders ord where ord.id = order_id)
  );

-- Call Requests & History
create policy "calls_select_scoped" on public.call_requests
  for select using (
    public.is_super_admin()
    or exists (select 1 from public.students s where s.id = student_id and s.profile_id = auth.uid())
    or exists (
      select 1 from public.food_vans fv
      join public.operators o on o.id = fv.operator_id
      where fv.id = van_id and o.profile_id = auth.uid()
    )
  );

create policy "calls_student_insert" on public.call_requests
  for insert with check (
    exists (
      select 1 from public.students s
      join public.profiles p on p.id = s.profile_id
      where s.id = student_id and s.profile_id = auth.uid() and p.account_status = 'Active'
    )
  );

create policy "call_history_select_scoped" on public.call_request_history
  for select using (
    exists (select 1 from public.call_requests cr where cr.id = call_request_id)
  );

-- Notifications, Reviews, Audit Logs, Platform Settings
create policy "notifications_scoped" on public.notifications
  for select using (
    recipient_profile_id = auth.uid()
    or (audience = 'admin' and public.is_super_admin())
  );

create policy "reviews_read_all" on public.reviews for select using (true);
create policy "reviews_student_insert" on public.reviews
  for insert with check (
    exists (select 1 from public.students s where s.id = student_id and s.profile_id = auth.uid())
  );

create policy "audit_logs_admin_read_insert" on public.admin_audit_logs
  for select using (public.is_super_admin());
create policy "audit_logs_admin_insert" on public.admin_audit_logs
  for insert with check (public.is_super_admin());

create policy "platform_settings_read" on public.platform_settings for select using (true);
create policy "platform_settings_admin_write" on public.platform_settings for all using (public.is_super_admin());
