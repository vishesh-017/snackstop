import type {
  CallRequest,
  ManagedCampusLocation,
  Order,
  PrepRecommendationFeedback,
  PrepRecommendationStatus,
  Product,
  ProductCategory,
  Van,
} from '../types/snackstop';

export type TimePeriodId =
  | 'early-morning'
  | 'breakfast'
  | 'lunch'
  | 'afternoon'
  | 'evening'
  | 'other';

export interface TimePeriodBucket {
  id: TimePeriodId;
  label: string;
  windowLabel: string;
  orderCount: number;
  grossValue: number;
}

export interface IntelligenceFilters {
  dateRange?: 'all' | 'today' | 'week' | 'month';
  locationName?: string;
  vanId?: string;
  category?: string;
  includeTestSamples?: boolean;
}

export interface CleanedOrderDataset {
  validOrders: Order[];
  successfulOrders: Order[];
  operationalWorkloadOrders: Order[];
  failedOrders: Order[];
  duplicateIdsRemoved: number;
  excludedTestOrders: number;
}

export interface PeakHourAnalysis {
  totalAnalysed: number;
  periods: TimePeriodBucket[];
  hourlyVolume: { hour: number; label: string; count: number }[];
  dailyVolume: { dateKey: string; label: string; count: number; value: number }[];
  weeklyTrends: { weekLabel: string; count: number; value: number }[];
  peakPeriod: TimePeriodBucket | null;
  weekdayOrders: number;
  weekendOrders: number;
  insights: string[];
}

export interface PopularItemMetric {
  productId: string;
  productName: string;
  vanId: string;
  vanName: string;
  category: ProductCategory | string;
  unitsSold: number;
  orderAppearances: number;
  grossRevenue: number;
}

export interface CategoryDemandMetric {
  category: string;
  unitsSold: number;
  orderCount: number;
  grossRevenue: number;
  sharePercent: number;
}

export interface LocationDemandMetric {
  locationName: string;
  orderCount: number;
  grossRevenue: number;
  callRequestCount: number;
  popularCategory: string;
  peakPeriodLabel: string;
  periodCounts: Record<TimePeriodId, number>;
}

export type ForecastConfidence = 'Insufficient Data' | 'Low' | 'Medium' | 'High';

export interface ItemDemandForecast {
  productId: string;
  productName: string;
  vanId: string;
  vanName: string;
  category: string;
  forecastPeriod: string;
  predictedQuantity: number | null;
  historicalTotalUnits: number;
  historicalDailyAvg: number;
  exponentialSmoothedAvg: number;
  dayOfWeekAvg: number;
  confidence: ForecastConfidence;
  insufficientData: boolean;
  reason: string;
}

export interface PreparationRecommendation {
  recommendationId: string;
  vanId: string;
  productId: string;
  productName: string;
  suggestedQuantity: number;
  expectedDemand: number;
  reason: string;
  confidence: ForecastConfidence;
  feedbackStatus: PrepRecommendationStatus;
}

export interface VanInsightReport {
  vanId: string;
  vanName: string;
  totalOrders: number;
  successfulOrders: number;
  failedOrders: number;
  averageOrdersPerDay: number;
  averageOrderValue: number;
  popularCategories: CategoryDemandMetric[];
  bestItems: PopularItemMetric[];
  peakOperatingPeriod: string;
  rejectionRate: number;
  cancellationRate: number;
  suggestions: string[];
}

export interface StudentRecommendationSet {
  hasRecordedOrderHistory: boolean;
  popularAroundCampus: Product[];
  trendingCombos: Product[];
  quickBitesForBreak: Product[];
  availableVans: Van[];
  byCategory: (category: string) => Product[];
}

export interface OperationalTimingMetrics {
  avgAcceptMinutes: number | null;
  avgPrepMinutes: number | null;
  avgPickupWaitMinutes: number | null;
  avgCallResponseMinutes: number | null;
  measuredOrderCount: number;
  measuredCallCount: number;
}

const TIME_PERIOD_DEFS: {
  id: TimePeriodId;
  label: string;
  windowLabel: string;
  startHour: number;
  endHour: number;
}[] = [
  { id: 'early-morning', label: 'Early Morning', windowLabel: '7 AM–9 AM', startHour: 7, endHour: 9 },
  { id: 'breakfast', label: 'Breakfast', windowLabel: '9 AM–11 AM', startHour: 9, endHour: 11 },
  { id: 'lunch', label: 'Lunch', windowLabel: '11 AM–2 PM', startHour: 11, endHour: 14 },
  { id: 'afternoon', label: 'Afternoon', windowLabel: '2 PM–5 PM', startHour: 14, endHour: 17 },
  { id: 'evening', label: 'Evening', windowLabel: '5 PM–8 PM', startHour: 17, endHour: 20 },
];

export function classifyTimePeriod(iso: string): TimePeriodId {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'other';
  const hour = d.getHours();
  for (const def of TIME_PERIOD_DEFS) {
    if (hour >= def.startHour && hour < def.endHour) {
      return def.id;
    }
  }
  return 'other';
}

