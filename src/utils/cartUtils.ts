import { generateSecurePickupCode } from './security';
import type {
  CartItem,
  Order,
  OrderItem,
  PaymentMethod,
  PickupLocation,
  PickupSlot,
  Product,
  SelectedCustomisation,
  Van,
} from '../types/snackstop';

/**
 * Resolve default selected customisations for a product (used when quick-adding from cards).
 */
export function getDefaultCustomisations(
  product: Product
): SelectedCustomisation[] {
  if (!product.customisations || product.customisations.length === 0) {
    return [];
  }

  const defaults: SelectedCustomisation[] = [];
  for (const group of product.customisations) {
    if (group.type === 'single') {
      const chosen =
        group.options.find((opt) => opt.isDefault) ?? group.options[0];
      if (chosen) {
        defaults.push({
          groupId: group.id,
          groupTitle: group.title,
          optionId: chosen.id,
          optionLabel: chosen.label,
          priceDelta: chosen.priceDelta,
        });
      }
    } else {
      for (const opt of group.options) {
        if (opt.isDefault) {
          defaults.push({
            groupId: group.id,
            groupTitle: group.title,
            optionId: opt.id,
            optionLabel: opt.label,
            priceDelta: opt.priceDelta,
          });
        }
      }
    }
  }
  return defaults;
}

/**
 * Create a deterministic cart line ID from product ID + sorted customisation IDs.
 * Identical customisations merge quantities; different customisations become distinct lines.
 */
export function buildCartLineId(
  productId: string,
  selected: SelectedCustomisation[]
): string {
  if (selected.length === 0) {
    return `${productId}__default`;
  }
  const key = [...selected]
    .sort((a, b) =>
      `${a.groupId}:${a.optionId}`.localeCompare(`${b.groupId}:${b.optionId}`)
    )
    .map((c) => `${c.groupId}=${c.optionId}`)
    .join('|');
  return `${productId}__${key}`;
}

export function calculateUnitPrice(
  basePrice: number,
  selected: SelectedCustomisation[]
): number {
  const extras = selected.reduce((sum, item) => sum + item.priceDelta, 0);
  return basePrice + extras;
}

export function formatCustomisationSummary(
  selected: SelectedCustomisation[]
): string {
  if (selected.length === 0) return '';
  return selected
    .map((c) =>
      c.priceDelta > 0 ? `${c.optionLabel} (+₹${c.priceDelta})` : c.optionLabel
    )
    .join(' • ');
}

export function generateDemoOrderId(): string {
  const randomDigits = Math.floor(1000 + Math.random() * 9000);
  const timeSuffix = Date.now().toString().slice(-3);
  return `SS-${timeSuffix}${randomDigits}`;
}

export function generateDemoPickupCode(): string {
  return generateSecurePickupCode();
}

export function createOrderRecord(params: {
  van: Van;
  items: CartItem[];
  subtotal: number;
  studentLocationLabel: string;
  pickupLocation: PickupLocation;
  pickupSlot: PickupSlot;
  paymentMethod: PaymentMethod;
}): Order {
  const now = new Date().toISOString();
  const orderId = generateDemoOrderId();

  const orderItems: OrderItem[] = params.items.map((item) => ({
    lineId: item.lineId,
    productId: item.product.id,
    productName: item.product.name,
    vanId: item.product.vanId,
    vanName: item.product.vanName,
    quantity: item.quantity,
    basePrice: item.product.price,
    unitPrice: item.unitPrice,
    lineTotal: item.lineTotal,
    selectedCustomisations: item.selectedCustomisations,
    image: item.product.image,
  }));

  return {
    id: orderId,
    orderId,
    studentId: 'student-nirma-demo',
    studentLabel: 'Campus Student (#NU-204)',
    pickupCode: generateDemoPickupCode(),
    vanId: params.van.id,
    vanName: params.van.name,
    vanSpotNote: params.van.spotNote,
    studentLocationLabel: params.studentLocationLabel,
    pickupLocation: params.pickupLocation,
    pickupSlot: params.pickupSlot,
    pickupTime: params.pickupSlot.label,
    paymentMethod: params.paymentMethod,
    items: orderItems,
    subtotal: params.subtotal,
    totalAmount: params.subtotal,
    status: 'Order Placed',
    currentStatus: 'Order Placed',
    createdAt: now,
    acceptedAt: null,
    preparingAt: null,
    readyAt: null,
    pickedUpAt: null,
    completedAt: null,
    rejectedAt: null,
    cancelledAt: null,
    statusHistory: [
      {
        previousStatus: null,
        newStatus: 'Order Placed',
        timestamp: now,
        updatedBy: 'student',
        note: 'Order placed via SnackStop checkout',
      },
    ],
    isDemo: true,
  };
}
