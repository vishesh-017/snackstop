import { useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Bot,
  Clock,
  Database,
  Flame,
  MapPin,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { MENU_CATEGORIES } from '../../data/snackstopData';
import { useSnackStop } from '../../context/useSnackStop';
import {
  calculateCategoryDemand,
  calculateLocationDemand,
  calculateOperationalTimings,
  calculatePeakHours,
  calculatePopularItems,
  cleanAndFilterOrders,
  forecastItemDemand,
  generateVanInsights,
  type IntelligenceFilters,
} from '../../utils/demandIntelligence';
import {
  CategoryPieChart,
  EmptyChartState,
  HorizontalBarList,
  LocationTimeHeatmap,
  OrderTrendLineChart,
} from '../intelligence/IntelligenceCharts';
import { AnalyticsAssistantPanel } from '../intelligence/AnalyticsAssistantPanel';

type IntelSubTab =
  | 'peak-hours'
  | 'forecasting'
  | 'locations'
  | 'business'
  | 'assistant';

const CATEGORIES_FILTER = MENU_CATEGORIES.filter((c) => c !== 'All Items');

export function AdminDemandIntelligenceSection() {
  const {
    orders,
    products,
    vans,
    callRequests,
    campusLocations,
    includeTestSamplesInIntel,
    setIncludeTestSamplesInIntel,
    seedDevSampleOrders,
    clearDevSampleOrders,
    devSampleOrdersCount,
  } = useSnackStop();

  const [subTab, setSubTab] = useState<IntelSubTab>('peak-hours');
  const [dateRange, setDateRange] =
    useState<IntelligenceFilters['dateRange']>('all');
  const [locationName, setLocationName] = useState<string>('all');
  const [vanId, setVanId] = useState<string>('all');
  const [category, setCategory] = useState<string>('all');

  const filters: IntelligenceFilters = useMemo(
    () => ({
      dateRange,
      locationName,
      vanId,
      category,
      includeTestSamples: includeTestSamplesInIntel,
    }),
    [dateRange, locationName, vanId, category, includeTestSamplesInIntel]
  );

  const cleaned = useMemo(
    () => cleanAndFilterOrders(orders, products, filters),
    [orders, products, filters]
  );

  const peakAnalysis = useMemo(
    () => calculatePeakHours(orders, products, filters),
    [orders, products, filters]
  );

  const popularItems = useMemo(
    () => calculatePopularItems(orders, products, filters),
    [orders, products, filters]
  );

  const categoryDemand = useMemo(
    () => calculateCategoryDemand(orders, products, filters),
    [orders, products, filters]
  );

  const locationDemand = useMemo(
    () =>
      calculateLocationDemand(
        orders,
        callRequests,
        campusLocations,
        products,
        filters
      ),
    [orders, callRequests, campusLocations, products, filters]
  );

  const forecasts = useMemo(
    () => forecastItemDemand(orders, products, filters),
    [orders, products, filters]
  );

  const timings = useMemo(
    () => calculateOperationalTimings(orders, callRequests, products, filters),
    [orders, callRequests, products, filters]
  );

  const vanPerformance = useMemo(
    () =>
      vans
        .filter((v) => vanId === 'all' || v.id === vanId)
        .map((v) =>
          generateVanInsights(
            v.id,
            v.name,
            orders,
            products,
            callRequests,
            filters
          )
        )
        .sort((a, b) => b.totalOrders - a.totalOrders),
    [vans, vanId, orders, products, callRequests, filters]
  );

  const reliableForecasts = forecasts.filter((f) => !f.insufficientData);
  const totalEstimatedUnits = reliableForecasts.reduce(
    (s, f) => s + (f.predictedQuantity ?? 0),
    0
  );

  const highestDemandVan = vanPerformance.find((v) => v.totalOrders > 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#6B21A8]/10 text-[#6B21A8] text-[11px] font-bold mb-2">
            <Sparkles className="w-3 h-3" />
            Statistical Demand Intelligence
          </span>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#242424] tracking-tight">
            SnackStop Intelligence
          </h2>
          <p className="text-sm text-neutral-500 mt-1">
            Understand campus food demand. Make smarter decisions. Serve
            students better.
          </p>
        </div>

        {/* Isolated Development Sample Seeder */}
        <div className="bg-white rounded-xl border border-neutral-200 p-3 flex flex-wrap items-center gap-2.5 text-xs">
          <Database className="w-4 h-4 text-[#FC8019] shrink-0" />
          <label className="inline-flex items-center gap-1.5 font-semibold text-[#242424] cursor-pointer">
            <input
              type="checkbox"
              checked={includeTestSamplesInIntel}
              onChange={(e) => setIncludeTestSamplesInIntel(e.target.checked)}
              className="accent-[#FC8019] w-3.5 h-3.5"
            />
            Include Dev Test Samples ({devSampleOrdersCount})
          </label>
          {devSampleOrdersCount === 0 ? (
            <button
              type="button"
              onClick={seedDevSampleOrders}
              className="px-2.5 py-1 rounded-lg bg-[#FFF8F2] border border-[#FC8019]/30 text-[#FC8019] font-bold hover:bg-[#FC8019] hover:text-white transition-colors cursor-pointer"
            >
              Load Dev Samples
            </button>
          ) : (
            <button
              type="button"
              onClick={clearDevSampleOrders}
              className="px-2.5 py-1 rounded-lg border border-neutral-300 text-neutral-600 font-semibold hover:bg-neutral-100 cursor-pointer"
            >
              Clear Dev Samples
            </button>
          )}
        </div>
      </div>

      {/* Data Transparency Banner */}
      {cleaned.excludedTestOrders > 0 && (
        <div className="rounded-xl bg-[#FFF8F2] border border-[#FC8019]/25 px-4 py-2.5 text-xs text-neutral-700">
          <span className="font-bold text-[#242424]">Production isolation:</span>{' '}
          {cleaned.excludedTestOrders} development test order(s) are excluded
          from production analytics. Toggle &ldquo;Include Dev Test Samples&rdquo;
          above if testing statistical forecasts.
        </div>
      )}

      {/* 6 Top Intelligence Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
        <IntelKpiCard
          label="Total Orders Analysed"
          value={String(peakAnalysis.totalAnalysed)}
          sub={`Successful: ${cleaned.successfulOrders.length} • Active: ${cleaned.operationalWorkloadOrders.length}`}
        />
        <IntelKpiCard
          label="Most Popular Category"
          value={categoryDemand[0]?.category ?? 'No data'}
          sub={
            categoryDemand[0]
              ? `${categoryDemand[0].unitsSold} units (${categoryDemand[0].sharePercent}%)`
              : 'Waiting for orders'
          }
        />
        <IntelKpiCard
          label="Peak Ordering Period"
          value={peakAnalysis.peakPeriod?.label ?? 'No data'}
          sub={
            peakAnalysis.peakPeriod
              ? `${peakAnalysis.peakPeriod.windowLabel} (${peakAnalysis.peakPeriod.orderCount} orders)`
              : 'Waiting for orders'
          }
        />
        <IntelKpiCard
          label="Highest Demand Van"
          value={highestDemandVan?.vanName ?? 'No data'}
          sub={
            highestDemandVan
              ? `${highestDemandVan.totalOrders} orders • AOV ₹${highestDemandVan.averageOrderValue}`
              : 'Waiting for orders'
          }
        />
        <IntelKpiCard
          label="Most Popular Food Item"
          value={popularItems[0]?.productName ?? 'No data'}
          sub={
            popularItems[0]
              ? `${popularItems[0].unitsSold} units sold`
              : 'Waiting for orders'
          }
        />
        <IntelKpiCard
          label="Estimated Upcoming Demand"
          value={
            reliableForecasts.length > 0
              ? `${totalEstimatedUnits} units`
              : 'Insufficient data'
          }
          sub={
            reliableForecasts.length > 0
              ? `Across ${reliableForecasts.length} forecasted item(s)`
              : 'Requires 3+ historical orders per item'
          }
        />
      </div>

      {/* Filters Bar */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <select
          aria-label="Filter intelligence by date"
          value={dateRange}
          onChange={(e) =>
            setDateRange(e.target.value as IntelligenceFilters['dateRange'])
          }
          className="px-3 py-2 rounded-xl border border-neutral-200 bg-white text-xs sm:text-sm font-semibold"
        >
          <option value="all">All Dates</option>
          <option value="today">Today</option>
          <option value="week">Last 7 Days</option>
          <option value="month">This Month</option>
        </select>

        <select
          aria-label="Filter intelligence by location"
          value={locationName}
          onChange={(e) => setLocationName(e.target.value)}
          className="px-3 py-2 rounded-xl border border-neutral-200 bg-white text-xs sm:text-sm font-semibold"
        >
          <option value="all">All Campus Locations</option>
          {campusLocations.map((l) => (
            <option key={l.id} value={l.name}>
              {l.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter intelligence by van"
          value={vanId}
          onChange={(e) => setVanId(e.target.value)}
          className="px-3 py-2 rounded-xl border border-neutral-200 bg-white text-xs sm:text-sm font-semibold"
        >
          <option value="all">All Food Vans</option>
          {vans.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter intelligence by category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="px-3 py-2 rounded-xl border border-neutral-200 bg-white text-xs sm:text-sm font-semibold"
        >
          <option value="all">All Categories</option>
          {CATEGORIES_FILTER.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* Sub-Navigation */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(
          [
            { id: 'peak-hours', label: 'Peak Hours & Trends', icon: Clock },
            { id: 'forecasting', label: 'Demand Forecasting', icon: TrendingUp },
            { id: 'locations', label: 'Location Intelligence', icon: MapPin },
            { id: 'business', label: 'Business Intelligence', icon: BarChart3 },
            { id: 'assistant', label: 'Analytics Assistant', icon: Bot },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setSubTab(id)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer transition-colors ${
              subTab === id
                ? 'bg-[#FC8019] text-white'
                : 'bg-white border border-neutral-200 text-[#242424] hover:bg-[#FFF8F2]'
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1: PEAK HOURS & TRENDS */}
      {subTab === 'peak-hours' && (
        <div className="space-y-6">
          {/* Actionable Data-Backed Insights */}
          <div className="rounded-2xl bg-[#FFF8F2] border border-[#FC8019]/25 p-4 space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#FC8019] flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5" />
              Data-Backed Peak Insights
            </h3>
            <ul className="space-y-1 text-xs sm:text-sm text-[#242424] font-medium">
              {peakAnalysis.insights.map((line) => (
                <li key={line}>• {line}</li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-4">
              <h3 className="font-display text-base font-extrabold text-[#242424]">
                Demand by Campus Time Period
              </h3>
              <HorizontalBarList
                items={peakAnalysis.periods.map((p) => ({
                  label: p.label,
                  subLabel: p.windowLabel,
                  value: p.orderCount,
                  displayValue: `${p.orderCount} orders (₹${p.grossValue})`,
                }))}
              />
            </div>

            <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-4">
              <h3 className="font-display text-base font-extrabold text-[#242424]">
                Daily Order Volume Trend
              </h3>
              <OrderTrendLineChart points={peakAnalysis.dailyVolume} />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white rounded-2xl border border-neutral-200 p-5 space-y-4">
              <h3 className="font-display text-base font-extrabold text-[#242424]">
                Hourly Order Volume (7 AM – 10 PM)
              </h3>
              {peakAnalysis.totalAnalysed === 0 ? (
                <EmptyChartState message="No hourly orders recorded for the selected filters." />
              ) : (
                <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 pt-2">
                  {peakAnalysis.hourlyVolume.map((slot) => {
                    const maxHr = Math.max(
                      1,
                      ...peakAnalysis.hourlyVolume.map((h) => h.count)
                    );
                    const pct = Math.round((slot.count / maxHr) * 100);
                    return (
                      <div
                        key={slot.hour}
                        className="flex flex-col items-center gap-1 text-[10px]"
                      >
                        <div className="w-full h-20 bg-[#F5F5F5] rounded-lg flex items-end overflow-hidden p-1">
                          <div
                            className="w-full rounded bg-[#FC8019] transition-all"
                            style={{
                              height: `${slot.count > 0 ? Math.max(12, pct) : 0}%`,
                            }}
                          />
                        </div>
                        <span className="font-bold text-[#242424]">
                          {slot.count}
                        </span>
                        <span className="text-neutral-500">{slot.label}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="lg:col-span-5 bg-white rounded-2xl border border-neutral-200 p-5 space-y-4">
              <h3 className="font-display text-base font-extrabold text-[#242424]">
                Weekday vs Weekend &amp; Weekly Trends
              </h3>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-[#F5F5F5] p-3">
                  <span className="text-neutral-500 block">Weekday Orders</span>
                  <span className="font-display text-xl font-extrabold text-[#242424]">
                    {peakAnalysis.weekdayOrders}
                  </span>
                </div>
                <div className="rounded-xl bg-[#F5F5F5] p-3">
                  <span className="text-neutral-500 block">Weekend Orders</span>
                  <span className="font-display text-xl font-extrabold text-[#242424]">
                    {peakAnalysis.weekendOrders}
                  </span>
                </div>
              </div>
              <HorizontalBarList
                items={peakAnalysis.weeklyTrends.map((w) => ({
                  label: w.weekLabel,
                  value: w.count,
                  displayValue: `${w.count} orders (₹${w.value})`,
                }))}
                emptyMessage="No weekly trend data available yet."
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: DEMAND FORECASTING */}
      {subTab === 'forecasting' && (
        <div className="space-y-5">
          <div className="rounded-2xl bg-[#FFF8F2] border border-[#FC8019]/25 p-4 text-xs text-neutral-700 space-y-1">
            <p className="font-bold text-[#242424]">
              Transparent Statistical Forecasting Engine
            </p>
            <p>
              Predictions combine Exponential Smoothing (α = 0.4), 7-day Moving
              Average, and Day-of-Week Average—not a trained ML black box. Items
              with fewer than 3 historical valid orders clearly report
              &ldquo;Insufficient data for reliable prediction&rdquo;.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-neutral-200 bg-[#F5F5F5]/80 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                    <th className="py-3 px-4">Food Item &amp; Van</th>
                    <th className="py-3 px-4">Forecast Period</th>
                    <th className="py-3 px-4">Predicted Qty</th>
                    <th className="py-3 px-4">Historical Comparison</th>
                    <th className="py-3 px-4">Confidence</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 text-xs">
                  {forecasts.map((f) => (
                    <tr key={f.productId} className="hover:bg-[#FFF8F2]/40">
                      <td className="py-3 px-4">
                        <p className="font-bold text-[#242424] text-sm">
                          {f.productName}
                        </p>
                        <p className="text-neutral-500">
                          {f.vanName} • {f.category}
                        </p>
                      </td>
                      <td className="py-3 px-4 font-semibold text-neutral-700">
                        {f.forecastPeriod}
                      </td>
                      <td className="py-3 px-4">
                        {f.insufficientData ? (
                          <span className="text-neutral-500 font-semibold">
                            Insufficient data for reliable prediction
                          </span>
                        ) : (
                          <span className="font-display text-base font-extrabold text-[#FC8019]">
                            {f.predictedQuantity} units
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-neutral-600">
                        {f.insufficientData ? (
                          <span>{f.historicalTotalUnits} total units recorded</span>
                        ) : (
                          <span>
                            Total: {f.historicalTotalUnits} • Daily Avg:{' '}
                            {f.historicalDailyAvg} • Smoothed:{' '}
                            {f.exponentialSmoothedAvg}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                            f.confidence === 'High'
                              ? 'bg-emerald-50 text-[#0F8A45] border-emerald-200'
                              : f.confidence === 'Medium'
                                ? 'bg-[#FFF8F2] text-[#FC8019] border-[#FC8019]/30'
                                : f.confidence === 'Low'
                                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                                  : 'bg-neutral-100 text-neutral-600 border-neutral-300'
                          }`}
                        >
                          {f.confidence}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: LOCATION INTELLIGENCE */}
      {subTab === 'locations' && (
        <div className="space-y-6">
          <div className="rounded-2xl bg-[#FFF8F2] border border-[#FC8019]/25 p-4 space-y-1.5 text-xs">
            <p className="font-bold text-[#242424]">
              Campus Pickup Location Insights (Recorded Orders &amp; Call
              Requests Only — No GPS/Footfall Claims)
            </p>
            {locationDemand.insights.length === 0 ? (
              <p className="text-neutral-600">
                No location demand insights available yet.
              </p>
            ) : (
              <ul className="space-y-1 text-neutral-700 font-medium">
                {locationDemand.insights.map((ins) => (
                  <li key={ins}>• {ins}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-4">
            <h3 className="font-display text-base font-extrabold text-[#242424]">
              Campus Location × Time-Period Demand Heatmap
            </h3>
            <LocationTimeHeatmap locations={locationDemand.locations} />
          </div>

          <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-neutral-200 bg-[#F5F5F5]/80 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                    <th className="py-3 px-4">Campus Location</th>
                    <th className="py-3 px-4">Orders</th>
                    <th className="py-3 px-4">Gross Value</th>
                    <th className="py-3 px-4">Popular Category</th>
                    <th className="py-3 px-4">Peak Demand Time</th>
                    <th className="py-3 px-4">Call the Van Volume</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 text-xs">
                  {locationDemand.locations.map((loc) => (
                    <tr key={loc.locationName}>
                      <td className="py-3 px-4 font-bold text-[#242424]">
                        {loc.locationName}
                      </td>
                      <td className="py-3 px-4 font-bold tabular-nums">
                        {loc.orderCount}
                      </td>
                      <td className="py-3 px-4 font-semibold tabular-nums">
                        ₹{loc.grossRevenue}
                      </td>
                      <td className="py-3 px-4">{loc.popularCategory}</td>
                      <td className="py-3 px-4">{loc.peakPeriodLabel}</td>
                      <td className="py-3 px-4 font-bold text-[#6B21A8] tabular-nums">
                        {loc.callRequestCount}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: ADMIN BUSINESS INTELLIGENCE */}
      {subTab === 'business' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-4">
              <h3 className="font-display text-base font-extrabold text-[#242424]">
                Category Distribution (Actual Recorded Units)
              </h3>
              <CategoryPieChart categories={categoryDemand} />
            </div>

            <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-4">
              <h3 className="font-display text-base font-extrabold text-[#242424]">
                Popular Food Items (Top Units Sold)
              </h3>
              <HorizontalBarList
                items={popularItems.slice(0, 6).map((item) => ({
                  label: item.productName,
                  subLabel: `${item.vanName} • ${item.category}`,
                  value: item.unitsSold,
                  displayValue: `${item.unitsSold} units (₹${item.grossRevenue})`,
                }))}
              />
            </div>
          </div>

          {/* Operational Timing & Van Performance */}
          <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#FC8019]" />
              <h3 className="font-display text-base font-extrabold text-[#242424]">
                Operational Intelligence (Measured Timestamps)
              </h3>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="rounded-xl bg-[#F5F5F5] p-3">
                <span className="text-neutral-500 block">
                  Avg Accept Time
                </span>
                <span className="font-display text-lg font-extrabold text-[#242424]">
                  {timings.avgAcceptMinutes !== null
                    ? `${timings.avgAcceptMinutes} min`
                    : 'N/A'}
                </span>
              </div>
              <div className="rounded-xl bg-[#F5F5F5] p-3">
                <span className="text-neutral-500 block">Avg Prep Time</span>
                <span className="font-display text-lg font-extrabold text-[#242424]">
                  {timings.avgPrepMinutes !== null
                    ? `${timings.avgPrepMinutes} min`
                    : 'N/A'}
                </span>
              </div>
              <div className="rounded-xl bg-[#F5F5F5] p-3">
                <span className="text-neutral-500 block">
                  Ready-to-Pickup Wait
                </span>
                <span className="font-display text-lg font-extrabold text-[#242424]">
                  {timings.avgPickupWaitMinutes !== null
                    ? `${timings.avgPickupWaitMinutes} min`
                    : 'N/A'}
                </span>
              </div>
              <div className="rounded-xl bg-[#F5F5F5] p-3">
                <span className="text-neutral-500 block">
                  Call Request Response
                </span>
                <span className="font-display text-lg font-extrabold text-[#242424]">
                  {timings.avgCallResponseMinutes !== null
                    ? `${timings.avgCallResponseMinutes} min`
                    : 'N/A'}
                </span>
              </div>
            </div>
          </div>

          {/* Food Van Comparison & Recommendations */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {vanPerformance.map((v) => (
              <div
                key={v.vanId}
                className="bg-white rounded-2xl border border-neutral-200 p-4 space-y-3 text-xs"
              >
                <div>
                  <h4 className="font-display text-base font-extrabold text-[#242424]">
                    {v.vanName}
                  </h4>
                  <p className="text-neutral-500">
                    {v.totalOrders} orders • AOV ₹{v.averageOrderValue} •{' '}
                    {v.averageOrdersPerDay}/day
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2 bg-[#F5F5F5] rounded-xl p-2.5">
                  <div>
                    <span className="text-neutral-500 block">Rejection</span>
                    <span className="font-bold text-[#242424]">
                      {v.rejectionRate}%
                    </span>
                  </div>
                  <div>
                    <span className="text-neutral-500 block">Cancellation</span>
                    <span className="font-bold text-[#242424]">
                      {v.cancellationRate}%
                    </span>
                  </div>
                </div>
                <ul className="space-y-1 text-neutral-600">
                  {v.suggestions.slice(0, 2).map((s) => (
                    <li key={s}>• {s}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: ANALYTICS ASSISTANT */}
      {subTab === 'assistant' && <AnalyticsAssistantPanel scope="admin" />}
    </div>
  );
}

function IntelKpiCard({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub: string;
}) {
  return (
    <div className="bg-white rounded-2xl border border-neutral-200 p-4 space-y-1">
      <p className="text-xs font-semibold text-neutral-500">{label}</p>
      <p className="font-display text-lg sm:text-xl font-extrabold text-[#242424] truncate">
        {value}
      </p>
      <p className="text-[11px] text-neutral-500 truncate">{sub}</p>
    </div>
  );
}