function isOrderInRange(
  iso: string,
  range: IntelligenceFilters['dateRange'] = 'all'
): boolean {
  if (!range || range === 'all') return true;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return false;
  const now = new Date();
  if (range === 'today') {
    return (
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate()
    );
  }
  if (range === 'week') {
    const start = new Date(now);
    start.setDate(now.getDate() - 7);
    start.setHours(0, 0, 0, 0);
    return d >= start;
  }
  if (range === 'month') {
    return (
      d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()
    );
  }
  return true;
}

/**
 * Deduplicate orders by orderId, separate test samples unless explicitly enabled,
 * and partition statuses into Successful, Operational Workload, and Failed demand.
 */
export function cleanAndFilterOrders(
  orders: Order[],
  products: Product[],
  filters: IntelligenceFilters = {}
): CleanedOrderDataset {
  const seen = new Set<string>();
  let duplicateIdsRemoved = 0;
  let excludedTestOrders = 0;

  const productCategoryById = new Map<string, string>();
  for (const p of products) {
    productCategoryById.set(p.id, p.category);
  }

  const deduped: Order[] = [];
  for (const ord of orders) {
    const key = ord.orderId || ord.id;
    if (!key) continue;
    if (seen.has(key)) {
      duplicateIdsRemoved += 1;
      continue;
    }
    seen.add(key);

    if (ord.isTestSample && !filters.includeTestSamples) {
      excludedTestOrders += 1;
      continue;
    }
    if (!ord.createdAt || Number.isNaN(new Date(ord.createdAt).getTime())) {
      continue;
    }
    if (!isOrderInRange(ord.createdAt, filters.dateRange)) continue;
    if (filters.vanId && filters.vanId !== 'all' && ord.vanId !== filters.vanId) {
      continue;
    }
    if (
      filters.locationName &&
      filters.locationName !== 'all' &&
      ord.pickupLocation?.label !== filters.locationName
    ) {
      continue;
    }
    if (filters.category && filters.category !== 'all') {
      const hasCat = ord.items.some(
        (i) => productCategoryById.get(i.productId) === filters.category
      );
      if (!hasCat) continue;
    }

    deduped.push(ord);
  }

  const failedOrders = deduped.filter(
    (o) =>
      o.currentStatus === 'Order Rejected' ||
      o.currentStatus === 'Order Cancelled'
  );

  const validOrders = deduped.filter(
    (o) =>
      o.currentStatus !== 'Order Rejected' &&
      o.currentStatus !== 'Order Cancelled'
  );

  const successfulOrders = validOrders.filter(
    (o) => o.currentStatus === 'Completed' || o.currentStatus === 'Picked Up'
  );

  const operationalWorkloadOrders = validOrders.filter(
    (o) =>
      o.currentStatus === 'Order Placed' ||
      o.currentStatus === 'Order Accepted' ||
      o.currentStatus === 'Preparing Food' ||
      o.currentStatus === 'Ready for Pickup'
  );

  return {
    validOrders,
    successfulOrders,
    operationalWorkloadOrders,
    failedOrders,
    duplicateIdsRemoved,
    excludedTestOrders,
  };
}

