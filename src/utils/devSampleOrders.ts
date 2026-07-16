import { NEARBY_VANS, PICKUP_LOCATIONS, VAN_MENU_PRODUCTS } from '../data/snackstopData';
import type { Order } from '../types/snackstop';

/**
 * Generates clearly flagged development-only sample orders (`isTestSample: true`)
 * across multiple days and campus time periods so forecasting, heatmaps, and trends
 * can be demonstrated and tested without polluting real user production metrics.
 */
export function buildDevSampleOrders(): Order[] {
  const now = new Date();
  const sampleSpecs: {
    vanId: string;
    productId: string;
    qty: number;
    daysAgo: number;
    hour: number;
    locationIdx: number;
    payment: 'UPI (Demo)' | 'Pay at Pickup' | 'Cash at Pickup';
    status: Order['currentStatus'];
    studentId: string;
  }[] = [
    { vanId: 'the-frankie-stop', productId: 'tfs-veg-frankie', qty: 3, daysAgo: 0, hour: 12, locationIdx: 0, payment: 'UPI (Demo)', status: 'Completed', studentId: 'student-nirma-demo' },
    { vanId: 'the-frankie-stop', productId: 'tfs-veg-frankie', qty: 2, daysAgo: 1, hour: 13, locationIdx: 0, payment: 'Pay at Pickup', status: 'Completed', studentId: 'student-riya-patel' },
    { vanId: 'the-frankie-stop', productId: 'tfs-veg-frankie', qty: 4, daysAgo: 2, hour: 12, locationIdx: 2, payment: 'UPI (Demo)', status: 'Completed', studentId: 'student-kabir-shah' },
    { vanId: 'the-frankie-stop', productId: 'tfs-veg-frankie', qty: 2, daysAgo: 3, hour: 13, locationIdx: 0, payment: 'Cash at Pickup', status: 'Picked Up', studentId: 'student-nirma-demo' },
    { vanId: 'the-frankie-stop', productId: 'tfs-cheese-masala-frankie', qty: 2, daysAgo: 0, hour: 13, locationIdx: 0, payment: 'UPI (Demo)', status: 'Completed', studentId: 'student-riya-patel' },
    { vanId: 'the-frankie-stop', productId: 'tfs-cheese-masala-frankie', qty: 3, daysAgo: 1, hour: 18, locationIdx: 1, payment: 'UPI (Demo)', status: 'Completed', studentId: 'student-kabir-shah' },
    { vanId: 'the-frankie-stop', productId: 'tfs-cheese-masala-frankie', qty: 2, daysAgo: 2, hour: 17, locationIdx: 1, payment: 'Pay at Pickup', status: 'Completed', studentId: 'student-nirma-demo' },
    { vanId: 'the-frankie-stop', productId: 'tfs-cold-coffee', qty: 3, daysAgo: 0, hour: 15, locationIdx: 2, payment: 'UPI (Demo)', status: 'Completed', studentId: 'student-riya-patel' },
    { vanId: 'the-frankie-stop', productId: 'tfs-cold-coffee', qty: 2, daysAgo: 1, hour: 16, locationIdx: 2, payment: 'UPI (Demo)', status: 'Completed', studentId: 'student-nirma-demo' },
    { vanId: 'the-frankie-stop', productId: 'tfs-cold-coffee', qty: 3, daysAgo: 2, hour: 15, locationIdx: 0, payment: 'Pay at Pickup', status: 'Completed', studentId: 'student-kabir-shah' },
    { vanId: 'campus-bites', productId: 'cb-cheese-burger', qty: 2, daysAgo: 0, hour: 13, locationIdx: 2, payment: 'UPI (Demo)', status: 'Completed', studentId: 'student-kabir-shah' },
    { vanId: 'campus-bites', productId: 'cb-cheese-burger', qty: 3, daysAgo: 1, hour: 14, locationIdx: 2, payment: 'Cash at Pickup', status: 'Completed', studentId: 'student-nirma-demo' },
    { vanId: 'campus-bites', productId: 'cb-cheese-burger', qty: 2, daysAgo: 3, hour: 13, locationIdx: 0, payment: 'UPI (Demo)', status: 'Completed', studentId: 'student-riya-patel' },
    { vanId: 'chai-and-crunch', productId: 'cc-samosa-chai-combo', qty: 4, daysAgo: 0, hour: 18, locationIdx: 1, payment: 'UPI (Demo)', status: 'Completed', studentId: 'student-riya-patel' },
    { vanId: 'chai-and-crunch', productId: 'cc-samosa-chai-combo', qty: 3, daysAgo: 1, hour: 19, locationIdx: 1, payment: 'Pay at Pickup', status: 'Completed', studentId: 'student-nirma-demo' },
    { vanId: 'chai-and-crunch', productId: 'cc-samosa-chai-combo', qty: 3, daysAgo: 2, hour: 17, locationIdx: 1, payment: 'UPI (Demo)', status: 'Order Cancelled', studentId: 'student-kabir-shah' },
  ];

  return sampleSpecs.map((spec, idx) => {
    const van = NEARBY_VANS.find((v) => v.id === spec.vanId) ?? NEARBY_VANS[0];
    const prod =
      VAN_MENU_PRODUCTS.find((p) => p.id === spec.productId) ??
      VAN_MENU_PRODUCTS[0];
    const loc = PICKUP_LOCATIONS[spec.locationIdx] ?? PICKUP_LOCATIONS[0];

    const created = new Date(now);
    created.setDate(now.getDate() - spec.daysAgo);
    created.setHours(spec.hour, 15 + (idx % 30), 0, 0);

    const accepted = new Date(created.getTime() + 2 * 60000).toISOString();
    const preparing = new Date(created.getTime() + 4 * 60000).toISOString();
    const ready = new Date(created.getTime() + 11 * 60000).toISOString();
    const pickedUp = new Date(created.getTime() + 15 * 60000).toISOString();
    const completed = new Date(created.getTime() + 16 * 60000).toISOString();
    const createdIso = created.toISOString();

    const lineTotal = prod.price * spec.qty;
    const orderId = `SS-DEV-${100 + idx}`;

    return {
      id: orderId,
      orderId,
      studentId: spec.studentId,
      studentLabel: `Dev Sample Student`,
      pickupCode: `D${100 + idx}`,
      vanId: van.id,
      vanName: van.name,
      vanSpotNote: van.spotNote,
      studentLocationLabel: loc.label,
      pickupLocation: loc,
      pickupSlot: {
        id: 'asap',
        label: 'ASAP (approximately 15–20 minutes)',
        estimateNote: 'Development sample order',
        isDemoEstimate: true,
      },
      pickupTime: 'ASAP (approximately 15–20 minutes)',
      paymentMethod: spec.payment,
      items: [
        {
          lineId: `${prod.id}__dev`,
          productId: prod.id,
          productName: prod.name,
          vanId: van.id,
          vanName: van.name,
          quantity: spec.qty,
          basePrice: prod.price,
          unitPrice: prod.price,
          lineTotal,
          selectedCustomisations: [],
          image: prod.image,
        },
      ],
      subtotal: lineTotal,
      totalAmount: lineTotal,
      status: spec.status,
      currentStatus: spec.status,
      createdAt: createdIso,
      acceptedAt: spec.status === 'Order Cancelled' ? null : accepted,
      preparingAt: spec.status === 'Order Cancelled' ? null : preparing,
      readyAt: spec.status === 'Order Cancelled' ? null : ready,
      pickedUpAt:
        spec.status === 'Completed' || spec.status === 'Picked Up'
          ? pickedUp
          : null,
      completedAt: spec.status === 'Completed' ? completed : null,
      rejectedAt: null,
      cancelledAt: spec.status === 'Order Cancelled' ? createdIso : null,
      statusHistory: [
        {
          previousStatus: null,
          newStatus: 'Order Placed',
          timestamp: createdIso,
          updatedBy: 'student',
          note: 'Development sample record (excluded from production metrics by default)',
        },
      ],
      isDemo: true,
      isTestSample: true,
    };
  });
}
