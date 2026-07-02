export type UserRole = 'student' | 'operator' | 'admin';

export type AccountStatus =
  | 'Active'
  | 'Suspended'
  | 'Pending Approval'
  | 'Rejected';

export type VanApprovalStatus =
  | 'Approved'
  | 'Pending Approval'
  | 'Rejected'
  | 'Suspended';

export type VanAvailability = 'Open' | 'Closed' | 'Temporarily Unavailable';

export type VanStatus = VanAvailability | 'Opens later';

export type MenuCategory =
  | 'All Items'
  | 'Frankies & Rolls'
  | 'Burgers'
  | 'Sandwiches'
  | 'Quick Bites'
  | 'Beverages'
  | 'Combos';

export type ProductCategory = Exclude<MenuCategory, 'All Items'>;

export interface User {
  id: string;
  userId: string;
  name: string;
  email: string;
  role: 'student' | 'operator';
  accountStatus: AccountStatus;
  createdAt: string;
  vanId?: string;
  campusZone?: string;
  phone?: string;
}

export interface CampusLocation {
  id: string;
  label: string;
  shortLabel: string;
  campusName: string;
  areaDetail: string;
  pickupNote: string;
}

export interface ManagedCampusLocation {
  id: string;
  name: string;
  areaDetail: string;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PickupLocation {
  id: string;
  label: string;
  bayHint: string;
}

export interface PickupSlot {
  id: string;
  label: string;
  estimateNote: string;
  isDemoEstimate: true;
}

export type PaymentMethod =
  | 'UPI (Demo)'
  | 'Pay at Pickup'
  | 'Cash at Pickup';

export interface VanContactDetails {
  phone: string;
  email: string;
}

export interface Van {
  id: string;
  vanId: string;
  operatorId: string;
  name: string;
  category: string;
  categories: string[];
  description: string;
  logo: string;
  coverImage: string;
  image: string;
  contactDetails: VanContactDetails;
  operatingHours: string;
  serviceWindow: string;
  currentLocation: string;
  location: string;
  pickupLocationId: string;
  spotNote: string;
  availability: VanAvailability;
  approvalStatus: VanApprovalStatus;
  status: VanStatus;
  supportedPaymentMethods: PaymentMethod[];
  lastLocationUpdatedAt: string;
  distanceMeters: number;
  distanceByLocation?: Record<string, number>;
  rating: string;
  prepTime: string;
  isVegOnly?: boolean;
  menuItems?: Product[];
}

export type FoodVan = Van;

export interface CustomisationOption {
  id: string;
  label: string;
  priceDelta: number;
  isDefault?: boolean;
}

export interface ProductCustomisation {
  id: string;
  title: string;
  type: 'single' | 'multiple';
  required?: boolean;
  options: CustomisationOption[];
}

export interface SelectedCustomisation {
  groupId: string;
  groupTitle: string;
  optionId: string;
  optionLabel: string;
  priceDelta: number;
}

export interface Product {
  id: string;
  vanId: string;
  vanName: string;
  name: string;
  category: ProductCategory;
  price: number;
  isVeg: boolean;
  image: string;
  description: string;
  tag?: string;
  customisations?: ProductCustomisation[];
  isAvailable: boolean;
  approvalStatus?: 'Approved' | 'Pending Approval' | 'Disabled';
}

export type FoodProduct = Product;

export interface CartItem {
  lineId: string;
  product: Product;
  quantity: number;
  selectedCustomisations: SelectedCustomisation[];
  unitPrice: number;
  lineTotal: number;
}

export interface Cart {
  items: CartItem[];
  vanId: string | null;
  vanName: string | null;
  itemCount: number;
  subtotal: number;
}

export type OrderStatus =
  | 'Order Placed'
  | 'Order Accepted'
  | 'Preparing Food'
  | 'Ready for Pickup'
  | 'Picked Up'
  | 'Completed'
  | 'Order Rejected'
  | 'Order Cancelled';

export type OrderActor = 'student' | 'operator' | 'admin' | 'system';

export interface StatusHistoryEntry {
  previousStatus: OrderStatus | null;
  newStatus: OrderStatus;
  timestamp: string;
  updatedBy: OrderActor;
  note?: string;
}

export interface OrderItem {
  lineId: string;
  productId: string;
  productName: string;
  vanId: string;
  vanName: string;
  quantity: number;
  basePrice: number;
  unitPrice: number;
  lineTotal: number;
  selectedCustomisations: SelectedCustomisation[];
  image: string;
}

export interface Order {
  id: string;
  orderId: string;
  studentId: string;
  studentLabel?: string;
  pickupCode: string;
  vanId: string;
  vanName: string;
  vanSpotNote: string;
  studentLocationLabel: string;
  pickupLocation: PickupLocation;
  pickupSlot: PickupSlot;
  pickupTime: string;
  paymentMethod: PaymentMethod;
  items: OrderItem[];
  subtotal: number;
  totalAmount: number;
  status: OrderStatus;
  currentStatus: OrderStatus;
  createdAt: string;
  acceptedAt: string | null;
  preparingAt: string | null;
  readyAt: string | null;
  pickedUpAt: string | null;
  completedAt: string | null;
  rejectedAt: string | null;
  cancelledAt: string | null;
  rejectionReason?: string;
  statusHistory: StatusHistoryEntry[];
  isDemo: true;
  isTestSample?: boolean;
}

export type PrepRecommendationStatus = 'Pending' | 'Accepted' | 'Ignored' | 'Completed';

export interface PrepRecommendationFeedback {
  recommendationId: string;
  vanId: string;
  productId: string;
  productName: string;
  suggestedQuantity: number;
  status: PrepRecommendationStatus;
  updatedAt: string;
}

export type CallRequestStatus =
  | 'Pending'
  | 'Accepted'
  | 'On the Way'
  | 'Arrived'
  | 'Rejected'
  | 'Cancelled';

export interface CallRequestHistoryEntry {
  previousStatus: CallRequestStatus | null;
  newStatus: CallRequestStatus;
  timestamp: string;
  updatedBy: OrderActor;
  note?: string;
}

export interface CallRequest {
  id: string;
  requestId: string;
  studentId: string;
  vanId: string;
  vanName: string;
  requestedLocation: string;
  currentLocation: string;
  status: CallRequestStatus;
  createdAt: string;
  acceptedAt: string | null;
  onTheWayAt: string | null;
  arrivedAt: string | null;
  rejectedAt: string | null;
  cancelledAt: string | null;
  statusHistory: CallRequestHistoryEntry[];
  isDemo: true;
}

export type NotificationAudience = 'student' | 'operator' | 'admin';

export type NotificationKind =
  | 'order'
  | 'call_request'
  | 'student_reg'
  | 'operator_reg'
  | 'van_approval'
  | 'system';

export interface OrderNotification {
  id: string;
  audience: NotificationAudience;
  kind: NotificationKind;
  orderId?: string;
  requestId?: string;
  vanId?: string;
  vanName: string;
  status: OrderStatus | CallRequestStatus | string;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
}

export interface OperatorSession {
  operatorId: string;
  partnerName: string;
  email: string;
  vanId: string;
  loggedInAt: string;
}

export interface AdminSession {
  adminId: string;
  name: string;
  email: string;
  role: 'admin';
  loggedInAt: string;
}

export type AuditEntityType =
  | 'student'
  | 'operator'
  | 'van'
  | 'menu_item'
  | 'location'
  | 'order'
  | 'call_request'
  | 'platform_settings';

export interface AdminAuditLog {
  auditId: string;
  adminId: string;
  adminEmail: string;
  action: string;
  entityType: AuditEntityType;
  entityId: string;
  reason?: string;
  details?: string;
  createdAt: string;
}

export interface PlatformSettingRecord {
  settingId: string;
  settingName: string;
  settingValue: string;
  updatedAt: string;
  updatedBy: string;
}

export interface PlatformConfig {
  platformName: string;
  platformLogo: string;
  primaryBrandColour: string;
  defaultCurrency: 'INR';
  allowStudentCancellationBeforeAccept: boolean;
  maxActiveCallRequestsPerVan: number;
  requireVanApprovalForNewVans: boolean;
  maintenanceMode: boolean;
  updatedAt: string;
  updatedBy: string;
}

export interface HowItWorksStep {
  stepNumber: string;
  title: string;
  description: string;
}