export function calculatePeakHours(
  orders: Order[],
  products: Product[],
  filters: IntelligenceFilters = {}
): PeakHourAnalysis {
  const { validOrders } = cleanAndFilterOrders(orders, products, filters);

  const periods: TimePeriodBucket[] = TIME_PERIOD_DEFS.map((d) => ({
    id: d.id,
    label: d.label,
    windowLabel: d.windowLabel,
    orderCount: 0,
    grossValue: 0,
  }));
  const otherBucket: TimePeriodBucket = {
    id: 'other',
    label: 'Late / Off-Peak',
    windowLabel: '8 PM–7 AM',
    orderCount: 0,
    grossValue: 0,
  };

  const hourlyMap = new Map<number, number>();
  for (let h = 7; h <= 22; h++) hourlyMap.set(h, 0);

  const dailyMap = new Map<string, { count: number; value: number }>();
  const weeklyMap = new Map<string, { count: number; value: number }>();

  let weekdayOrders = 0;
  let weekendOrders = 0;

  for (const ord of validOrders) {
    const dt = new Date(ord.createdAt);
    const periodId = classifyTimePeriod(ord.createdAt);
    const bucket = periods.find((p) => p.id === periodId) ?? otherBucket;
    bucket.orderCount += 1;
    bucket.grossValue += ord.totalAmount;

    const hr = dt.getHours();
    if (hourlyMap.has(hr)) {
      hourlyMap.set(hr, (hourlyMap.get(hr) ?? 0) + 1);
    }

    const dayKey = dt.toISOString().slice(0, 10);
    const prevDay = dailyMap.get(dayKey) ?? { count: 0, value: 0 };
    prevDay.count += 1;
    prevDay.value += ord.totalAmount;
    dailyMap.set(dayKey, prevDay);

    const dow = dt.getDay();
    if (dow === 0 || dow === 6) weekendOrders += 1;
    else weekdayOrders += 1;

    // Week bucket (Monday-start label)
    const weekStart = new Date(dt);
    const diff = (dow + 6) % 7;
    weekStart.setDate(dt.getDate() - diff);
    const weekKey = weekStart.toISOString().slice(0, 10);
    const prevWeek = weeklyMap.get(weekKey) ?? { count: 0, value: 0 };
    prevWeek.count += 1;
    prevWeek.value += ord.totalAmount;
    weeklyMap.set(weekKey, prevWeek);
  }

  const allBuckets =
    otherBucket.orderCount > 0 ? [...periods, otherBucket] : periods;

  const sortedByOrders = [...allBuckets].sort(
    (a, b) => b.orderCount - a.orderCount
  );
  const peakPeriod =
    sortedByOrders[0] && sortedByOrders[0].orderCount > 0
      ? sortedByOrders[0]
      : null;

  const hourlyVolume = Array.from(hourlyMap.entries()).map(([hour, count]) => {
    const suffix = hour >= 12 ? 'PM' : 'AM';
    const h12 = hour % 12 === 0 ? 12 : hour % 12;
    return { hour, label: `${h12} ${suffix}`, count };
  });

  const dailyVolume = Array.from(dailyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-10)
    .map(([dateKey, d]) => ({
      dateKey,
      label: new Date(`${dateKey}T12:00:00`).toLocaleDateString([], {
        day: 'numeric',
        month: 'short',
      }),
      count: d.count,
      value: d.value,
    }));

  const weeklyTrends = Array.from(weeklyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-6)
    .map(([weekKey, w]) => ({
      weekLabel: `Wk ${new Date(`${weekKey}T12:00:00`).toLocaleDateString([], {
        day: 'numeric',
        month: 'short',
      })}`,
      count: w.count,
      value: w.value,
    }));

  const insights: string[] = [];
  if (validOrders.length === 0) {
    insights.push(
      'No completed or active orders available in the selected filter yet.'
    );
  } else {
    if (peakPeriod) {
      insights.push(
        `Demand is highest during the ${peakPeriod.label.toLowerCase()} period (${peakPeriod.windowLabel}, ${peakPeriod.orderCount} orders).`
      );
    }
    const lunch = periods.find((p) => p.id === 'lunch');
    const afternoon = periods.find((p) => p.id === 'afternoon');
    if (afternoon && lunch && afternoon.orderCount > lunch.orderCount) {
      insights.push(
        `Food van orders increase during afternoon breaks (${afternoon.orderCount} orders).`
      );
    }
    if (weekdayOrders > 0 && weekendOrders > 0) {
      if (weekdayOrders >= weekendOrders * 2) {
        insights.push(
          `Campus ordering is strongly weekday-driven (${weekdayOrders} weekday vs ${weekendOrders} weekend orders).`
        );
      } else if (weekendOrders > weekdayOrders) {
        insights.push(
          `Weekend campus demand (${weekendOrders} orders) currently exceeds weekday volume (${weekdayOrders} orders).`
        );
      }
    }
  }

  return {
    totalAnalysed: validOrders.length,
    periods: allBuckets,
    hourlyVolume,
    dailyVolume,
    weeklyTrends,
    peakPeriod,
    weekdayOrders,
    weekendOrders,
    insights,
  };
}

export function calculatePopularItems(
  orders: Order[],
  products: Product[],
  filters: IntelligenceFilters = {}
): PopularItemMetric[] {
  const { validOrders } = cleanAndFilterOrders(orders, products, filters);
  const productMeta = new Map(products.map((p) => [p.id, p]));
  const map = new Map<string, PopularItemMetric>();

  for (const ord of validOrders) {
    const seenInOrder = new Set<string>();
    for (const item of ord.items) {
      const meta = productMeta.get(item.productId);
      const itemCategory = meta?.category ?? 'Other';
      if (
        filters.category &&
        filters.category !== 'all' &&
        itemCategory !== filters.category
      ) {
        continue;
      }
      const key = `${item.vanId}::${item.productName.toLowerCase()}`;
      const existing = map.get(key) ?? {
        productId: item.productId,
        productName: item.productName,
        vanId: item.vanId,
        vanName: item.vanName,
        category: itemCategory,
        unitsSold: 0,
        orderAppearances: 0,
        grossRevenue: 0,
      };
      existing.unitsSold += item.quantity;
      existing.grossRevenue += item.lineTotal;
      if (!seenInOrder.has(key)) {
        existing.orderAppearances += 1;
        seenInOrder.add(key);
      }
      map.set(key, existing);
    }
  }

  return Array.from(map.values()).sort((a, b) => b.unitsSold - a.unitsSold);
}

