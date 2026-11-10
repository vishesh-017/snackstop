import { describe, expect, it } from 'vitest';
import { NEARBY_VANS, VAN_MENU_PRODUCTS } from '../data/snackstopData';
import type { Order } from '../types/snackstop';
import { buildDevSampleOrders } from '../utils/devSampleOrders';
import {
  calculatePeakHours,
  calculatePopularItems,
  cleanAndFilterOrders,
  forecastItemDemand,
  generateStudentRecommendations,
} from '../utils/demandIntelligence';

describe('Demand Intelligence & Statistical Forecasting', () => {
  it('excludes test samples by default, removes duplicate order IDs, and isolates cancelled orders', () => {
    const devSamples = buildDevSampleOrders();
    const realSample: Order = {
      ...devSamples[0],
      id: 'SS-REAL-1',
      orderId: 'SS-REAL-1',
      isTestSample: false,
      currentStatus: 'Completed',
      status: 'Completed',
    };
    const duplicateReal: Order = { ...realSample };
    const cancelledReal: Order = {
      ...realSample,
      id: 'SS-CANCEL-1',
      orderId: 'SS-CANCEL-1',
      currentStatus: 'Order Cancelled',
      status: 'Order Cancelled',
    };

    const dataset = cleanAndFilterOrders(
      [realSample, duplicateReal, cancelledReal, ...devSamples],
      VAN_MENU_PRODUCTS,
      { includeTestSamples: false }
    );

    expect(dataset.duplicateIdsRemoved).toBe(1);
    expect(dataset.excludedTestOrders).toBe(devSamples.length);
    expect(dataset.validOrders).toHaveLength(1);
    expect(dataset.failedOrders).toHaveLength(1);
  });

  it('flags insufficient data when history is sparse and generates forecasts when multi-day data exists', () => {
    const sparseForecast = forecastItemDemand([], VAN_MENU_PRODUCTS, {
      vanId: NEARBY_VANS[0].id,
    });
    expect(sparseForecast.length).toBeGreaterThan(0);
    expect(sparseForecast[0].confidence).toBe('Insufficient Data');
    expect(sparseForecast[0].predictedQuantity).toBeNull();

    const devSamples = buildDevSampleOrders();
    const richForecast = forecastItemDemand(devSamples, VAN_MENU_PRODUCTS, {
      vanId: NEARBY_VANS[0].id,
      includeTestSamples: true,
    });
    const hasNumericForecast = richForecast.some(
      (f) => f.predictedQuantity !== null && f.confidence !== 'Insufficient Data'
    );
    expect(hasNumericForecast).toBe(true);

    const peaks = calculatePeakHours(devSamples, VAN_MENU_PRODUCTS, {
      includeTestSamples: true,
    });
    expect(peaks.totalAnalysed).toBeGreaterThan(0);
    expect(peaks.peakPeriod).not.toBeNull();

    const popular = calculatePopularItems(devSamples, VAN_MENU_PRODUCTS, {
      includeTestSamples: true,
    });
    expect(popular.length).toBeGreaterThan(0);
    expect(popular[0].unitsSold).toBeGreaterThanOrEqual(popular[popular.length - 1].unitsSold);
  });

  it('respects van availability and disabled product flags in student recommendations', () => {
    const closedVans = NEARBY_VANS.map((v, idx) =>
      idx === 0 ? { ...v, availability: 'Closed' as const } : v
    );
    const disabledProducts = VAN_MENU_PRODUCTS.map((p, idx) =>
      idx === 0 ? { ...p, isAvailable: false } : p
    );

    const recs = generateStudentRecommendations(
      [],
      closedVans,
      disabledProducts,
      false
    );
    const closedVanId = closedVans[0].id;
    const disabledProductId = disabledProducts[0].id;

    expect(
      recs.popularAroundCampus.every(
        (p) => p.vanId !== closedVanId && p.id !== disabledProductId
      )
    ).toBe(true);
  });
});
