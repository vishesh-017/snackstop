import { createContext } from 'react';
import type { BackendMode } from '../lib/supabase';
import type {
  AccountStatus,
  AdminAuditLog,
  AdminSession,
  CallRequest,
  CallRequestStatus,
  CampusLocation,
  Cart,
  CartItem,
  ManagedCampusLocation,
  OperatorSession,
  Order,
  OrderActor,
  OrderNotification,
  OrderStatus,
  PaymentMethod,
  PickupLocation,
  PickupSlot,
  PlatformConfig,
  PrepRecommendationFeedback,
  PrepRecommendationStatus,
  Product,
  SelectedCustomisation,
  User,
  UserRole,
  Van,
  VanApprovalStatus,
  VanAvailability,
} from '../types/snackstop';

export interface PendingVanSwitch {
  product: Product;
  quantity: number;
  selectedCustomisations: SelectedCustomisation[];
}

export interface OrderActionResult {
  ok: boolean;
  error?: string;
  order?: Order;
}

export interface CallRequestActionResult {
  ok: boolean;
  error?: string;
  request?: CallRequest;
}

export interface AdminActionResult {
  ok: boolean;
  error?: string;
}

export interface StudentSession {
  studentId: string;
  name: string;
  email: string;
  loggedInAt: string;
}

export interface SnackStopContextValue {
  backendMode: BackendMode;
  role: UserRole;
  setRole: (role: UserRole) => void;
  studentSession: StudentSession | null;
  registerStudent: (params: {
    name: string;
    email: string;
    campusZone: string;
    phone?: string;
  }) => { ok: boolean; error?: string; user?: User };
  loginStudent: (params: { email: string }) => {
    ok: boolean;
    error?: string;
    user?: User;
  };
  logoutStudent: () => void;

  operatorSession: OperatorSession | null;
  loginOperator: (params: {
    email: string;
    partnerName?: string;
    vanId: string;
  }) => { ok: boolean; error?: string };
  registerOperator: (params: {
    name: string;
    email: string;
    phone: string;
    vanName: string;
    vanDescription: string;
    categories: string[];
    operatingHours: string;
    currentLocation: string;
  }) => { ok: boolean; error?: string; operator?: User; van?: Van };
  logoutOperator: () => void;

  adminSession: AdminSession | null;
  loginAdmin: (params: { email: string; name?: string }) => void;
  logoutAdmin: () => void;

  users: User[];
  activeStudentId: string;
  setActiveStudentId: (studentId: string) => void;
  activeStudent: User | undefined;

  selectedLocation: CampusLocation;
  setSelectedLocationById: (locationId: string) => void;
  campusLocations: ManagedCampusLocation[];
  enabledCampusLocations: ManagedCampusLocation[];
  searchQuery: string;
  setSearchQuery: (query: string) => void;

  vans: Van[];
  approvedVans: Van[];
  products: Product[];
  updateVanProfile: (
    vanId: string,
    patch: Partial<Van>
  ) => AdminActionResult;
  updateVanAvailabilityAndLocation: (params: {
    vanId: string;
    availability?: VanAvailability;
    currentLocation?: string;
  }) => AdminActionResult;

  addMenuProduct: (
    product: Omit<Product, 'id' | 'vanName'>
  ) => { ok: boolean; error?: string; product?: Product };
  updateMenuProduct: (
    productId: string,
    patch: Partial<Product>
  ) => AdminActionResult;
  toggleProductAvailability: (productId: string) => AdminActionResult;
  deleteMenuProduct: (productId: string) => AdminActionResult;

  cart: Cart;
  cartItems: CartItem[];
  totalCartCount: number;
  cartSubtotal: number;
  isCartDrawerOpen: boolean;
  setIsCartDrawerOpen: (open: boolean) => void;
  pendingVanSwitch: PendingVanSwitch | null;
  confirmVanSwitch: () => void;
  cancelVanSwitch: () => void;
  addToCart: (
    product: Product,
    quantity?: number,
    selectedCustomisations?: SelectedCustomisation[]
  ) => void;
  incrementCartLine: (lineId: string) => void;
  decrementCartLine: (lineId: string) => void;
  removeCartLine: (lineId: string) => void;
  decrementProductDefaultOrLatest: (productId: string) => void;
  clearCart: () => void;
  getProductQuantity: (productId: string) => number;
  isProductAvailable: (productId: string) => boolean;
  cartHasUnavailableItems: boolean;