export function calculateCategoryDemand(
  orders: Order[],
  products: Product[],
  filters: IntelligenceFilters = {}
): CategoryDemandMetric[] {
  const items = calculatePopularItems(orders, products, filters);
  const catMap = new Map<
    string,
    { unitsSold: number; orderCount: number; grossRevenue: number }
  >();

  let totalUnits = 0;
  for (const item of items) {
    totalUnits += item.unitsSold;
    const prev = catMap.get(item.category) ?? {
      unitsSold: 0,
      orderCount: 0,
      grossRevenue: 0,
    };
    prev.unitsSold += item.unitsSold;
    prev.orderCount += item.orderAppearances;
    prev.grossRevenue += item.grossRevenue;
    catMap.set(item.category, prev);
  }

  return Array.from(catMap.entries())
    .map(([category, val]) => ({
      category,
      unitsSold: val.unitsSold,
      orderCount: val.orderCount,
      grossRevenue: val.grossRevenue,
      sharePercent:
        totalUnits > 0 ? Math.round((val.unitsSold / totalUnits) * 100) : 0,
    }))
    .sort((a, b) => b.unitsSold - a.unitsSold);
}

export function calculateLocationDemand(
  orders: Order[],
  callRequests: CallRequest[],
  managedLocations: ManagedCampusLocation[],
  products: Product[],
  filters: IntelligenceFilters = {}
): {
  locations: LocationDemandMetric[];
  insights: string[];
} {
  const { validOrders } = cleanAndFilterOrders(orders, products, {
    ...filters,
    locationName: undefined,
  });
  const productMeta = new Map(products.map((p) => [p.id, p]));

  const locationNames = new Set<string>(managedLocations.map((l) => l.name));
  for (const o of validOrders) {
    if (o.pickupLocation?.label) locationNames.add(o.pickupLocation.label);
  }
  for (const r of callRequests) {
    if (r.requestedLocation) locationNames.add(r.requestedLocation);
  }

  const metrics: LocationDemandMetric[] = [];

  for (const locName of locationNames) {
    if (
      filters.locationName &&
      filters.locationName !== 'all' &&
      locName !== filters.locationName
    ) {
      continue;
    }

    const locOrders = validOrders.filter(
      (o) => o.pickupLocation?.label === locName
    );
    const locCalls = callRequests.filter(
      (r) =>
        r.requestedLocation === locName &&
        (!filters.vanId || filters.vanId === 'all' || r.vanId === filters.vanId)
    );

    const periodCounts: Record<TimePeriodId, number> = {
      'early-morning': 0,
      breakfast: 0,
      lunch: 0,
      afternoon: 0,
      evening: 0,
      other: 0,
    };
    const catCounts = new Map<string, number>();

    let grossRevenue = 0;
    for (const ord of locOrders) {
      grossRevenue += ord.totalAmount;
      periodCounts[classifyTimePeriod(ord.createdAt)] += 1;
      for (const item of ord.items) {
        const cat = productMeta.get(item.productId)?.category ?? 'Snacks';
        catCounts.set(cat, (catCounts.get(cat) ?? 0) + item.quantity);
      }
    }

    const topCat = Array.from(catCounts.entries()).sort(
      (a, b) => b[1] - a[1]
    )[0]?.[0];

    const topPeriodEntry = (
      Object.entries(periodCounts) as [TimePeriodId, number][]
    ).sort((a, b) => b[1] - a[1])[0];

    const topPeriodDef = TIME_PERIOD_DEFS.find(
      (d) => d.id === topPeriodEntry?.[0]
    );

    metrics.push({
      locationName: locName,
      orderCount: locOrders.length,
      grossRevenue,
      callRequestCount: locCalls.length,
      popularCategory: topCat ?? 'No orders yet',
      peakPeriodLabel:
        topPeriodEntry && topPeriodEntry[1] > 0
          ? topPeriodDef?.label ?? 'Off-Peak'
          : 'No data',
      periodCounts,
    });
  }

  metrics.sort(
    (a, b) =>
      b.orderCount + b.callRequestCount - (a.orderCount + a.callRequestCount)
  );

  const insights: string[] = [];
  const withOrders = metrics.filter((m) => m.orderCount > 0);
  if (withOrders.length > 0) {
    const topLoc = withOrders[0];
    insights.push(
      `${topLoc.locationName} leads campus pickup demand with ${topLoc.orderCount} orders (peak: ${topLoc.peakPeriodLabel}).`
    );

    const hostel = withOrders.find((m) =>
      m.locationName.toLowerCase().includes('hostel')
    );
    if (hostel && hostel.periodCounts.evening > hostel.periodCounts.lunch) {
      insights.push(
        `The Hostel Area shows stronger evening demand (${hostel.periodCounts.evening} evening orders).`
      );
    }

    const mainGate = withOrders.find((m) =>
      m.locationName.toLowerCase().includes('main gate')
    );
    if (mainGate && mainGate.periodCounts.lunch >= mainGate.periodCounts.evening) {
      insights.push(
        `The Main Gate receives higher lunchtime demand (${mainGate.periodCounts.lunch} lunch orders).`
      );
    }
  }

  const topCalled = [...metrics].sort(
    (a, b) => b.callRequestCount - a.callRequestCount
  )[0];
  if (topCalled && topCalled.callRequestCount > 0) {
    insights.push(
      `${topCalled.locationName} has the highest Call the Van demand (${topCalled.callRequestCount} requests).`
    );
  }

  return { locations: metrics, insights };
}

