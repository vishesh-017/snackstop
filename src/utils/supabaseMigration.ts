import type {
  CallRequest,
  ManagedCampusLocation,
  Order,
  PlatformConfig,
  Product,
  User,
  Van,
} from '../types/snackstop';

export interface SnackStopExportBundle {
  exportedAt: string;
  schemaVersion: string;
  sourceMode: 'local-demo';
  counts: {
    users: number;
    locations: number;
    vans: number;
    products: number;
    orders: number;
    callRequests: number;
  };
  data: {
    users: User[];
    campusLocations: ManagedCampusLocation[];
    vans: Van[];
    products: Product[];
    orders: Order[];
    callRequests: CallRequest[];
    platformConfig: PlatformConfig;
  };
}

function sqlString(value: string | null | undefined): string {
  if (value === null || value === undefined) return 'NULL';
  return `'${String(value).replace(/'/g, "''")}'`;
}

/**
 * Packages localStorage demo state into a JSON bundle that can be inspected
 * or imported into Supabase without overwriting existing records.
 */
export function buildDemoExportBundle(params: {
  users: User[];
  campusLocations: ManagedCampusLocation[];
  vans: Van[];
  products: Product[];
  orders: Order[];
  callRequests: CallRequest[];
  platformConfig: PlatformConfig;
}): SnackStopExportBundle {
  const realOrders = params.orders.filter((o) => !o.isTestSample);
  return {
    exportedAt: new Date().toISOString(),
    schemaVersion: '202612180001_initial_snackstop_schema',
    sourceMode: 'local-demo',
    counts: {
      users: params.users.length,
      locations: params.campusLocations.length,
      vans: params.vans.length,
      products: params.products.length,
      orders: realOrders.length,
      callRequests: params.callRequests.length,
    },
    data: {
      users: params.users,
      campusLocations: params.campusLocations,
      vans: params.vans,
      products: params.products,
      orders: realOrders,
      callRequests: params.callRequests,
      platformConfig: params.platformConfig,
    },
  };
}

/**
 * Generates idempotent SQL INSERT ... ON CONFLICT DO NOTHING statements
 * for controlled migration of local demo vans, locations, and menu items.
 * Never overwrites existing rows in Supabase PostgreSQL.
 */
export function generateIdempotentMigrationSql(params: {
  campusLocations: ManagedCampusLocation[];
  vans: Van[];
  products: Product[];
}): string {
  const lines: string[] = [
    '-- Swiggy SnackStop Controlled Local-to-Supabase Migration',
    `-- Generated at ${new Date().toISOString()}`,
    'BEGIN;',
    '',
  ];

  for (const loc of params.campusLocations) {
    lines.push(
      `INSERT INTO public.pickup_locations (id, name, area_detail, enabled) VALUES (${sqlString(loc.id)}, ${sqlString(loc.name)}, ${sqlString(loc.areaDetail)}, ${loc.enabled ? 'true' : 'false'}) ON CONFLICT (id) DO NOTHING;`,
    );
  }

  lines.push('');

  for (const van of params.vans) {
    const categoriesArray =
      van.categories && van.categories.length > 0
        ? `ARRAY[${van.categories.map((c) => sqlString(c)).join(', ')}]::text[]`
        : "ARRAY['Snacks']::text[]";
    lines.push(
      `INSERT INTO public.food_vans (van_id, name, category, categories, description, logo_url, cover_image_url, contact_phone, contact_email, operating_hours, current_location, pickup_location_id, availability, approval_status) VALUES (${sqlString(van.id)}, ${sqlString(van.name)}, ${sqlString(van.category)}, ${categoriesArray}, ${sqlString(van.description)}, ${sqlString(van.logo)}, ${sqlString(van.coverImage)}, ${sqlString(van.contactDetails?.phone ?? '')}, ${sqlString(van.contactDetails?.email ?? '')}, ${sqlString(van.operatingHours)}, ${sqlString(van.currentLocation)}, ${sqlString(van.pickupLocationId)}, ${sqlString(van.availability)}, ${sqlString(van.approvalStatus)}) ON CONFLICT (van_id) DO NOTHING;`,
    );
  }

  lines.push('');

  for (const item of params.products) {
    lines.push(
      `INSERT INTO public.menu_items (product_id, van_id, category, name, description, price_inr, image_url, is_veg, is_available) VALUES (${sqlString(item.id)}, ${sqlString(item.vanId)}, ${sqlString(item.category)}, ${sqlString(item.name)}, ${sqlString(item.description)}, ${Math.round(item.price)}, ${sqlString(item.image)}, ${item.isVeg ? 'true' : 'false'}, ${item.isAvailable !== false ? 'true' : 'false'}) ON CONFLICT (product_id) DO NOTHING;`,
    );
  }

  lines.push('', 'COMMIT;', '');
  return lines.join('\n');
}