  getVanDistance: (van: Van) => number;
  filteredVans: Van[];
  filteredProducts: Product[];

  orders: Order[];
  getOrderById: (orderId: string) => Order | undefined;
  placeOrder: (params: {
    pickupLocation: PickupLocation;
    pickupSlot: PickupSlot;
    paymentMethod: PaymentMethod;
  }) => OrderActionResult;
  updateOrderStatus: (params: {
    orderId: string;
    nextStatus: OrderStatus;
    updatedBy: OrderActor;
    enteredPickupCode?: string;
    rejectionReason?: string;
  }) => OrderActionResult;
  cancelStudentOrder: (orderId: string) => OrderActionResult;

  callRequests: CallRequest[];
  getCallRequestById: (requestId: string) => CallRequest | undefined;
  getActiveCallForVan: (vanId: string) => CallRequest | undefined;
  submitCallRequest: (params: {
    vanId: string;
    requestedLocation: string;
  }) => CallRequestActionResult;
  updateCallRequestStatus: (params: {
    requestId: string;
    nextStatus: CallRequestStatus;
    updatedBy: OrderActor;
  }) => CallRequestActionResult;
  cancelCallRequest: (requestId: string) => CallRequestActionResult;

  notifications: OrderNotification[];
  studentNotifications: OrderNotification[];
  operatorNotifications: OrderNotification[];
  adminNotifications: OrderNotification[];
  unreadNotificationCount: number;
  unreadOperatorNotificationCount: number;
  unreadAdminNotificationCount: number;
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: (audience?: 'student' | 'operator' | 'admin') => void;
  latestToastNotification: OrderNotification | null;
  dismissToastNotification: () => void;

  platformConfig: PlatformConfig;
  auditLogs: AdminAuditLog[];
  prepFeedback: PrepRecommendationFeedback[];
  recordPrepRecommendationFeedback: (params: {
    recommendationId: string;
    vanId: string;
    productId: string;
    productName: string;
    suggestedQuantity: number;
    status: PrepRecommendationStatus;
  }) => AdminActionResult;
  includeTestSamplesInIntel: boolean;
  setIncludeTestSamplesInIntel: (include: boolean) => void;
  seedDevSampleOrders: () => AdminActionResult;
  clearDevSampleOrders: () => AdminActionResult;
  devSampleOrdersCount: number;

  // Admin Operations (protected by RBAC in data layer)
  adminSetStudentStatus: (
    studentId: string,
    status: AccountStatus,
    reason: string
  ) => AdminActionResult;
  adminSetOperatorStatus: (
    operatorId: string,
    status: AccountStatus,
    reason: string
  ) => AdminActionResult;
  adminAddFoodVan: (params: {
    name: string;
    description: string;
    categories: string[];
    operatingHours: string;
    currentLocation: string;
    operatorId: string;
    coverImage: string;
    contactPhone: string;
    contactEmail: string;
  }) => AdminActionResult & { van?: Van };
  adminUpdateFoodVan: (
    vanId: string,
    patch: Partial<Van>,
    reason?: string
  ) => AdminActionResult;
  adminSetVanApproval: (
    vanId: string,
    approvalStatus: VanApprovalStatus,
    reason: string
  ) => AdminActionResult;
  adminUpdateMenuProduct: (
    productId: string,
    patch: Partial<Product>,
    reason?: string
  ) => AdminActionResult;
  adminCorrectOrder: (
    orderId: string,
    nextStatus: OrderStatus,
    reason: string
  ) => OrderActionResult;
  adminCorrectCallRequest: (
    requestId: string,
    nextStatus: CallRequestStatus,
    reason: string
  ) => CallRequestActionResult;
  adminAddCampusLocation: (
    name: string,
    areaDetail: string
  ) => AdminActionResult;
  adminUpdateCampusLocation: (
    locationId: string,
    patch: Partial<ManagedCampusLocation>
  ) => AdminActionResult;
  adminToggleCampusLocation: (
    locationId: string,
    reason?: string
  ) => AdminActionResult;
  adminUpdatePlatformConfig: (
    patch: Partial<PlatformConfig>,
    reason: string
  ) => AdminActionResult;
}

export const SnackStopContext = createContext<SnackStopContextValue | undefined>(
  undefined
);