/**
 * Statistical demand forecasting engine:
 * Combines day-of-week average, daily moving average, and simple exponential smoothing (alpha=0.4).
 * Explicitly flags "Insufficient data for reliable prediction" when < 3 historical valid orders exist.
 */
export function forecastItemDemand(
  orders: Order[],
  products: Product[],
  filters: IntelligenceFilters = {}
): ItemDemandForecast[] {
  const { validOrders } = cleanAndFilterOrders(orders, products, filters);
  const targetDow = new Date().getDay();
  const forecastPeriod = 'Next Upcoming Service Day';

  // Aggregate daily quantities per product
  const scopedProducts = products.filter(
    (p) =>
      (!filters.vanId || filters.vanId === 'all' || p.vanId === filters.vanId) &&
      (!filters.category ||
        filters.category === 'all' ||
        p.category === filters.category)
  );

  const forecasts: ItemDemandForecast[] = [];

  for (const product of scopedProducts) {
    const dailyTotals = new Map<string, number>();
    const dowTotals: number[] = [];
    let totalUnits = 0;
    let appearanceCount = 0;

    const chronological = [...validOrders].sort((a, b) =>
      a.createdAt.localeCompare(b.createdAt)
    );

    for (const ord of chronological) {
      if (ord.vanId !== product.vanId) continue;
      let unitsInOrder = 0;
      for (const item of ord.items) {
        if (
          item.productId === product.id ||
          item.productName.toLowerCase() === product.name.toLowerCase()
        ) {
          unitsInOrder += item.quantity;
        }
      }
      if (unitsInOrder > 0) {
        totalUnits += unitsInOrder;
        appearanceCount += 1;
        const dayKey = ord.createdAt.slice(0, 10);
        dailyTotals.set(dayKey, (dailyTotals.get(dayKey) ?? 0) + unitsInOrder);
        if (new Date(ord.createdAt).getDay() === targetDow) {
          dowTotals.push(unitsInOrder);
        }
      }
    }

    if (appearanceCount < 3) {
      forecasts.push({
        productId: product.id,
        productName: product.name,
        vanId: product.vanId,
        vanName: product.vanName,
        category: product.category,
        forecastPeriod,
        predictedQuantity: null,
        historicalTotalUnits: totalUnits,
        historicalDailyAvg: 0,
        exponentialSmoothedAvg: 0,
        dayOfWeekAvg: 0,
        confidence: 'Insufficient Data',
        insufficientData: true,
        reason:
          'Insufficient data for reliable prediction (requires at least 3 historical orders).',
      });
      continue;
    }

    const dailyValues = Array.from(dailyTotals.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, qty]) => qty);

    const historicalDailyAvg =
      dailyValues.reduce((s, v) => s + v, 0) / dailyValues.length;

    // 7-day moving average
    const recentSlice = dailyValues.slice(-7);
    const movingAvg =
      recentSlice.reduce((s, v) => s + v, 0) / recentSlice.length;

    // Simple Exponential Smoothing (alpha = 0.4)
    const alpha = 0.4;
    let smoothed = dailyValues[0];
    for (let i = 1; i < dailyValues.length; i++) {
      smoothed = alpha * dailyValues[i] + (1 - alpha) * smoothed;
    }

    const dayOfWeekAvg =
      dowTotals.length > 0
        ? dowTotals.reduce((s, v) => s + v, 0) / dowTotals.length
        : historicalDailyAvg;

    const blended = Math.max(
      1,
      Math.round(0.45 * smoothed + 0.35 * movingAvg + 0.2 * dayOfWeekAvg)
    );

    const confidence: ForecastConfidence =
      appearanceCount >= 8 && dailyValues.length >= 4
        ? 'High'
        : appearanceCount >= 5
          ? 'Medium'
          : 'Low';

    forecasts.push({
      productId: product.id,
      productName: product.name,
      vanId: product.vanId,
      vanName: product.vanName,
      category: product.category,
      forecastPeriod,
      predictedQuantity: blended,
      historicalTotalUnits: totalUnits,
      historicalDailyAvg: Number(historicalDailyAvg.toFixed(1)),
      exponentialSmoothedAvg: Number(smoothed.toFixed(1)),
      dayOfWeekAvg: Number(dayOfWeekAvg.toFixed(1)),
      confidence,
      insufficientData: false,
      reason: `Based on ${appearanceCount} recorded orders across ${dailyValues.length} day(s) using exponential smoothing & moving average.`,
    });
  }

  return forecasts.sort(
    (a, b) => (b.predictedQuantity ?? 0) - (a.predictedQuantity ?? 0)
  );
}

