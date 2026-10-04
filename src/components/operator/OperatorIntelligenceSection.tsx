import { useMemo, useState } from 'react';
import {
  Check,
  ChefHat,
  Clock,
  Lightbulb,
  Sparkles,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import type { PrepRecommendationStatus, Van } from '../../types/snackstop';
import { useSnackStop } from '../../context/useSnackStop';
import {
  calculatePeakHours,
  forecastItemDemand,
  generatePreparationRecommendations,
  generateVanInsights,
} from '../../utils/demandIntelligence';
import { HorizontalBarList } from '../intelligence/IntelligenceCharts';
import { AnalyticsAssistantPanel } from '../intelligence/AnalyticsAssistantPanel';

export function OperatorIntelligenceSection({ van }: { van: Van }) {
  const {
    orders,
    products,
    callRequests,
    prepFeedback,
    recordPrepRecommendationFeedback,
    includeTestSamplesInIntel,
  } = useSnackStop();

  const [feedbackNotice, setFeedbackNotice] = useState<string>('');

  const scopedFilters = useMemo(
    () => ({
      vanId: van.id,
      includeTestSamples: includeTestSamplesInIntel,
    }),
    [van.id, includeTestSamplesInIntel]
  );

  const vanInsights = useMemo(
    () =>
      generateVanInsights(
        van.id,
        van.name,
        orders,
        products,
        callRequests,
        scopedFilters
      ),
    [van.id, van.name, orders, products, callRequests, scopedFilters]
  );

  const todayInsights = useMemo(
    () =>
      generateVanInsights(
        van.id,
        van.name,
        orders,
        products,
        callRequests,
        { ...scopedFilters, dateRange: 'today' }
      ),
    [van.id, van.name, orders, products, callRequests, scopedFilters]
  );

  const peakAnalysis = useMemo(
    () => calculatePeakHours(orders, products, scopedFilters),
    [orders, products, scopedFilters]
  );

  const forecasts = useMemo(
    () => forecastItemDemand(orders, products, scopedFilters),
    [orders, products, scopedFilters]
  );

  const prepRecommendations = useMemo(
    () =>
      generatePreparationRecommendations(
        orders,
        products,
        prepFeedback,
        scopedFilters
      ),
    [orders, products, prepFeedback, scopedFilters]
  );

  const handlePrepStatus = (
    recId: string,
    productId: string,
    productName: string,
    suggestedQuantity: number,
    status: PrepRecommendationStatus
  ) => {
    const res = recordPrepRecommendationFeedback({
      recommendationId: recId,
      vanId: van.id,
      productId,
      productName,
      suggestedQuantity,
      status,
    });
    if (!res.ok) {
      setFeedbackNotice(res.error ?? 'Could not record feedback.');
      return;
    }
    setFeedbackNotice(
      `Recorded "${status}" for ${productName} recommendation (inventory & orders remain unchanged).`
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FFF8F2] border border-[#FC8019]/25 text-[#FC8019] text-[11px] font-bold mb-1.5">
          <Sparkles className="w-3 h-3" />
          Scoped strictly to {van.name}
        </span>
        <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#242424]">
          Van Intelligence &amp; Prep Recommendations
        </h2>
        <p className="text-xs sm:text-sm text-neutral-500">
          Insights, forecasts, and preparation suggestions computed exclusively
          from {van.name}&apos;s recorded orders.
        </p>
      </div>

      {feedbackNotice && (
        <div
          role="status"
          className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 flex items-center justify-between gap-2 text-xs font-semibold text-emerald-800"
        >
          <span>{feedbackNotice}</span>
          <button
            type="button"
            onClick={() => setFeedbackNotice('')}
            className="underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Performance KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl border border-neutral-200 p-4">
          <p className="text-xs font-semibold text-neutral-500">
            Today&apos;s Orders
          </p>
          <p className="font-display text-2xl font-extrabold text-[#242424] mt-1">
            {todayInsights.totalOrders}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-neutral-200 p-4">
          <p className="text-xs font-semibold text-neutral-500">
            Avg Orders / Day
          </p>
          <p className="font-display text-2xl font-extrabold text-[#FC8019] mt-1">
            {vanInsights.averageOrdersPerDay}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-neutral-200 p-4">
          <p className="text-xs font-semibold text-neutral-500">
            Avg Order Value
          </p>
          <p className="font-display text-2xl font-extrabold text-[#242424] mt-1">
            ₹{vanInsights.averageOrderValue}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-neutral-200 p-4">
          <p className="text-xs font-semibold text-neutral-500">
            Peak Operating Hours
          </p>
          <p className="font-display text-sm sm:text-base font-extrabold text-[#0F8A45] mt-1.5">
            {vanInsights.peakOperatingPeriod}
          </p>
        </div>
      </div>

      {/* Plain-Language Suggestions */}
      <div className="rounded-2xl bg-[#FFF8F2] border border-[#FC8019]/25 p-5 space-y-2.5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#FC8019] flex items-center gap-1.5">
          <Lightbulb className="w-4 h-4" />
          Smart Suggestions for {van.name}
        </h3>
        <ul className="space-y-1.5 text-xs sm:text-sm text-[#242424] font-medium">
          {vanInsights.suggestions.map((s) => (
            <li key={s}>• {s}</li>
          ))}
        </ul>
      </div>

      {/* Smart Food Preparation Recommendations */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ChefHat className="w-5 h-5 text-[#FC8019]" />
            <div>
              <h3 className="font-display text-base font-extrabold text-[#242424]">
                Smart Food Preparation Recommendations
              </h3>
              <p className="text-xs text-neutral-500">
                Advisory prep targets based on historical order patterns.
                Accepting never auto-changes inventory or creates orders.
              </p>
            </div>
          </div>
        </div>

        {prepRecommendations.length === 0 ? (
          <div className="rounded-xl border border-dashed border-neutral-300 bg-[#F5F5F5]/60 p-6 text-center text-xs text-neutral-500">
            Insufficient historical order data for preparation recommendations
            (requires at least 3 historical orders per item).
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {prepRecommendations.map((rec) => (
              <div
                key={rec.recommendationId}
                className="rounded-xl border border-neutral-200 p-4 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-display text-base font-extrabold text-[#242424]">
                      {rec.productName}
                    </h4>
                    <span className="px-2 py-0.5 rounded-full bg-[#FFF8F2] border border-[#FC8019]/25 text-[11px] font-bold text-[#FC8019]">
                      {rec.confidence} confidence
                    </span>
                  </div>
                  <p className="text-xs font-bold text-[#0F8A45]">
                    Suggested Prep: ~{rec.suggestedQuantity} units (Expected
                    demand: {rec.expectedDemand})
                  </p>
                  <p className="text-xs text-neutral-600">{rec.reason}</p>
                </div>

                <div className="pt-2 border-t border-neutral-100 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-neutral-500">
                    Status:{' '}
                    <span className="text-[#242424]">{rec.feedbackStatus}</span>
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        handlePrepStatus(
                          rec.recommendationId,
                          rec.productId,
                          rec.productName,
                          rec.suggestedQuantity,
                          'Accepted'
                        )
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                        rec.feedbackStatus === 'Accepted'
                          ? 'bg-[#FC8019] text-white border-[#FC8019]'
                          : 'bg-white border-neutral-200 text-[#242424] hover:border-[#FC8019]'
                      }`}
                    >
                      <Check className="w-3 h-3" />
                      Accept
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handlePrepStatus(
                          rec.recommendationId,
                          rec.productId,
                          rec.productName,
                          rec.suggestedQuantity,
                          'Completed'
                        )
                      }
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                        rec.feedbackStatus === 'Completed'
                          ? 'bg-[#0F8A45] text-white border-[#0F8A45]'
                          : 'bg-white border-neutral-200 text-[#242424] hover:border-emerald-500'
                      }`}
                    >
                      Completed
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handlePrepStatus(
                          rec.recommendationId,
                          rec.productId,
                          rec.productName,
                          rec.suggestedQuantity,
                          'Ignored'
                        )
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                        rec.feedbackStatus === 'Ignored'
                          ? 'bg-neutral-700 text-white border-neutral-700'
                          : 'bg-white border-neutral-200 text-neutral-500 hover:bg-neutral-100'
                      }`}
                    >
                      <XCircle className="w-3 h-3" />
                      Ignore
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Menu Performance & Peak Hours */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[#FC8019]" />
            <h3 className="font-display text-base font-extrabold text-[#242424]">
              Menu Performance (Top Items)
            </h3>
          </div>
          <HorizontalBarList
            items={vanInsights.bestItems.slice(0, 6).map((item) => ({
              label: item.productName,
              subLabel: item.category,
              value: item.unitsSold,
              displayValue: `${item.unitsSold} sold (₹${item.grossRevenue})`,
            }))}
            emptyMessage="No completed or active item sales recorded yet."
          />
        </div>

        <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#FC8019]" />
            <h3 className="font-display text-base font-extrabold text-[#242424]">
              Orders by Campus Time Window
            </h3>
          </div>
          <HorizontalBarList
            items={peakAnalysis.periods.map((p) => ({
              label: p.label,
              subLabel: p.windowLabel,
              value: p.orderCount,
              displayValue: `${p.orderCount} orders`,
            }))}
          />
        </div>
      </div>

      {/* Predicted Upcoming Demand Table */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-3">
        <h3 className="font-display text-base font-extrabold text-[#242424]">
          Upcoming Demand Forecast ({van.name})
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {forecasts.slice(0, 6).map((f) => (
            <div
              key={f.productId}
              className="rounded-xl bg-[#F5F5F5] p-3 space-y-1"
            >
              <p className="font-bold text-[#242424]">{f.productName}</p>
              <p className="font-extrabold text-[#FC8019]">
                {f.insufficientData
                  ? 'Insufficient data for reliable prediction'
                  : `~${f.predictedQuantity} units (${f.confidence})`}
              </p>
              <p className="text-[11px] text-neutral-500">
                Historical total: {f.historicalTotalUnits} units
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Scoped Operator Analytics Assistant */}
      <AnalyticsAssistantPanel scope="operator" scopedVanId={van.id} />
    </div>
  );
}