export function generatePreparationRecommendations(
  orders: Order[],
  products: Product[],
  feedbackList: PrepRecommendationFeedback[],
  filters: IntelligenceFilters = {}
): PreparationRecommendation[] {
  const forecasts = forecastItemDemand(orders, products, filters).filter(
    (f) => !f.insufficientData && (f.predictedQuantity ?? 0) > 0
  );

  const peakAnalysis = calculatePeakHours(orders, products, filters);
  const peakLabel = peakAnalysis.peakPeriod?.label.toLowerCase() ?? 'upcoming';

  const feedbackMap = new Map(
    feedbackList.map((f) => [f.recommendationId, f.status])
  );

  return forecasts.slice(0, 6).map((f) => {
    const recId = `prep-${f.vanId}-${f.productId}`;
    const expected = f.predictedQuantity ?? 1;
    // Slight 10% buffer rounded to practical prep count
    const suggestedQty = Math.max(expected, Math.ceil(expected * 1.1));
    return {
      recommendationId: recId,
      vanId: f.vanId,
      productId: f.productId,
      productName: f.productName,
      suggestedQuantity: suggestedQty,
      expectedDemand: expected,
      reason: `Based on recent ${peakLabel} demand (${f.historicalTotalUnits} units ordered), consider preparing approximately ${suggestedQty} ${f.productName} units.`,
      confidence: f.confidence,
      feedbackStatus: feedbackMap.get(recId) ?? 'Pending',
    };
  });
}

export function generateVanInsights(
  vanId: string,
  vanName: string,
  orders: Order[],
  products: Product[],
  callRequests: CallRequest[],
  filters: IntelligenceFilters = {}
): VanInsightReport {
  const scopedFilters = { ...filters, vanId };
  const cleaned = cleanAndFilterOrders(orders, products, scopedFilters);
  const allVanOrders = [
    ...cleaned.validOrders,
    ...cleaned.failedOrders,
  ];
  const totalOrders = allVanOrders.length;

  const uniqueDays = new Set(
    cleaned.validOrders.map((o) => o.createdAt.slice(0, 10))
  ).size;
  const averageOrdersPerDay =
    uniqueDays > 0
      ? Number((cleaned.validOrders.length / uniqueDays).toFixed(1))
      : 0;

  const grossTotal = cleaned.validOrders.reduce(
    (sum, o) => sum + o.totalAmount,
    0
  );
  const averageOrderValue =
    cleaned.validOrders.length > 0
      ? Math.round(grossTotal / cleaned.validOrders.length)
      : 0;

  const popularCategories = calculateCategoryDemand(
    orders,
    products,
    scopedFilters
  );
  const bestItems = calculatePopularItems(orders, products, scopedFilters);
  const peak = calculatePeakHours(orders, products, scopedFilters);

  const rejectedCount = cleaned.failedOrders.filter(
    (o) => o.currentStatus === 'Order Rejected'
  ).length;
  const cancelledCount = cleaned.failedOrders.filter(
    (o) => o.currentStatus === 'Order Cancelled'
  ).length;

  const rejectionRate =
    totalOrders > 0 ? Math.round((rejectedCount / totalOrders) * 100) : 0;
  const cancellationRate =
    totalOrders > 0 ? Math.round((cancelledCount / totalOrders) * 100) : 0;

  const suggestions: string[] = [];
  if (cleaned.validOrders.length === 0) {
    suggestions.push(
      'No completed or active orders recorded for this van yet. Insights will appear once orders arrive.'
    );
  } else {
    if (bestItems[0]) {
      suggestions.push(
        `Your ${bestItems[0].productName} is your most ordered item (${bestItems[0].unitsSold} units sold).`
      );
    }
    if (peak.peakPeriod) {
      suggestions.push(
        `Consider preparing additional stock before the ${peak.peakPeriod.label.toLowerCase()} period (${peak.peakPeriod.windowLabel}).`
      );
    }
    const lunchCount =
      peak.periods.find((p) => p.id === 'lunch')?.orderCount ?? 0;
    const combosCount =
      popularCategories.find((c) => c.category === 'Combos')?.unitsSold ?? 0;
    if (lunchCount >= 2 && combosCount === 0) {
      suggestions.push(
        'Consider offering a lunch combo to increase average order value during peak lunch hours.'
      );
    }
    const afternoonCount =
      peak.periods.find((p) => p.id === 'afternoon')?.orderCount ?? 0;
    const bevCount =
      popularCategories.find((c) => c.category === 'Beverages')?.unitsSold ?? 0;
    if (afternoonCount > 0 && bevCount > 0) {
      suggestions.push(
        'Cold beverages and quick refreshments show steady afternoon demand.'
      );
    }
    if (rejectionRate >= 15) {
      suggestions.push(
        `Rejection rate is ${rejectionRate}%. Review availability or prep capacity during peak hours.`
      );
    }
    const vanCalls = callRequests.filter((r) => r.vanId === vanId).length;
    if (vanCalls > 0) {
      suggestions.push(
        `You have received ${vanCalls} Call the Van request(s) from students around campus.`
      );
    }
  }

  return {
    vanId,
    vanName,
    totalOrders,
    successfulOrders: cleaned.successfulOrders.length,
    failedOrders: cleaned.failedOrders.length,
    averageOrdersPerDay,
    averageOrderValue,
    popularCategories,
    bestItems,
    peakOperatingPeriod: peak.peakPeriod
      ? `${peak.peakPeriod.label} (${peak.peakPeriod.windowLabel})`
      : 'Insufficient data',
    rejectionRate,
    cancellationRate,
    suggestions,
  };
}

export function generateStudentRecommendations(
  orders: Order[],
  vans: Van[],
  products: Product[],
  includeTestSamples = false
): StudentRecommendationSet {
  const availableVans = vans.filter(
    (v) => v.approvalStatus === 'Approved' && v.availability === 'Open'
  );
  const availableVanIds = new Set(availableVans.map((v) => v.id));

  const availableProducts = products.filter(
    (p) =>
      p.isAvailable !== false &&
      p.approvalStatus !== 'Disabled' &&
      availableVanIds.has(p.vanId)
  );

  const popularMetrics = calculatePopularItems(orders, products, {
    includeTestSamples,
  });

  const hasRecordedOrderHistory = popularMetrics.length > 0;
  const popularityScore = new Map<string, number>();
  for (const m of popularMetrics) {
    popularityScore.set(m.productId, m.unitsSold);
  }

  const sortByRecordedPopularity = (list: Product[]) =>
    [...list].sort((a, b) => {
      const diff =
        (popularityScore.get(b.id) ?? 0) - (popularityScore.get(a.id) ?? 0);
      if (diff !== 0) return diff;
      return a.price - b.price;
    });

  const popularAroundCampus = sortByRecordedPopularity(availableProducts).slice(
    0,
    4
  );

  const trendingCombos = sortByRecordedPopularity(
    availableProducts.filter((p) => p.category === 'Combos')
  ).slice(0, 3);

  const quickBitesForBreak = sortByRecordedPopularity(
    availableProducts.filter(
      (p) => p.category === 'Quick Bites' || p.category === 'Beverages'
    )
  ).slice(0, 4);

  const byCategory = (category: string) => {
    const base =
      category === 'All'
        ? availableProducts
        : availableProducts.filter((p) => p.category === category);
    return sortByRecordedPopularity(base).slice(0, 4);
  };

  return {
    hasRecordedOrderHistory,
    popularAroundCampus,
    trendingCombos,
    quickBitesForBreak,
    availableVans,
    byCategory,
  };
}

export function calculateOperationalTimings(
  orders: Order[],
  callRequests: CallRequest[],
  products: Product[],
  filters: IntelligenceFilters = {}
): OperationalTimingMetrics {
  const { validOrders } = cleanAndFilterOrders(orders, products, filters);

  const diffMins = (start: string | null, end: string | null) => {
    if (!start || !end) return null;
    const ms = new Date(end).getTime() - new Date(start).getTime();
    if (!Number.isFinite(ms) || ms < 0) return null;
    return ms / 60000;
  };

  const acceptTimes: number[] = [];
  const prepTimes: number[] = [];
  const pickupWaits: number[] = [];

  for (const o of validOrders) {
    const a = diffMins(o.createdAt, o.acceptedAt);
    if (a !== null) acceptTimes.push(a);

    const p = diffMins(o.preparingAt ?? o.acceptedAt, o.readyAt);
    if (p !== null) prepTimes.push(p);

    const w = diffMins(o.readyAt, o.pickedUpAt);
    if (w !== null) pickupWaits.push(w);
  }

  const callTimes: number[] = [];
  for (const c of callRequests) {
    if (filters.vanId && filters.vanId !== 'all' && c.vanId !== filters.vanId) {
      continue;
    }
    const r = diffMins(c.createdAt, c.acceptedAt);
    if (r !== null) callTimes.push(r);
  }

  const avg = (arr: number[]) =>
    arr.length > 0
      ? Number((arr.reduce((s, v) => s + v, 0) / arr.length).toFixed(1))
      : null;

  return {
    avgAcceptMinutes: avg(acceptTimes),
    avgPrepMinutes: avg(prepTimes),
    avgPickupWaitMinutes: avg(pickupWaits),
    avgCallResponseMinutes: avg(callTimes),
    measuredOrderCount: validOrders.length,
    measuredCallCount: callTimes.length,
  };
}

/**
 * Rule-based conversational analytics assistant (strictly RBAC-scoped and grounded in live data).
 */
export function answerAnalyticsQuestion(params: {
  question: string;
  scope: 'admin' | 'operator';
  scopedVanId?: string;
  orders: Order[];
  products: Product[];
  vans: Van[];
  callRequests: CallRequest[];
  managedLocations: ManagedCampusLocation[];
  includeTestSamples?: boolean;
}): string {
  const {
    question,
    scope,
    scopedVanId,
    orders,
    products,
    vans,
    callRequests,
    managedLocations,
    includeTestSamples,
  } = params;

  const q = question.trim().toLowerCase();
  const baseFilters: IntelligenceFilters = {
    vanId: scope === 'operator' ? scopedVanId : undefined,
    includeTestSamples,
  };

  // Block operator attempts to ask about other vans or student PII
  if (scope === 'operator') {
    const otherVans = vans.filter((v) => v.id !== scopedVanId);
    if (otherVans.some((v) => q.includes(v.name.toLowerCase()))) {
      return 'Access restricted: Operators can only inspect analytics for their own food van.';
    }
    if (q.includes('student email') || q.includes('student list')) {
      return 'Access restricted: Student directory details are restricted to Super Admin accounts.';
    }
  }

  const peak = calculatePeakHours(orders, products, baseFilters);
  const items = calculatePopularItems(orders, products, baseFilters);
  const categories = calculateCategoryDemand(orders, products, baseFilters);
  const forecasts = forecastItemDemand(orders, products, baseFilters);

  if (peak.totalAnalysed === 0) {
    return 'There are currently 0 non-cancelled orders in the selected scope. Place or seed orders first to generate analytics.';
  }

  if (q.includes('busiest') || q.includes('peak') || q.includes('hour') || q.includes('when')) {
    if (!peak.peakPeriod) {
      return `Analysed ${peak.totalAnalysed} orders, but no peak window stood out yet.`;
    }
    return `Based on ${peak.totalAnalysed} recorded orders, the busiest period is ${peak.peakPeriod.label} (${peak.peakPeriod.windowLabel}) with ${peak.peakPeriod.orderCount} orders (₹${peak.peakPeriod.grossValue}).`;
  }

  if (q.includes('popular') || q.includes('best') || q.includes('top item') || q.includes('selling')) {
    const top3 = items.slice(0, 3);
    if (top3.length === 0) return 'No ordered items recorded yet.';
    const summary = top3
      .map((i, idx) => `${idx + 1}. ${i.productName} (${i.unitsSold} units, ₹${i.grossRevenue})`)
      .join(' • ');
    return `Top ordered items (${peak.totalAnalysed} orders): ${summary}. Top category: ${categories[0]?.category ?? 'N/A'}.`;
  }

  if (q.includes('prepare') || q.includes('tomorrow') || q.includes('forecast') || q.includes('predict')) {
    const reliable = forecasts.filter((f) => !f.insufficientData);
    if (reliable.length === 0) {
      return 'Insufficient data for reliable prediction (each item requires at least 3 recorded historical orders).';
    }
    const topForecasts = reliable
      .slice(0, 3)
      .map(
        (f) =>
          `${f.productName}: ~${f.predictedQuantity} units (${f.confidence} confidence)`
      )
      .join(' • ');
    return `Statistical forecast for the next service day: ${topForecasts}.`;
  }

  if (q.includes('location') || q.includes('where') || q.includes('gate') || q.includes('hostel')) {
    if (scope === 'operator') {
      const van = vans.find((v) => v.id === scopedVanId);
      const locStats = calculateLocationDemand(
        orders,
        callRequests,
        managedLocations,
        products,
        baseFilters
      );
      const topLoc = locStats.locations[0];
      return topLoc
        ? `For ${van?.name ?? 'your van'}, ${topLoc.locationName} has ${topLoc.orderCount} orders and ${topLoc.callRequestCount} Call the Van requests.`
        : 'No location-specific orders recorded for your van yet.';
    }
    const locStats = calculateLocationDemand(
      orders,
      callRequests,
      managedLocations,
      products,
      baseFilters
    );
    const topLoc = locStats.locations[0];
    return topLoc
      ? `Highest campus demand is at ${topLoc.locationName} (${topLoc.orderCount} orders, ${topLoc.callRequestCount} Call requests, peak: ${topLoc.peakPeriodLabel}).`
      : 'No campus location activity recorded yet.';
  }

  if (q.includes('perform') || q.includes('van') || q.includes('how is')) {
    const targetVanId =
      scope === 'operator'
        ? scopedVanId
        : vans.find((v) => q.includes(v.name.toLowerCase()))?.id ?? vans[0]?.id;
    const van = vans.find((v) => v.id === targetVanId);
    if (!van) return 'No matching food van found.';
    const report = generateVanInsights(
      van.id,
      van.name,
      orders,
      products,
      callRequests,
      baseFilters
    );
    return `${report.vanName}: ${report.totalOrders} total orders (${report.successfulOrders} picked up/completed), avg order value ₹${report.averageOrderValue}, peak period ${report.peakOperatingPeriod}, rejection rate ${report.rejectionRate}%.`;
  }

  return `Summary across ${peak.totalAnalysed} valid orders: Peak window is ${peak.peakPeriod?.label ?? 'N/A'}, top category is ${categories[0]?.category ?? 'N/A'}, and most ordered item is ${items[0]?.productName ?? 'N/A'} (${items[0]?.unitsSold ?? 0} units). Try asking about peak hours, popular items, preparation forecast, or campus locations.`;
}
