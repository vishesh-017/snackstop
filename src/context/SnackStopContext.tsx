import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  CAMPUS_LOCATIONS,
  DEFAULT_LOCATION_ID,
  INITIAL_MANAGED_LOCATIONS,
  INITIAL_PLATFORM_CONFIG,
  INITIAL_USERS,
  NEARBY_VANS,
  STUDENT_FAVOURITE_IDS,
  VAN_MENU_PRODUCTS,
} from '../data/snackstopData';
import type {
  AccountStatus,
  AdminAuditLog,
  AdminSession,
  CallRequest,
  CallRequestStatus,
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
import {
  buildCartLineId,
  calculateUnitPrice,
  createOrderRecord,
  getDefaultCustomisations,
} from '../utils/cartUtils';
import {
  buildOperatorOrderNotification,
  buildStatusNotification,
  normalizeNotificationRecord,
  normalizeOrderRecord,
  transitionOrderStatus,
} from '../utils/orderLifecycle';
import {
  buildCallRequestNotification,
  createCallRequestRecord,
  transitionCallRequestStatus,
} from '../utils/callRequestLifecycle';
import {
  assertAdminSession,
  assertOperatorCanAct,
  assertStudentCanOrder,
  buildAdminSystemNotification,
  createAuditLogEntry,
} from '../utils/adminRBAC';
import { buildDevSampleOrders } from '../utils/devSampleOrders';
import { getBackendMode } from '../lib/supabase';
import {
  checkActionRateLimit,
  isValidEmail,
  resetActionRateLimit,
  sanitizeText,
} from '../utils/security';
import {
  SnackStopContext,
  type AdminActionResult,
  type CallRequestActionResult,
  type OrderActionResult,
  type PendingVanSwitch,
  type SnackStopContextValue,
  type StudentSession,
} from './snackStopContextDef';

const STORAGE_KEYS = {
  cart: 'snackstop_cart_v2',
  orders: 'snackstop_orders_v2',
  notifications: 'snackstop_notifications_v2',
  location: 'snackstop_location_v2',
  vans: 'snackstop_vans_v4',
  products: 'snackstop_products_v4',
  callRequests: 'snackstop_calls_v4',
  operatorSession: 'snackstop_operator_session_v4',
  adminSession: 'snackstop_admin_session_v5',
  users: 'snackstop_users_v5',
  managedLocations: 'snackstop_managed_locations_v5',
  platformConfig: 'snackstop_platform_config_v5',
  auditLogs: 'snackstop_audit_logs_v5',
  activeStudentId: 'snackstop_active_student_v5',
  prepFeedback: 'snackstop_prep_feedback_v6',
  includeTestIntel: 'snackstop_include_test_intel_v6',
  studentSession: 'snackstop_student_session_v7',
} as const;

const SYNC_CHANNEL_NAME = 'swiggy_snackstop_sync_v5';

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private browsing errors cleanly
  }
}

function readNormalizedOrders(): Order[] {
  const raw = readStorage<Array<Partial<Order>>>(STORAGE_KEYS.orders, []);
  if (!Array.isArray(raw)) return [];
  return raw.map(normalizeOrderRecord);
}

function readNormalizedNotifications(): OrderNotification[] {
  const raw = readStorage<Array<Partial<OrderNotification>>>(
    STORAGE_KEYS.notifications,
    []
  );
  if (!Array.isArray(raw)) return [];
  return raw.map(normalizeNotificationRecord);
}

function readStoredVans(): Van[] {
  const saved = readStorage<Van[] | null>(STORAGE_KEYS.vans, null);
  if (!Array.isArray(saved) || saved.length === 0) return NEARBY_VANS;
  return saved.map((v) => ({
    ...v,
    approvalStatus: v.approvalStatus ?? 'Approved',
    location: v.location ?? v.currentLocation,
    contactDetails: {
      phone: v.contactDetails?.phone?.replace(/\s*\(Demo\)/gi, '') ?? '',
      email: v.contactDetails?.email?.replace(/\.demo$/i, '.in') ?? '',
    },
  }));
}

function readStoredProducts(): Product[] {
  const saved = readStorage<Product[] | null>(STORAGE_KEYS.products, null);
  if (!Array.isArray(saved) || saved.length === 0) return VAN_MENU_PRODUCTS;
  return saved.map((p) => ({
    ...p,
    isAvailable: p.isAvailable ?? true,
    approvalStatus: p.approvalStatus ?? 'Approved',
  }));
}

function readStoredCalls(): CallRequest[] {
  const saved = readStorage<CallRequest[]>(STORAGE_KEYS.callRequests, []);
  return Array.isArray(saved) ? saved : [];
}

function readStoredUsers(): User[] {
  const saved = readStorage<User[] | null>(STORAGE_KEYS.users, null);
  if (!Array.isArray(saved) || saved.length === 0) return INITIAL_USERS;
  return saved.map((u) => {
    const cleanId = u.userId === 'student-nirma-demo' ? 'NU-STU-101' : u.userId;
    return {
      ...u,
      id: cleanId,
      userId: cleanId,
      email: u.email
        .replace(/@nirma\.demo$/i, '@nirmauni.ac.in')
        .replace(/@snackstop\.demo$/i, '@snackstop.in'),
      phone: u.phone?.replace(/\s*\(Demo\)/gi, ''),
    };
  });
}

function readStoredLocations(): ManagedCampusLocation[] {
  const saved = readStorage<ManagedCampusLocation[] | null>(
    STORAGE_KEYS.managedLocations,
    null
  );
  if (!Array.isArray(saved) || saved.length === 0) {
    return INITIAL_MANAGED_LOCATIONS;
  }
  return saved;
}

function readStoredConfig(): PlatformConfig {
  return readStorage<PlatformConfig>(
    STORAGE_KEYS.platformConfig,
    INITIAL_PLATFORM_CONFIG
  );
}

function readStoredAuditLogs(): AdminAuditLog[] {
  const saved = readStorage<AdminAuditLog[]>(STORAGE_KEYS.auditLogs, []);
  return Array.isArray(saved) ? saved : [];
}

function mapLocationToId(locationLabel: string): string {
  const lower = locationLabel.toLowerCase();
  if (lower.includes('hostel')) return 'nirma-hostel-area';
  if (lower.includes('canteen')) return 'nirma-canteen-side';
  if (lower.includes('academic')) return 'nirma-canteen-side';
  return 'nirma-main-gate';
}

export function SnackStopProvider({ children }: { children: ReactNode }) {
  const backendMode = useMemo(() => getBackendMode(), []);
  const [studentSession, setStudentSession] = useState<StudentSession | null>(
    () => readStorage<StudentSession | null>(STORAGE_KEYS.studentSession, null)
  );
  const [adminSession, setAdminSession] = useState<AdminSession | null>(() =>
    readStorage<AdminSession | null>(STORAGE_KEYS.adminSession, null)
  );
  const [operatorSession, setOperatorSession] =
    useState<OperatorSession | null>(() =>
      readStorage<OperatorSession | null>(STORAGE_KEYS.operatorSession, null)
    );
  const [role, setRole] = useState<UserRole>(() => {
    if (readStorage<AdminSession | null>(STORAGE_KEYS.adminSession, null)) {
      return 'admin';
    }
    if (
      readStorage<OperatorSession | null>(STORAGE_KEYS.operatorSession, null)
    ) {
      return 'operator';
    }
    return 'student';
  });

  const [users, setUsers] = useState<User[]>(() => readStoredUsers());
  const [activeStudentId, setActiveStudentId] = useState<string>(() => {
    const stored = readStorage<string>(STORAGE_KEYS.activeStudentId, 'NU-STU-101');
    return stored === 'student-nirma-demo' ? 'NU-STU-101' : stored;
  });
  const [locationId, setLocationId] = useState<string>(() => {
    const saved = readStorage<string>(
      STORAGE_KEYS.location,
      DEFAULT_LOCATION_ID
    );
    return CAMPUS_LOCATIONS.some((l) => l.id === saved)
      ? saved
      : DEFAULT_LOCATION_ID;
  });
  const [campusLocations, setCampusLocations] = useState<
    ManagedCampusLocation[]
  >(() => readStoredLocations());
  const [platformConfig, setPlatformConfig] = useState<PlatformConfig>(() =>
    readStoredConfig()
  );
  const [auditLogs, setAuditLogs] = useState<AdminAuditLog[]>(() =>
    readStoredAuditLogs()
  );
  const [prepFeedback, setPrepFeedback] = useState<
    PrepRecommendationFeedback[]
  >(() =>
    readStorage<PrepRecommendationFeedback[]>(STORAGE_KEYS.prepFeedback, [])
  );
  const [includeTestSamplesInIntel, setIncludeTestSamplesInIntel] =
    useState<boolean>(() =>
      readStorage<boolean>(STORAGE_KEYS.includeTestIntel, false)
    );

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [vans, setVans] = useState<Van[]>(() => readStoredVans());
  const [products, setProducts] = useState<Product[]>(() =>
    readStoredProducts()
  );
  const [cartItems, setCartItems] = useState<CartItem[]>(() =>
    readStorage<CartItem[]>(STORAGE_KEYS.cart, [])
  );
  const [orders, setOrders] = useState<Order[]>(() => readNormalizedOrders());
  const [callRequests, setCallRequests] = useState<CallRequest[]>(() =>
    readStoredCalls()
  );
  const [notifications, setNotifications] = useState<OrderNotification[]>(() =>
    readNormalizedNotifications()
  );
  const [latestToastNotification, setLatestToastNotification] =
    useState<OrderNotification | null>(null);
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState<boolean>(false);
  const [pendingVanSwitch, setPendingVanSwitch] =
    useState<PendingVanSwitch | null>(null);

  const channelRef = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.cart, cartItems);
  }, [cartItems]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.location, locationId);
  }, [locationId]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.activeStudentId, activeStudentId);
  }, [activeStudentId]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.operatorSession, operatorSession);
  }, [operatorSession]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.adminSession, adminSession);
  }, [adminSession]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.studentSession, studentSession);
  }, [studentSession]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.includeTestIntel, includeTestSamplesInIntel);
  }, [includeTestSamplesInIntel]);

  useEffect(() => {
    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel(SYNC_CHANNEL_NAME);
      channelRef.current = bc;
      bc.onmessage = (event) => {
        const data = event.data as
          | {
              type: 'STATE_SYNC';
              orders?: Order[];
              notifications?: OrderNotification[];
              vans?: Van[];
              products?: Product[];
              callRequests?: CallRequest[];
              users?: User[];
              campusLocations?: ManagedCampusLocation[];
              platformConfig?: PlatformConfig;
              auditLogs?: AdminAuditLog[];
              toast?: OrderNotification;
            }
          | undefined;
        if (data?.type === 'STATE_SYNC') {
          if (data.orders) setOrders(data.orders.map(normalizeOrderRecord));
          if (data.notifications)
            setNotifications(data.notifications.map(normalizeNotificationRecord));
          if (data.vans) setVans(data.vans);
          if (data.products) setProducts(data.products);
          if (data.callRequests) setCallRequests(data.callRequests);
          if (data.users) setUsers(data.users);
          if (data.campusLocations) setCampusLocations(data.campusLocations);
          if (data.platformConfig) setPlatformConfig(data.platformConfig);
          if (data.auditLogs) setAuditLogs(data.auditLogs);
          if (data.toast) setLatestToastNotification(data.toast);
        }
      };
    }

    const handleStorageEvent = (e: StorageEvent) => {
      if (e.key === STORAGE_KEYS.orders) {
        setOrders(readNormalizedOrders());
      } else if (e.key === STORAGE_KEYS.notifications) {
        setNotifications(readNormalizedNotifications());
      } else if (e.key === STORAGE_KEYS.vans) {
        setVans(readStoredVans());
      } else if (e.key === STORAGE_KEYS.products) {
        setProducts(readStoredProducts());
      } else if (e.key === STORAGE_KEYS.callRequests) {
        setCallRequests(readStoredCalls());
      } else if (e.key === STORAGE_KEYS.users) {
        setUsers(readStoredUsers());
      } else if (e.key === STORAGE_KEYS.managedLocations) {
        setCampusLocations(readStoredLocations());
      } else if (e.key === STORAGE_KEYS.platformConfig) {
        setPlatformConfig(readStoredConfig());
      } else if (e.key === STORAGE_KEYS.auditLogs) {
        setAuditLogs(readStoredAuditLogs());
      } else if (e.key === STORAGE_KEYS.cart) {
        setCartItems(readStorage<CartItem[]>(STORAGE_KEYS.cart, []));
      } else if (e.key === STORAGE_KEYS.operatorSession) {
        setOperatorSession(
          readStorage<OperatorSession | null>(
            STORAGE_KEYS.operatorSession,
            null
          )
        );
      } else if (e.key === STORAGE_KEYS.adminSession) {
        setAdminSession(
          readStorage<AdminSession | null>(STORAGE_KEYS.adminSession, null)
        );
      }
    };

    window.addEventListener('storage', handleStorageEvent);
    return () => {
      window.removeEventListener('storage', handleStorageEvent);
      channelRef.current?.close();
      channelRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!latestToastNotification) return;
    const timer = window.setTimeout(() => {
      setLatestToastNotification(null);
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [latestToastNotification]);

  const broadcastSync = useCallback(
    (payload: {
      orders?: Order[];
      notifications?: OrderNotification[];
      vans?: Van[];
      products?: Product[];
      callRequests?: CallRequest[];
      users?: User[];
      campusLocations?: ManagedCampusLocation[];
      platformConfig?: PlatformConfig;
      auditLogs?: AdminAuditLog[];
      toast?: OrderNotification;
    }) => {
      channelRef.current?.postMessage({
        type: 'STATE_SYNC',
        ...payload,
      });
    },
    []
  );

  const commitOrdersAndNotifications = useCallback(
    (
      nextOrders: Order[],
      nextNotifications: OrderNotification[],
      toast?: OrderNotification
    ) => {
      setOrders(nextOrders);
      setNotifications(nextNotifications);
      writeStorage(STORAGE_KEYS.orders, nextOrders);
      writeStorage(STORAGE_KEYS.notifications, nextNotifications);
      if (toast) {
        setLatestToastNotification(toast);
      }
      broadcastSync({
        orders: nextOrders,
        notifications: nextNotifications,
        toast,
      });
    },
    [broadcastSync]
  );

  const commitVans = useCallback(
    (nextVans: Van[]) => {
      setVans(nextVans);
      writeStorage(STORAGE_KEYS.vans, nextVans);
      broadcastSync({ vans: nextVans });
    },
    [broadcastSync]
  );

  const commitProducts = useCallback(
    (nextProducts: Product[]) => {
      setProducts(nextProducts);
      writeStorage(STORAGE_KEYS.products, nextProducts);
      broadcastSync({ products: nextProducts });
    },
    [broadcastSync]
  );

  const commitUsers = useCallback(
    (nextUsers: User[]) => {
      setUsers(nextUsers);
      writeStorage(STORAGE_KEYS.users, nextUsers);
      broadcastSync({ users: nextUsers });
    },
    [broadcastSync]
  );

  const commitLocations = useCallback(
    (nextLocations: ManagedCampusLocation[]) => {
      setCampusLocations(nextLocations);
      writeStorage(STORAGE_KEYS.managedLocations, nextLocations);
      broadcastSync({ campusLocations: nextLocations });
    },
    [broadcastSync]
  );

  const commitPlatformConfig = useCallback(
    (nextConfig: PlatformConfig) => {
      setPlatformConfig(nextConfig);
      writeStorage(STORAGE_KEYS.platformConfig, nextConfig);
      broadcastSync({ platformConfig: nextConfig });
    },
    [broadcastSync]
  );

  const appendAuditAndNotifyAdmin = useCallback(
    (entry: AdminAuditLog, alert?: OrderNotification) => {
      const latestLogs = readStoredAuditLogs();
      const nextLogs = [entry, ...latestLogs];
      setAuditLogs(nextLogs);
      writeStorage(STORAGE_KEYS.auditLogs, nextLogs);

      if (alert) {
        const latestNotifs = readNormalizedNotifications();
        const nextNotifs = [alert, ...latestNotifs].slice(0, 80);
        setNotifications(nextNotifs);
        writeStorage(STORAGE_KEYS.notifications, nextNotifs);
        broadcastSync({ auditLogs: nextLogs, notifications: nextNotifs });
      } else {
        broadcastSync({ auditLogs: nextLogs });
      }
    },
    [broadcastSync]
  );

  const commitCallsAndNotifications = useCallback(
    (
      nextCalls: CallRequest[],
      nextNotifications: OrderNotification[],
      toast?: OrderNotification
    ) => {
      setCallRequests(nextCalls);
      setNotifications(nextNotifications);
      writeStorage(STORAGE_KEYS.callRequests, nextCalls);
      writeStorage(STORAGE_KEYS.notifications, nextNotifications);
      if (toast) {
        setLatestToastNotification(toast);
      }
      broadcastSync({
        callRequests: nextCalls,
        notifications: nextNotifications,
        toast,
      });
    },
    [broadcastSync]
  );

  const activeStudent = useMemo(
    () =>
      users.find((u) => u.role === 'student' && u.userId === activeStudentId) ??
      users.find((u) => u.role === 'student'),
    [users, activeStudentId]
  );

  const approvedVans = useMemo(
    () => vans.filter((v) => v.approvalStatus === 'Approved'),
    [vans]
  );

  const enabledCampusLocations = useMemo(
    () => campusLocations.filter((l) => l.enabled),
    [campusLocations]
  );

  // Student Registration & Auth
  const registerStudent = useCallback(
    ({
      name,
      email,
      campusZone,
      phone,
    }: {
      name: string;
      email: string;
      campusZone: string;
      phone?: string;
    }): { ok: boolean; error?: string; user?: User } => {
      const cleanName = sanitizeText(name, 80);
      const cleanEmail = sanitizeText(email, 120).toLowerCase();
      const cleanZone = sanitizeText(campusZone, 100);
      const cleanPhone = phone ? sanitizeText(phone, 20) : undefined;

      if (cleanName.length < 2) {
        return { ok: false, error: 'Full name must be at least 2 characters.' };
      }
      if (!isValidEmail(cleanEmail)) {
        return { ok: false, error: 'Please enter a valid campus email address.' };
      }

      const duplicate = users.find(
        (u) => u.email.toLowerCase() === cleanEmail
      );
      if (duplicate) {
        return {
          ok: false,
          error: 'An account with this email already exists. Please sign in instead.',
        };
      }

      const now = new Date().toISOString();
      const userId = `student-${Date.now().toString(36)}`;
      const createdUser: User = {
        id: userId,
        userId,
        name: cleanName,
        email: cleanEmail,
        role: 'student',
        accountStatus: 'Active',
        createdAt: now,
        campusZone: cleanZone || 'Nirma University, Main Gate',
        ...(cleanPhone ? { phone: cleanPhone } : {}),
      };

      const adminAlert = buildAdminSystemNotification({
        kind: 'student_reg',
        vanName: 'SnackStop Campus',
        status: 'Active',
        title: 'New student registered',
        message: `${createdUser.name} (${createdUser.email}) joined SnackStop.`,
      });

      commitUsers([createdUser, ...users]);
      const latestNotifs = readNormalizedNotifications();
      const nextNotifs = [adminAlert, ...latestNotifs].slice(0, 80);
      setNotifications(nextNotifs);
      writeStorage(STORAGE_KEYS.notifications, nextNotifs);
      broadcastSync({ notifications: nextNotifs });

      setActiveStudentId(createdUser.userId);
      setOperatorSession(null);
      setAdminSession(null);
      setStudentSession({
        studentId: createdUser.userId,
        name: createdUser.name,
        email: createdUser.email,
        loggedInAt: now,
      });
      setRole('student');
      return { ok: true, user: createdUser };
    },
    [users, commitUsers, broadcastSync]
  );

  const loginStudent = useCallback(
    ({ email }: { email: string }): { ok: boolean; error?: string; user?: User } => {
      const cleanEmail = sanitizeText(email, 120).toLowerCase();
      if (!isValidEmail(cleanEmail)) {
        return { ok: false, error: 'Please enter a valid email address.' };
      }

      const rl = checkActionRateLimit(`student-login-${cleanEmail}`, 6, 30_000);
      if (!rl.allowed) {
        return {
          ok: false,
          error: `Too many sign-in attempts. Please wait ${rl.retryAfterSeconds}s.`,
        };
      }

      const matched = users.find(
        (u) => u.role === 'student' && u.email.toLowerCase() === cleanEmail
      );
      if (!matched) {
        return {
          ok: false,
          error: 'No student account found for this email. Register a new account below.',
        };
      }
      if (matched.accountStatus === 'Suspended') {
        return {
          ok: false,
          error:
            'This student account is suspended by Super Admin. Contact campus support.',
        };
      }

      resetActionRateLimit(`student-login-${cleanEmail}`);
      setActiveStudentId(matched.userId);
      setOperatorSession(null);
      setAdminSession(null);
      setStudentSession({
        studentId: matched.userId,
        name: matched.name,
        email: matched.email,
        loggedInAt: new Date().toISOString(),
      });
      setRole('student');
      return { ok: true, user: matched };
    },
    [users]
  );

  const logoutStudent = useCallback(() => {
    setStudentSession(null);
  }, []);

  // Operator Auth & Registration
  const loginOperator = useCallback(
    ({
      email,
      partnerName,
      vanId,
    }: {
      email: string;
      partnerName?: string;
      vanId: string;
    }): { ok: boolean; error?: string } => {
      const cleanEmail = sanitizeText(email, 120).toLowerCase();
      const rl = checkActionRateLimit(`op-login-${cleanEmail || vanId}`, 6, 30_000);
      if (!rl.allowed) {
        return {
          ok: false,
          error: `Too many login attempts. Please wait ${rl.retryAfterSeconds}s.`,
        };
      }

      const targetVan = vans.find((v) => v.id === vanId) ?? vans[0];
      const operatorUser = users.find(
        (u) =>
          u.role === 'operator' &&
          (u.userId === targetVan?.operatorId || u.vanId === vanId)
      );
      if (operatorUser && operatorUser.accountStatus === 'Suspended') {
        return {
          ok: false,
          error:
            'This operator account is suspended by Super Admin. Contact platform support.',
        };
      }
      if (operatorUser && operatorUser.accountStatus === 'Rejected') {
        return {
          ok: false,
          error: 'This operator application was rejected.',
        };
      }
      resetActionRateLimit(`op-login-${cleanEmail || vanId}`);
      const session: OperatorSession = {
        operatorId: targetVan?.operatorId ?? 'op-demo',
        partnerName:
          partnerName?.trim() ||
          operatorUser?.name ||
          `${targetVan?.name ?? 'SnackStop'} Partner`,
        email: cleanEmail,
        vanId: targetVan?.id ?? 'the-frankie-stop',
        loggedInAt: new Date().toISOString(),
      };
      setStudentSession(null);
      setAdminSession(null);
      setOperatorSession(session);
      setRole('operator');
      return { ok: true };
    },
    [vans, users]
  );

  const registerOperator = useCallback(
    (params: {
      name: string;
      email: string;
      phone: string;
      vanName: string;
      vanDescription: string;
      categories: string[];
      operatingHours: string;
      currentLocation: string;
    }): { ok: boolean; error?: string; operator?: User; van?: Van } => {
      const cleanName = sanitizeText(params.name, 80);
      const cleanEmail = sanitizeText(params.email, 120).toLowerCase();
      const cleanPhone = sanitizeText(params.phone, 20);
      const cleanVanName = sanitizeText(params.vanName, 80);
      const cleanDesc = sanitizeText(params.vanDescription, 240);
      const cleanHours = sanitizeText(params.operatingHours, 60);
      const cleanLocation = sanitizeText(params.currentLocation, 100);

      if (cleanName.length < 2 || cleanVanName.length < 2) {
        return {
          ok: false,
          error: 'Partner name and van name must be at least 2 characters.',
        };
      }
      if (!isValidEmail(cleanEmail)) {
        return { ok: false, error: 'Please enter a valid partner email address.' };
      }
      if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
        return { ok: false, error: 'An account with this email already exists.' };
      }

      const now = new Date().toISOString();
      const opId = `op-${Date.now().toString(36)}`;
      const slug = cleanVanName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      const vanId = `${slug || 'campus-van'}-${Date.now().toString(36).slice(-4)}`;
      const cleanCats =
        params.categories.length > 0 ? params.categories : ['Quick Bites'];
      const requireApproval = platformConfig.requireVanApprovalForNewVans;

      const newOperator: User = {
        id: opId,
        userId: opId,
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone || '+91 98250 00000',
        role: 'operator',
        accountStatus: requireApproval ? 'Pending Approval' : 'Active',
        createdAt: now,
        vanId,
      };

      const newVan: Van = {
        id: vanId,
        vanId,
        operatorId: opId,
        name: cleanVanName,
        category: cleanCats.join(' & '),
        categories: cleanCats,
        description:
          cleanDesc ||
          `${cleanVanName} serving fresh campus food near ${cleanLocation}.`,
        logo: '/images/vans/campus-bites.jpg',
        coverImage: '/images/vans/campus-bites.jpg',
        image: '/images/vans/campus-bites.jpg',
        contactDetails: {
          phone: cleanPhone || '+91 98250 00000',
          email: cleanEmail,
        },
        operatingHours: cleanHours || '11:00 AM – 9:00 PM',
        serviceWindow: cleanHours || '11:00 AM – 9:00 PM',
        currentLocation: cleanLocation || 'Nirma University, Main Gate',
        location: cleanLocation || 'Nirma University, Main Gate',
        pickupLocationId: mapLocationToId(cleanLocation),
        spotNote: `Near ${cleanLocation || 'Nirma University, Main Gate'}`,
        availability: 'Closed',
        status: 'Closed',
        approvalStatus: requireApproval ? 'Pending Approval' : 'Approved',
        lastLocationUpdatedAt: now,
        distanceMeters: 250,
        distanceByLocation: {
          'nirma-main-gate': 250,
          'nirma-hostel-area': 380,
          'nirma-canteen-side': 300,
        },
        rating: '4.5',
        prepTime: '12–15 mins',
        supportedPaymentMethods: ['UPI (Demo)', 'Pay at Pickup', 'Cash at Pickup'],
      };

      const opAlert = buildAdminSystemNotification({
        kind: 'operator_reg',
        vanId: newVan.id,
        vanName: newVan.name,
        status: newOperator.accountStatus,
        title: 'New partner application submitted',
        message: `${newOperator.name} registered "${newVan.name}" (${newOperator.accountStatus}).`,
      });

      commitUsers([newOperator, ...users]);
      commitVans([newVan, ...vans]);
      const latestNotifs = readNormalizedNotifications();
      const nextNotifs = [opAlert, ...latestNotifs].slice(0, 80);
      setNotifications(nextNotifs);
      writeStorage(STORAGE_KEYS.notifications, nextNotifs);
      broadcastSync({ notifications: nextNotifs });

      setStudentSession(null);
      setAdminSession(null);
      setOperatorSession({
        operatorId: opId,
        partnerName: cleanName,
        email: cleanEmail,
        vanId,
        loggedInAt: now,
      });
      setRole('operator');

      return { ok: true, operator: newOperator, van: newVan };
    },
    [users, vans, platformConfig.requireVanApprovalForNewVans, commitUsers, commitVans, broadcastSync]
  );

  const logoutOperator = useCallback(() => {
    setOperatorSession(null);
    setRole('student');
  }, []);

  // Admin Auth
  const loginAdmin = useCallback(
    ({ email, name }: { email: string; name?: string }) => {
      const session: AdminSession = {
        adminId: 'admin-super-01',
        name: name?.trim() || 'SnackStop Super Admin',
        email: email.trim(),
        role: 'admin',
        loggedInAt: new Date().toISOString(),
      };
      setStudentSession(null);
      setOperatorSession(null);
      setAdminSession(session);
      setRole('admin');
    },
    []
  );

  const logoutAdmin = useCallback(() => {
    setAdminSession(null);
    setRole('student');
  }, []);

  // Operator Van Profile, Availability & Location (RBAC enforced)
  const getOperatorGuard = useCallback(
    (vanId: string) => {
      const van = vans.find((v) => v.id === vanId);
      const opUser = users.find(
        (u) =>
          u.role === 'operator' &&
          (u.userId === (operatorSession?.operatorId ?? van?.operatorId) ||
            u.vanId === vanId)
      );
      return assertOperatorCanAct(opUser, van);
    },
    [vans, users, operatorSession]
  );

  const updateVanProfile = useCallback(
    (vanId: string, patch: Partial<Van>): AdminActionResult => {
      const guard = getOperatorGuard(vanId);
      if (!guard.ok) return guard;

      const nextVans = vans.map((van) => {
        if (van.id !== vanId) return van;
        const nextCover = patch.coverImage ?? patch.image ?? van.coverImage;
        const nextHours =
          patch.operatingHours ?? patch.serviceWindow ?? van.operatingHours;
        const nextLocation = patch.currentLocation ?? van.currentLocation;
        return {
          ...van,
          ...patch,
          coverImage: nextCover,
          image: nextCover,
          operatingHours: nextHours,
          serviceWindow: nextHours,
          currentLocation: nextLocation,
          location: nextLocation,
          pickupLocationId: mapLocationToId(nextLocation),
          spotNote: patch.spotNote ?? `Parked near ${nextLocation}`,
          category:
            patch.categories && patch.categories.length > 0
              ? patch.categories.slice(0, 2).join(' and ')
              : patch.category ?? van.category,
        };
      });
      commitVans(nextVans);

      if (patch.name) {
        const nextProducts = products.map((p) =>
          p.vanId === vanId ? { ...p, vanName: patch.name! } : p
        );
        commitProducts(nextProducts);
      }
      return { ok: true };
    },
    [vans, products, commitVans, commitProducts, getOperatorGuard]
  );

  const updateVanAvailabilityAndLocation = useCallback(
    ({
      vanId,
      availability,
      currentLocation,
    }: {
      vanId: string;
      availability?: VanAvailability;
      currentLocation?: string;
    }): AdminActionResult => {
      const guard = getOperatorGuard(vanId);
      if (!guard.ok) return guard;

      const now = new Date().toISOString();
      const nextVans = vans.map((van) => {
        if (van.id !== vanId) return van;
        const nextAvail = availability ?? van.availability;
        const nextLoc = currentLocation ?? van.currentLocation;
        return {
          ...van,
          availability: nextAvail,
          status: nextAvail,
          currentLocation: nextLoc,
          location: nextLoc,
          pickupLocationId: mapLocationToId(nextLoc),
          spotNote: `Parked near ${nextLoc}`,
          lastLocationUpdatedAt: currentLocation
            ? now
            : van.lastLocationUpdatedAt,
        };
      });
      commitVans(nextVans);
      return { ok: true };
    },
    [vans, commitVans, getOperatorGuard]
  );

  // Operator Menu Management
  const addMenuProduct = useCallback(
    (
      newItem: Omit<Product, 'id' | 'vanName'>
    ): { ok: boolean; error?: string; product?: Product } => {
      const guard = getOperatorGuard(newItem.vanId);
      if (!guard.ok) return guard;

      const van = vans.find((v) => v.id === newItem.vanId);
      if (!van) return { ok: false, error: 'Van not found.' };
      const created: Product = {
        ...newItem,
        id: `${newItem.vanId}-${Date.now().toString(36)}`,
        vanName: van.name,
        isAvailable: newItem.isAvailable ?? true,
        approvalStatus: 'Approved',
      };
      commitProducts([created, ...products]);
      return { ok: true, product: created };
    },
    [vans, products, commitProducts, getOperatorGuard]
  );

  const updateMenuProduct = useCallback(
    (productId: string, patch: Partial<Product>): AdminActionResult => {
      const target = products.find((p) => p.id === productId);
      if (!target) return { ok: false, error: 'Product not found.' };
      const guard = getOperatorGuard(target.vanId);
      if (!guard.ok) return guard;

      const nextProducts = products.map((p) =>
        p.id === productId ? { ...p, ...patch } : p
      );
      commitProducts(nextProducts);
      return { ok: true };
    },
    [products, commitProducts, getOperatorGuard]
  );

  const toggleProductAvailability = useCallback(
    (productId: string): AdminActionResult => {
      const target = products.find((p) => p.id === productId);
      if (!target) return { ok: false, error: 'Product not found.' };
      const guard = getOperatorGuard(target.vanId);
      if (!guard.ok) return guard;

      const nextProducts: Product[] = products.map((p) =>
        p.id === productId
          ? {
              ...p,
              isAvailable: !p.isAvailable,
              approvalStatus: (!p.isAvailable
                ? 'Approved'
                : 'Disabled') as Product['approvalStatus'],
            }
          : p
      );
      commitProducts(nextProducts);
      return { ok: true };
    },
    [products, commitProducts, getOperatorGuard]
  );

  const deleteMenuProduct = useCallback(
    (productId: string): AdminActionResult => {
      const target = products.find((p) => p.id === productId);
      if (!target) return { ok: false, error: 'Product not found.' };
      const guard = getOperatorGuard(target.vanId);
      if (!guard.ok) return guard;

      const nextProducts = products.filter((p) => p.id !== productId);
      commitProducts(nextProducts);
      return { ok: true };
    },
    [products, commitProducts, getOperatorGuard]
  );

  // Location & Search
  const selectedLocation = useMemo(() => {
    return (
      CAMPUS_LOCATIONS.find((loc) => loc.id === locationId) ??
      CAMPUS_LOCATIONS[0]
    );
  }, [locationId]);

  const setSelectedLocationById = (id: string) => {
    if (CAMPUS_LOCATIONS.some((loc) => loc.id === id)) {
      setLocationId(id);
    }
  };

  // Cart & Availability Guards
  const isProductAvailable = useCallback(
    (productId: string) => {
      const live = products.find((p) => p.id === productId);
      if (!live) return false;
      if (live.approvalStatus === 'Disabled') return false;
      const van = vans.find((v) => v.id === live.vanId);
      if (van) {
        if (van.approvalStatus !== 'Approved') return false;
        if (van.availability !== 'Open' && van.status !== 'Open') return false;
      }
      return live.isAvailable !== false;
    },
    [products, vans]
  );

  const cartHasUnavailableItems = useMemo(
    () => cartItems.some((item) => !isProductAvailable(item.product.id)),
    [cartItems, isProductAvailable]
  );

  const upsertCartItem = (
    items: CartItem[],
    product: Product,
    quantity: number,
    selectedCustomisations: SelectedCustomisation[]
  ): CartItem[] => {
    const lineId = buildCartLineId(product.id, selectedCustomisations);
    const unitPrice = calculateUnitPrice(product.price, selectedCustomisations);
    const existing = items.find((item) => item.lineId === lineId);
    if (existing) {
      return items.map((item) => {
        if (item.lineId !== lineId) return item;
        const nextQty = item.quantity + quantity;
        return {
          ...item,
          product,
          quantity: nextQty,
          unitPrice,
          lineTotal: unitPrice * nextQty,
        };
      });
    }
    return [
      ...items,
      {
        lineId,
        product,
        quantity,
        selectedCustomisations,
        unitPrice,
        lineTotal: unitPrice * quantity,
      },
    ];
  };

  const addToCart = (
    product: Product,
    quantity = 1,
    customisations?: SelectedCustomisation[]
  ) => {
    const studentGuard = assertStudentCanOrder(
      activeStudent,
      platformConfig.maintenanceMode
    );
    if (!studentGuard.ok) return;

    const liveProduct = products.find((p) => p.id === product.id) ?? product;
    if (!isProductAvailable(liveProduct.id)) {
      return;
    }

    const resolvedCustomisations =
      customisations ?? getDefaultCustomisations(liveProduct);

    const activeVanId = cartItems[0]?.product.vanId ?? null;
    if (activeVanId && activeVanId !== liveProduct.vanId) {
      setPendingVanSwitch({
        product: liveProduct,
        quantity,
        selectedCustomisations: resolvedCustomisations,
      });
      return;
    }

    setCartItems((prev) =>
      upsertCartItem(prev, liveProduct, quantity, resolvedCustomisations)
    );
  };

  const confirmVanSwitch = () => {
    if (!pendingVanSwitch) return;
    const { product, quantity, selectedCustomisations } = pendingVanSwitch;
    if (!isProductAvailable(product.id)) {
      setPendingVanSwitch(null);
      return;
    }
    setCartItems(upsertCartItem([], product, quantity, selectedCustomisations));
    setPendingVanSwitch(null);
  };

  const cancelVanSwitch = () => {
    setPendingVanSwitch(null);
  };

  const incrementCartLine = (lineId: string) => {
    setCartItems((prev) =>
      prev.map((item) => {
        if (item.lineId !== lineId) return item;
        if (!isProductAvailable(item.product.id)) return item;
        const live =
          products.find((p) => p.id === item.product.id) ?? item.product;
        const unitPrice = calculateUnitPrice(
          live.price,
          item.selectedCustomisations
        );
        const nextQty = item.quantity + 1;
        return {
          ...item,
          product: live,
          quantity: nextQty,
          unitPrice,
          lineTotal: unitPrice * nextQty,
        };
      })
    );
  };

  const decrementCartLine = (lineId: string) => {
    setCartItems((prev) =>
      prev
        .map((item) => {
          if (item.lineId !== lineId) return item;
          const nextQty = item.quantity - 1;
          return {
            ...item,
            quantity: nextQty,
            lineTotal: item.unitPrice * nextQty,
          };
        })
        .filter((item) => item.quantity > 0)
    );
  };

  const removeCartLine = (lineId: string) => {
    setCartItems((prev) => prev.filter((item) => item.lineId !== lineId));
  };

  const decrementProductDefaultOrLatest = (productId: string) => {
    setCartItems((prev) => {
      const matching = prev.filter((item) => item.product.id === productId);
      if (matching.length === 0) return prev;
      const targetLine = matching[matching.length - 1];
      return prev
        .map((item) => {
          if (item.lineId !== targetLine.lineId) return item;
          const nextQty = item.quantity - 1;
          return {
            ...item,
            quantity: nextQty,
            lineTotal: item.unitPrice * nextQty,
          };
        })
        .filter((item) => item.quantity > 0);
    });
  };

  const clearCart = () => setCartItems([]);

  const getProductQuantity = (productId: string) => {
    return cartItems
      .filter((item) => item.product.id === productId)
      .reduce((sum, item) => sum + item.quantity, 0);
  };

  const totalCartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );

  const cartSubtotal = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.lineTotal, 0),
    [cartItems]
  );

  const cart: Cart = useMemo(
    () => ({
      items: cartItems,
      vanId: cartItems[0]?.product.vanId ?? null,
      vanName: cartItems[0]?.product.vanName ?? null,
      itemCount: totalCartCount,
      subtotal: cartSubtotal,
    }),
    [cartItems, totalCartCount, cartSubtotal]
  );

  const getVanDistance = (van: Van) => {
    return van.distanceByLocation?.[selectedLocation.id] ?? van.distanceMeters;
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredVans = useMemo(() => {
    if (!normalizedQuery) return approvedVans;
    return approvedVans.filter(
      (van) =>
        van.name.toLowerCase().includes(normalizedQuery) ||
        van.category.toLowerCase().includes(normalizedQuery) ||
        van.currentLocation.toLowerCase().includes(normalizedQuery) ||
        van.spotNote.toLowerCase().includes(normalizedQuery) ||
        selectedLocation.label.toLowerCase().includes(normalizedQuery)
    );
  }, [approvedVans, normalizedQuery, selectedLocation.label]);

  const homeFavourites = useMemo(() => {
    const approvedIds = new Set(approvedVans.map((v) => v.id));
    const resolved = STUDENT_FAVOURITE_IDS.map((id) =>
      products.find((p) => p.id === id)
    ).filter(
      (p): p is Product => Boolean(p && approvedIds.has(p.vanId))
    );
    return resolved.length > 0
      ? resolved
      : products.filter((p) => approvedIds.has(p.vanId)).slice(0, 6);
  }, [products, approvedVans]);

  const filteredProducts = useMemo(() => {
    if (!normalizedQuery) return homeFavourites;
    return homeFavourites.filter(
      (item) =>
        item.name.toLowerCase().includes(normalizedQuery) ||
        item.vanName.toLowerCase().includes(normalizedQuery) ||
        item.description.toLowerCase().includes(normalizedQuery)
    );
  }, [homeFavourites, normalizedQuery]);

  // Orders
  const getOrderById = useCallback(
    (orderId: string) => {
      return orders.find(
        (order) => order.orderId === orderId || order.id === orderId
      );
    },
    [orders]
  );

  const placeOrder = ({
    pickupLocation,
    pickupSlot,
    paymentMethod,
  }: {
    pickupLocation: PickupLocation;
    pickupSlot: PickupSlot;
    paymentMethod: PaymentMethod;
  }): OrderActionResult => {
    const studentGuard = assertStudentCanOrder(
      activeStudent,
      platformConfig.maintenanceMode
    );
    if (!studentGuard.ok) return studentGuard;

    if (cartItems.length === 0) {
      return { ok: false, error: 'Your cart is empty.' };
    }
    if (cartHasUnavailableItems) {
      return {
        ok: false,
        error: 'Remove unavailable items from your cart before ordering.',
      };
    }

    const locationEnabled = campusLocations.some(
      (l) => l.name === pickupLocation.label && l.enabled
    );
    if (campusLocations.some((l) => l.name === pickupLocation.label) && !locationEnabled) {
      return {
        ok: false,
        error: `${pickupLocation.label} is currently disabled by platform administration.`,
      };
    }

    const vanId = cartItems[0].product.vanId;
    const van = vans.find((v) => v.id === vanId);
    if (!van || van.approvalStatus !== 'Approved' || van.availability !== 'Open') {
      return {
        ok: false,
        error: 'This food van is not currently accepting orders.',
      };
    }

    const baseOrder = createOrderRecord({
      van,
      items: cartItems,
      subtotal: cartSubtotal,
      studentLocationLabel: selectedLocation.label,
      pickupLocation,
      pickupSlot,
      paymentMethod,
    });

    const newOrder: Order = {
      ...baseOrder,
      studentId: activeStudent?.userId ?? 'NU-STU-101',
      studentLabel: activeStudent?.name
        ? `${activeStudent.name} (${activeStudent.userId})`
        : 'Aarav Mehta (NU-STU-101)',
    };

    const studentNotif = buildStatusNotification(newOrder);
    const operatorNotif = buildOperatorOrderNotification(newOrder);
    const adminNotif = buildAdminSystemNotification({
      kind: 'order',
      orderId: newOrder.orderId,
      vanId: newOrder.vanId,
      vanName: newOrder.vanName,
      status: newOrder.currentStatus,
      title: 'New platform order placed',
      message: `${newOrder.studentLabel} ordered ₹${newOrder.totalAmount} from ${newOrder.vanName}.`,
    });

    const nextOrders = [newOrder, ...orders];
    const nextNotifications = [
      adminNotif,
      operatorNotif,
      studentNotif,
      ...notifications,
    ].slice(0, 80);

    commitOrdersAndNotifications(nextOrders, nextNotifications);
    setCartItems([]);
    setIsCartDrawerOpen(false);
    return { ok: true, order: newOrder };
  };

  const updateOrderStatus = useCallback(
    ({
      orderId,
      nextStatus,
      updatedBy,
      enteredPickupCode,
      rejectionReason,
    }: {
      orderId: string;
      nextStatus: OrderStatus;
      updatedBy: OrderActor;
      enteredPickupCode?: string;
      rejectionReason?: string;
    }): OrderActionResult => {
      const latestOrders = readNormalizedOrders();
      const sourceOrders = latestOrders.length > 0 ? latestOrders : orders;
      const target = sourceOrders.find(
        (o) => o.orderId === orderId || o.id === orderId
      );

      if (!target) {
        return { ok: false, error: `Order ${orderId} was not found.` };
      }

      if (updatedBy === 'operator') {
        const guard = getOperatorGuard(target.vanId);
        if (!guard.ok) return guard;
      }

      if (
        updatedBy === 'student' &&
        nextStatus === 'Order Cancelled' &&
        !platformConfig.allowStudentCancellationBeforeAccept
      ) {
        return {
          ok: false,
          error:
            'Student order cancellation is currently disabled in platform settings.',
        };
      }

      if (nextStatus === 'Picked Up') {
        const rl = checkActionRateLimit(`pickup-verify-${target.orderId}`, 5, 30_000);
        if (!rl.allowed) {
          return {
            ok: false,
            error: `Too many failed pickup code attempts. Wait ${rl.retryAfterSeconds}s and retry.`,
          };
        }
      }

      const result = transitionOrderStatus({
        order: target,
        nextStatus,
        updatedBy,
        enteredPickupCode,
        rejectionReason,
      });

      if (!result.ok) {
        return { ok: false, error: result.error };
      }

      if (nextStatus === 'Picked Up') {
        resetActionRateLimit(`pickup-verify-${target.orderId}`);
      }

      const nextOrders = sourceOrders.map((o) =>
        o.orderId === target.orderId ? result.updatedOrder : o
      );
      const statusNotif = buildStatusNotification(result.updatedOrder);
      const latestNotifs = readNormalizedNotifications();
      const nextNotifications = [statusNotif, ...latestNotifs].slice(0, 80);

      commitOrdersAndNotifications(nextOrders, nextNotifications, statusNotif);
      return { ok: true, order: result.updatedOrder };
    },
    [
      orders,
      commitOrdersAndNotifications,
      getOperatorGuard,
      platformConfig.allowStudentCancellationBeforeAccept,
    ]
  );

  const cancelStudentOrder = useCallback(
    (orderId: string): OrderActionResult => {
      return updateOrderStatus({
        orderId,
        nextStatus: 'Order Cancelled',
        updatedBy: 'student',
      });
    },
    [updateOrderStatus]
  );

  // Call the Van Requests
  const getCallRequestById = useCallback(
    (requestId: string) => {
      return callRequests.find(
        (r) => r.requestId === requestId || r.id === requestId
      );
    },
    [callRequests]
  );

  const getActiveCallForVan = useCallback(
    (vanId: string) => {
      return callRequests.find(
        (r) =>
          r.vanId === vanId &&
          (r.status === 'Pending' ||
            r.status === 'Accepted' ||
            r.status === 'On the Way')
      );
    },
    [callRequests]
  );

  const submitCallRequest = useCallback(
    ({
      vanId,
      requestedLocation,
    }: {
      vanId: string;
      requestedLocation: string;
    }): CallRequestActionResult => {
      const studentGuard = assertStudentCanOrder(
        activeStudent,
        platformConfig.maintenanceMode
      );
      if (!studentGuard.ok) return studentGuard;

      const locRecord = campusLocations.find(
        (l) => l.name === requestedLocation
      );
      if (locRecord && !locRecord.enabled) {
        return {
          ok: false,
          error: `${requestedLocation} is currently disabled for new requests.`,
        };
      }

      const targetVan = vans.find((v) => v.id === vanId);
      if (!targetVan || targetVan.approvalStatus !== 'Approved') {
        return { ok: false, error: 'Selected van is not available.' };
      }
      if (targetVan.availability !== 'Open') {
        return {
          ok: false,
          error: `${targetVan.name} is currently ${targetVan.availability} and cannot accept van call requests.`,
        };
      }

      const latestCalls = readStoredCalls();
      const existingActive = latestCalls.find(
        (r) =>
          r.vanId === vanId &&
          (r.status === 'Pending' ||
            r.status === 'Accepted' ||
            r.status === 'On the Way')
      );
      if (existingActive) {
        return {
          ok: false,
          error: `You already have an active request (${existingActive.requestId}) for ${targetVan.name}.`,
          request: existingActive,
        };
      }

      const created = createCallRequestRecord({
        van: targetVan,
        requestedLocation,
        studentId: activeStudent?.userId ?? 'NU-STU-101',
      });

      const opNotif = buildCallRequestNotification(created, 'operator');
      const stNotif = buildCallRequestNotification(created, 'student');
      const adminNotif = buildAdminSystemNotification({
        kind: 'call_request',
        requestId: created.requestId,
        vanId: created.vanId,
        vanName: created.vanName,
        status: created.status,
        title: 'Call the Van request submitted',
        message: `${created.studentId} requested ${created.vanName} at ${created.requestedLocation}.`,
      });

      const nextCalls = [created, ...latestCalls];
      const latestNotifs = readNormalizedNotifications();
      const nextNotifications = [
        adminNotif,
        opNotif,
        stNotif,
        ...latestNotifs,
      ].slice(0, 80);

      commitCallsAndNotifications(nextCalls, nextNotifications, stNotif);
      return { ok: true, request: created };
    },
    [
      activeStudent,
      platformConfig.maintenanceMode,
      campusLocations,
      vans,
      commitCallsAndNotifications,
    ]
  );

  const updateCallRequestStatus = useCallback(
    ({
      requestId,
      nextStatus,
      updatedBy,
    }: {
      requestId: string;
      nextStatus: CallRequestStatus;
      updatedBy: OrderActor;
    }): CallRequestActionResult => {
      const latestCalls = readStoredCalls();
      const sourceCalls = latestCalls.length > 0 ? latestCalls : callRequests;
      const target = sourceCalls.find(
        (r) => r.requestId === requestId || r.id === requestId
      );

      if (!target) {
        return { ok: false, error: `Request ${requestId} was not found.` };
      }

      if (updatedBy === 'operator') {
        const guard = getOperatorGuard(target.vanId);
        if (!guard.ok) return guard;
      }

      const res = transitionCallRequestStatus({
        request: target,
        nextStatus,
        updatedBy,
      });

      if (!res.ok) {
        return { ok: false, error: res.error };
      }

      const nextCalls = sourceCalls.map((r) =>
        r.requestId === target.requestId ? res.updatedRequest : r
      );

      if (nextStatus === 'Arrived') {
        updateVanAvailabilityAndLocation({
          vanId: target.vanId,
          currentLocation: target.requestedLocation,
        });
      }

      const notifAudience =
        nextStatus === 'Cancelled' ? 'operator' : 'student';
      const notif = buildCallRequestNotification(
        res.updatedRequest,
        notifAudience
      );
      const latestNotifs = readNormalizedNotifications();
      const nextNotifications = [notif, ...latestNotifs].slice(0, 80);

      commitCallsAndNotifications(
        nextCalls,
        nextNotifications,
        notifAudience === 'student' ? notif : undefined
      );
      return { ok: true, request: res.updatedRequest };
    },
    [
      callRequests,
      commitCallsAndNotifications,
      updateVanAvailabilityAndLocation,
      getOperatorGuard,
    ]
  );

  const cancelCallRequest = useCallback(
    (requestId: string): CallRequestActionResult => {
      return updateCallRequestStatus({
        requestId,
        nextStatus: 'Cancelled',
        updatedBy: 'student',
      });
    },
    [updateCallRequestStatus]
  );

  // ============================================================
  // SUPER ADMIN OPERATIONS (Protected at Data Layer + Audited)
  // ============================================================

  const adminSetStudentStatus = useCallback(
    (
      studentId: string,
      status: AccountStatus,
      reason: string
    ): AdminActionResult => {
      const auth = assertAdminSession(adminSession);
      if (!auth.ok) return auth;

      const target = users.find(
        (u) => u.userId === studentId && u.role === 'student'
      );
      if (!target) return { ok: false, error: 'Student account not found.' };
      if (!reason.trim()) {
        return { ok: false, error: 'Please provide an administrative reason.' };
      }

      const nextUsers = users.map((u) =>
        u.userId === studentId ? { ...u, accountStatus: status } : u
      );
      commitUsers(nextUsers);

      const actionName =
        status === 'Suspended'
          ? 'STUDENT_ACCOUNT_SUSPENDED'
          : 'STUDENT_ACCOUNT_RESTORED';

      appendAuditAndNotifyAdmin(
        createAuditLogEntry({
          admin: auth.admin,
          action: actionName,
          entityType: 'student',
          entityId: studentId,
          reason,
          details: `${target.name} (${target.email}) -> ${status}`,
        }),
        buildAdminSystemNotification({
          kind: 'system',
          title:
            status === 'Suspended'
              ? 'Student account suspended'
              : 'Student account activated',
          message: `${target.name} set to ${status}. Reason: ${reason}`,
          status,
        })
      );

      return { ok: true };
    },
    [adminSession, users, commitUsers, appendAuditAndNotifyAdmin]
  );

  const adminSetOperatorStatus = useCallback(
    (
      operatorId: string,
      status: AccountStatus,
      reason: string
    ): AdminActionResult => {
      const auth = assertAdminSession(adminSession);
      if (!auth.ok) return auth;

      const target = users.find(
        (u) => u.userId === operatorId && u.role === 'operator'
      );
      if (!target) return { ok: false, error: 'Operator account not found.' };
      if (!reason.trim()) {
        return { ok: false, error: 'Please provide an administrative reason.' };
      }

      const nextUsers = users.map((u) =>
        u.userId === operatorId ? { ...u, accountStatus: status } : u
      );
      commitUsers(nextUsers);

      const actionMap: Record<AccountStatus, string> = {
        Active:
          target.accountStatus === 'Pending Approval'
            ? 'OPERATOR_APPROVED'
            : 'OPERATOR_REACTIVATED',
        Suspended: 'OPERATOR_SUSPENDED',
        Rejected: 'OPERATOR_REJECTED',
        'Pending Approval': 'OPERATOR_PENDING',
      };

      appendAuditAndNotifyAdmin(
        createAuditLogEntry({
          admin: auth.admin,
          action: actionMap[status],
          entityType: 'operator',
          entityId: operatorId,
          reason,
          details: `${target.name} (${target.email}) -> ${status}`,
        }),
        buildAdminSystemNotification({
          kind: 'operator_reg',
          vanId: target.vanId,
          title: `Operator ${status}`,
          message: `${target.name} status updated to ${status}.`,
          status,
        })
      );

      return { ok: true };
    },
    [adminSession, users, commitUsers, appendAuditAndNotifyAdmin]
  );

  const adminAddFoodVan = useCallback(
    (params: {
      name: string;
      description: string;
      categories: string[];
      operatingHours: string;
      currentLocation: string;
      operatorId: string;
      coverImage: string;
      contactPhone: string;
      contactEmail: string;
    }): AdminActionResult & { van?: Van } => {
      const auth = assertAdminSession(adminSession);
      if (!auth.ok) return auth;

      const vanId =
        params.name
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '') || `van-${Date.now()}`;

      const uniqueId = vans.some((v) => v.id === vanId)
        ? `${vanId}-${Date.now().toString().slice(-3)}`
        : vanId;

      const now = new Date().toISOString();
      const newVan: Van = {
        id: uniqueId,
        vanId: uniqueId,
        operatorId: params.operatorId,
        name: params.name.trim(),
        category: params.categories.slice(0, 2).join(' and ') || 'Campus Snacks',
        categories: params.categories,
        description: params.description.trim(),
        logo: '/favicon.svg',
        coverImage: params.coverImage || '/images/hero-van.jpg',
        image: params.coverImage || '/images/hero-van.jpg',
        contactDetails: {
          phone: params.contactPhone.trim(),
          email: params.contactEmail.trim(),
        },
        operatingHours: params.operatingHours.trim(),
        serviceWindow: params.operatingHours.trim(),
        currentLocation: params.currentLocation,
        location: params.currentLocation,
        pickupLocationId: mapLocationToId(params.currentLocation),
        spotNote: `Parked near ${params.currentLocation}`,
        availability: platformConfig.requireVanApprovalForNewVans
          ? 'Closed'
          : 'Open',
        approvalStatus: platformConfig.requireVanApprovalForNewVans
          ? 'Pending Approval'
          : 'Approved',
        status: platformConfig.requireVanApprovalForNewVans ? 'Closed' : 'Open',
        supportedPaymentMethods: ['UPI (Demo)', 'Pay at Pickup', 'Cash at Pickup'],
        lastLocationUpdatedAt: now,
        distanceMeters: 240,
        rating: '4.5',
        prepTime: '6–10 mins pickup',
        isVegOnly: true,
      };

      commitVans([...vans, newVan]);
      appendAuditAndNotifyAdmin(
        createAuditLogEntry({
          admin: auth.admin,
          action: 'FOOD_VAN_CREATED',
          entityType: 'van',
          entityId: newVan.vanId,
          details: `Created ${newVan.name} (${newVan.approvalStatus})`,
        }),
        buildAdminSystemNotification({
          kind: 'van_approval',
          vanId: newVan.vanId,
          vanName: newVan.name,
          title: 'New food van registered',
          message: `${newVan.name} added (${newVan.approvalStatus}).`,
          status: newVan.approvalStatus,
        })
      );

      return { ok: true, van: newVan };
    },
    [
      adminSession,
      vans,
      platformConfig.requireVanApprovalForNewVans,
      commitVans,
      appendAuditAndNotifyAdmin,
    ]
  );

  const adminUpdateFoodVan = useCallback(
    (vanId: string, patch: Partial<Van>, reason?: string): AdminActionResult => {
      const auth = assertAdminSession(adminSession);
      if (!auth.ok) return auth;

      const target = vans.find((v) => v.id === vanId);
      if (!target) return { ok: false, error: 'Food van not found.' };

      const nextVans = vans.map((v) => {
        if (v.id !== vanId) return v;
        const nextLoc = patch.currentLocation ?? patch.location ?? v.currentLocation;
        const nextHours =
          patch.operatingHours ?? patch.serviceWindow ?? v.operatingHours;
        const nextCover = patch.coverImage ?? patch.image ?? v.coverImage;
        return {
          ...v,
          ...patch,
          currentLocation: nextLoc,
          location: nextLoc,
          pickupLocationId: mapLocationToId(nextLoc),
          spotNote: `Parked near ${nextLoc}`,
          operatingHours: nextHours,
          serviceWindow: nextHours,
          coverImage: nextCover,
          image: nextCover,
        };
      });
      commitVans(nextVans);

      if (patch.name) {
        const nextProducts = products.map((p) =>
          p.vanId === vanId ? { ...p, vanName: patch.name! } : p
        );
        commitProducts(nextProducts);
      }

      appendAuditAndNotifyAdmin(
        createAuditLogEntry({
          admin: auth.admin,
          action: 'FOOD_VAN_UPDATED',
          entityType: 'van',
          entityId: vanId,
          reason,
          details: `Updated ${target.name}`,
        })
      );

      return { ok: true };
    },
    [
      adminSession,
      vans,
      products,
      commitVans,
      commitProducts,
      appendAuditAndNotifyAdmin,
    ]
  );

  const adminSetVanApproval = useCallback(
    (
      vanId: string,
      approvalStatus: VanApprovalStatus,
      reason: string
    ): AdminActionResult => {
      const auth = assertAdminSession(adminSession);
      if (!auth.ok) return auth;

      const target = vans.find((v) => v.id === vanId);
      if (!target) return { ok: false, error: 'Food van not found.' };
      if (!reason.trim()) {
        return { ok: false, error: 'Please provide an administrative reason.' };
      }

      const nextVans = vans.map((v) => {
        if (v.id !== vanId) return v;
        const nextAvail: VanAvailability =
          approvalStatus === 'Suspended' || approvalStatus === 'Rejected'
            ? 'Closed'
            : approvalStatus === 'Approved' && v.availability === 'Closed'
              ? 'Open'
              : v.availability;
        return {
          ...v,
          approvalStatus,
          availability: nextAvail,
          status: nextAvail,
        };
      });
      commitVans(nextVans);

      const actionName =
        approvalStatus === 'Approved'
          ? 'FOOD_VAN_APPROVED'
          : approvalStatus === 'Suspended'
            ? 'FOOD_VAN_DISABLED'
            : 'FOOD_VAN_REJECTED';

      appendAuditAndNotifyAdmin(
        createAuditLogEntry({
          admin: auth.admin,
          action: actionName,
          entityType: 'van',
          entityId: vanId,
          reason,
          details: `${target.name} -> ${approvalStatus}`,
        }),
        buildAdminSystemNotification({
          kind: 'van_approval',
          vanId,
          vanName: target.name,
          title: `Van ${approvalStatus}`,
          message: `${target.name} marked as ${approvalStatus}. Reason: ${reason}`,
          status: approvalStatus,
        })
      );

      return { ok: true };
    },
    [adminSession, vans, commitVans, appendAuditAndNotifyAdmin]
  );

  const adminUpdateMenuProduct = useCallback(
    (
      productId: string,
      patch: Partial<Product>,
      reason?: string
    ): AdminActionResult => {
      const auth = assertAdminSession(adminSession);
      if (!auth.ok) return auth;

      const target = products.find((p) => p.id === productId);
      if (!target) return { ok: false, error: 'Menu item not found.' };

      const nextProducts = products.map((p) =>
        p.id === productId ? { ...p, ...patch } : p
      );
      commitProducts(nextProducts);

      appendAuditAndNotifyAdmin(
        createAuditLogEntry({
          admin: auth.admin,
          action: 'MENU_ITEM_CHANGED',
          entityType: 'menu_item',
          entityId: productId,
          reason: reason ?? 'Central admin menu update',
          details: `${target.name} (${target.vanName}) updated`,
        })
      );

      return { ok: true };
    },
    [adminSession, products, commitProducts, appendAuditAndNotifyAdmin]
  );

  const adminCorrectOrder = useCallback(
    (
      orderId: string,
      nextStatus: OrderStatus,
      reason: string
    ): OrderActionResult => {
      const auth = assertAdminSession(adminSession);
      if (!auth.ok) return auth;

      if (!reason.trim()) {
        return {
          ok: false,
          error:
            'An explicit audit reason is required for administrative order corrections.',
        };
      }

      const latestOrders = readNormalizedOrders();
      const sourceOrders = latestOrders.length > 0 ? latestOrders : orders;
      const target = sourceOrders.find(
        (o) => o.orderId === orderId || o.id === orderId
      );
      if (!target) return { ok: false, error: 'Order not found.' };
      if (target.currentStatus === nextStatus) {
        return { ok: false, error: `Order is already "${nextStatus}".` };
      }

      const now = new Date().toISOString();
      const correctedOrder: Order = {
        ...target,
        status: nextStatus,
        currentStatus: nextStatus,
        acceptedAt:
          nextStatus === 'Order Accepted' && !target.acceptedAt
            ? now
            : target.acceptedAt,
        preparingAt:
          nextStatus === 'Preparing Food' && !target.preparingAt
            ? now
            : target.preparingAt,
        readyAt:
          nextStatus === 'Ready for Pickup' && !target.readyAt
            ? now
            : target.readyAt,
        pickedUpAt:
          nextStatus === 'Picked Up' && !target.pickedUpAt
            ? now
            : target.pickedUpAt,
        completedAt:
          nextStatus === 'Completed' && !target.completedAt
            ? now
            : target.completedAt,
        rejectedAt:
          nextStatus === 'Order Rejected' && !target.rejectedAt
            ? now
            : target.rejectedAt,
        cancelledAt:
          nextStatus === 'Order Cancelled' && !target.cancelledAt
            ? now
            : target.cancelledAt,
        statusHistory: [
          ...target.statusHistory,
          {
            previousStatus: target.currentStatus,
            newStatus: nextStatus,
            timestamp: now,
            updatedBy: 'admin',
            note: `Admin correction: ${reason.trim()}`,
          },
        ],
      };

      const nextOrders = sourceOrders.map((o) =>
        o.orderId === target.orderId ? correctedOrder : o
      );
      const studentNotif = buildStatusNotification(correctedOrder);
      const latestNotifs = readNormalizedNotifications();
      const nextNotifications = [studentNotif, ...latestNotifs].slice(0, 80);

      commitOrdersAndNotifications(nextOrders, nextNotifications, studentNotif);
      appendAuditAndNotifyAdmin(
        createAuditLogEntry({
          admin: auth.admin,
          action: 'ORDER_CORRECTION',
          entityType: 'order',
          entityId: target.orderId,
          reason,
          details: `${target.currentStatus} -> ${nextStatus}`,
        })
      );

      return { ok: true, order: correctedOrder };
    },
    [
      adminSession,
      orders,
      commitOrdersAndNotifications,
      appendAuditAndNotifyAdmin,
    ]
  );

  const adminCorrectCallRequest = useCallback(
    (
      requestId: string,
      nextStatus: CallRequestStatus,
      reason: string
    ): CallRequestActionResult => {
      const auth = assertAdminSession(adminSession);
      if (!auth.ok) return auth;

      if (!reason.trim()) {
        return {
          ok: false,
          error:
            'An explicit audit reason is required for administrative call request corrections.',
        };
      }

      const latestCalls = readStoredCalls();
      const sourceCalls = latestCalls.length > 0 ? latestCalls : callRequests;
      const target = sourceCalls.find(
        (r) => r.requestId === requestId || r.id === requestId
      );
      if (!target) return { ok: false, error: 'Call request not found.' };
      if (target.status === nextStatus) {
        return { ok: false, error: `Request is already "${nextStatus}".` };
      }

      const now = new Date().toISOString();
      const corrected: CallRequest = {
        ...target,
        status: nextStatus,
        acceptedAt:
          nextStatus === 'Accepted' && !target.acceptedAt
            ? now
            : target.acceptedAt,
        onTheWayAt:
          nextStatus === 'On the Way' && !target.onTheWayAt
            ? now
            : target.onTheWayAt,
        arrivedAt:
          nextStatus === 'Arrived' && !target.arrivedAt
            ? now
            : target.arrivedAt,
        rejectedAt:
          nextStatus === 'Rejected' && !target.rejectedAt
            ? now
            : target.rejectedAt,
        cancelledAt:
          nextStatus === 'Cancelled' && !target.cancelledAt
            ? now
            : target.cancelledAt,
        statusHistory: [
          ...target.statusHistory,
          {
            previousStatus: target.status,
            newStatus: nextStatus,
            timestamp: now,
            updatedBy: 'admin',
            note: `Admin correction: ${reason.trim()}`,
          },
        ],
      };

      const nextCalls = sourceCalls.map((r) =>
        r.requestId === target.requestId ? corrected : r
      );
      const studentNotif = buildCallRequestNotification(corrected, 'student');
      const latestNotifs = readNormalizedNotifications();
      const nextNotifications = [studentNotif, ...latestNotifs].slice(0, 80);

      commitCallsAndNotifications(nextCalls, nextNotifications, studentNotif);
      appendAuditAndNotifyAdmin(
        createAuditLogEntry({
          admin: auth.admin,
          action: 'CALL_REQUEST_CORRECTION',
          entityType: 'call_request',
          entityId: target.requestId,
          reason,
          details: `${target.status} -> ${nextStatus}`,
        })
      );

      return { ok: true, request: corrected };
    },
    [
      adminSession,
      callRequests,
      commitCallsAndNotifications,
      appendAuditAndNotifyAdmin,
    ]
  );

  const adminAddCampusLocation = useCallback(
    (name: string, areaDetail: string): AdminActionResult => {
      const auth = assertAdminSession(adminSession);
      if (!auth.ok) return auth;

      const trimmedName = name.trim();
      if (trimmedName.length < 3) {
        return { ok: false, error: 'Location name must be at least 3 characters.' };
      }
      if (
        campusLocations.some(
          (l) => l.name.toLowerCase() === trimmedName.toLowerCase()
        )
      ) {
        return { ok: false, error: 'A location with this name already exists.' };
      }

      const now = new Date().toISOString();
      const newLoc: ManagedCampusLocation = {
        id: `loc-${Date.now().toString(36)}`,
        name: trimmedName,
        areaDetail: areaDetail.trim() || 'Campus Pickup Bay',
        enabled: true,
        createdAt: now,
        updatedAt: now,
      };
      commitLocations([...campusLocations, newLoc]);

      appendAuditAndNotifyAdmin(
        createAuditLogEntry({
          admin: auth.admin,
          action: 'LOCATION_CHANGED',
          entityType: 'location',
          entityId: newLoc.id,
          details: `Added campus location "${newLoc.name}"`,
        })
      );

      return { ok: true };
    },
    [adminSession, campusLocations, commitLocations, appendAuditAndNotifyAdmin]
  );

  const adminUpdateCampusLocation = useCallback(
    (
      locationId: string,
      patch: Partial<ManagedCampusLocation>
    ): AdminActionResult => {
      const auth = assertAdminSession(adminSession);
      if (!auth.ok) return auth;

      const target = campusLocations.find((l) => l.id === locationId);
      if (!target) return { ok: false, error: 'Campus location not found.' };

      const now = new Date().toISOString();
      const nextLocations = campusLocations.map((l) =>
        l.id === locationId ? { ...l, ...patch, updatedAt: now } : l
      );
      commitLocations(nextLocations);

      appendAuditAndNotifyAdmin(
        createAuditLogEntry({
          admin: auth.admin,
          action: 'LOCATION_CHANGED',
          entityType: 'location',
          entityId: locationId,
          details: `Updated campus location "${patch.name ?? target.name}"`,
        })
      );

      return { ok: true };
    },
    [adminSession, campusLocations, commitLocations, appendAuditAndNotifyAdmin]
  );

  const adminToggleCampusLocation = useCallback(
    (locationId: string, reason?: string): AdminActionResult => {
      const auth = assertAdminSession(adminSession);
      if (!auth.ok) return auth;

      const target = campusLocations.find((l) => l.id === locationId);
      if (!target) return { ok: false, error: 'Campus location not found.' };

      const nextEnabled = !target.enabled;
      const now = new Date().toISOString();
      const nextLocations = campusLocations.map((l) =>
        l.id === locationId
          ? { ...l, enabled: nextEnabled, updatedAt: now }
          : l
      );
      commitLocations(nextLocations);

      appendAuditAndNotifyAdmin(
        createAuditLogEntry({
          admin: auth.admin,
          action: 'LOCATION_CHANGED',
          entityType: 'location',
          entityId: locationId,
          reason:
            reason ??
            `${nextEnabled ? 'Enabled' : 'Disabled'} campus location`,
          details: `${target.name} -> ${nextEnabled ? 'Enabled' : 'Disabled'}`,
        })
      );

      return { ok: true };
    },
    [adminSession, campusLocations, commitLocations, appendAuditAndNotifyAdmin]
  );

  const adminUpdatePlatformConfig = useCallback(
    (patch: Partial<PlatformConfig>, reason: string): AdminActionResult => {
      const auth = assertAdminSession(adminSession);
      if (!auth.ok) return auth;

      if (!reason.trim()) {
        return {
          ok: false,
          error: 'Please enter a reason when updating platform settings.',
        };
      }

      const now = new Date().toISOString();
      const nextConfig: PlatformConfig = {
        ...platformConfig,
        ...patch,
        updatedAt: now,
        updatedBy: auth.admin.email,
      };
      commitPlatformConfig(nextConfig);

      appendAuditAndNotifyAdmin(
        createAuditLogEntry({
          admin: auth.admin,
          action: 'PLATFORM_SETTING_CHANGED',
          entityType: 'platform_settings',
          entityId: 'global-platform-config',
          reason,
          details: `Updated platform settings (${Object.keys(patch).join(', ')})`,
        }),
        buildAdminSystemNotification({
          kind: 'system',
          title: 'Platform settings updated',
          message: `Updated ${Object.keys(patch).join(', ')}. Reason: ${reason}`,
          status: nextConfig.maintenanceMode ? 'Maintenance' : 'Updated',
        })
      );

      return { ok: true };
    },
    [
      adminSession,
      platformConfig,
      commitPlatformConfig,
      appendAuditAndNotifyAdmin,
    ]
  );

  // Notifications
  const studentNotifications = useMemo(
    () => notifications.filter((n) => n.audience === 'student'),
    [notifications]
  );

  const operatorNotifications = useMemo(() => {
    const vanId = operatorSession?.vanId;
    return notifications.filter(
      (n) =>
        n.audience === 'operator' && (!vanId || !n.vanId || n.vanId === vanId)
    );
  }, [notifications, operatorSession?.vanId]);

  const adminNotifications = useMemo(
    () => notifications.filter((n) => n.audience === 'admin'),
    [notifications]
  );

  const unreadNotificationCount = useMemo(
    () => studentNotifications.filter((n) => !n.read).length,
    [studentNotifications]
  );

  const unreadOperatorNotificationCount = useMemo(
    () => operatorNotifications.filter((n) => !n.read).length,
    [operatorNotifications]
  );

  const unreadAdminNotificationCount = useMemo(
    () => adminNotifications.filter((n) => !n.read).length,
    [adminNotifications]
  );

  const markNotificationRead = useCallback(
    (notificationId: string) => {
      const next = notifications.map((n) =>
        n.id === notificationId ? { ...n, read: true } : n
      );
      commitOrdersAndNotifications(orders, next);
    },
    [notifications, orders, commitOrdersAndNotifications]
  );

  const markAllNotificationsRead = useCallback(
    (audience?: 'student' | 'operator' | 'admin') => {
      const next = notifications.map((n) =>
        !audience || n.audience === audience ? { ...n, read: true } : n
      );
      commitOrdersAndNotifications(orders, next);
    },
    [notifications, orders, commitOrdersAndNotifications]
  );

  const devSampleOrdersCount = useMemo(
    () => orders.filter((o) => o.isTestSample).length,
    [orders]
  );

  const recordPrepRecommendationFeedback = useCallback(
    (params: {
      recommendationId: string;
      vanId: string;
      productId: string;
      productName: string;
      suggestedQuantity: number;
      status: PrepRecommendationStatus;
    }): AdminActionResult => {
      const guard = getOperatorGuard(params.vanId);
      if (!guard.ok) return guard;

      const entry: PrepRecommendationFeedback = {
        ...params,
        updatedAt: new Date().toISOString(),
      };
      const existing = readStorage<PrepRecommendationFeedback[]>(
        STORAGE_KEYS.prepFeedback,
        prepFeedback
      );
      const next = [
        entry,
        ...existing.filter((f) => f.recommendationId !== params.recommendationId),
      ];
      setPrepFeedback(next);
      writeStorage(STORAGE_KEYS.prepFeedback, next);
      return { ok: true };
    },
    [prepFeedback, getOperatorGuard]
  );

  const seedDevSampleOrders = useCallback((): AdminActionResult => {
    const auth = assertAdminSession(adminSession);
    if (!auth.ok) return auth;

    const existingReal = orders.filter((o) => !o.isTestSample);
    const devSamples = buildDevSampleOrders();
    const nextOrders = [...existingReal, ...devSamples];
    commitOrdersAndNotifications(nextOrders, notifications);
    setIncludeTestSamplesInIntel(true);
    return { ok: true };
  }, [adminSession, orders, notifications, commitOrdersAndNotifications]);

  const clearDevSampleOrders = useCallback((): AdminActionResult => {
    const auth = assertAdminSession(adminSession);
    if (!auth.ok) return auth;

    const existingReal = orders.filter((o) => !o.isTestSample);
    commitOrdersAndNotifications(existingReal, notifications);
    setIncludeTestSamplesInIntel(false);
    return { ok: true };
  }, [adminSession, orders, notifications, commitOrdersAndNotifications]);

  const dismissToastNotification = useCallback(() => {
    setLatestToastNotification(null);
  }, []);

  const value: SnackStopContextValue = {
    backendMode,
    role,
    setRole,
    studentSession,
    registerStudent,
    loginStudent,
    logoutStudent,
    operatorSession,
    loginOperator,
    registerOperator,
    logoutOperator,
    adminSession,
    loginAdmin,
    logoutAdmin,
    users,
    activeStudentId,
    setActiveStudentId,
    activeStudent,
    selectedLocation,
    setSelectedLocationById,
    campusLocations,
    enabledCampusLocations,
    searchQuery,
    setSearchQuery,
    vans,
    approvedVans,
    products,
    updateVanProfile,
    updateVanAvailabilityAndLocation,
    addMenuProduct,
    updateMenuProduct,
    toggleProductAvailability,
    deleteMenuProduct,
    cart,
    cartItems,
    totalCartCount,
    cartSubtotal,
    isCartDrawerOpen,
    setIsCartDrawerOpen,
    pendingVanSwitch,
    confirmVanSwitch,
    cancelVanSwitch,
    addToCart,
    incrementCartLine,
    decrementCartLine,
    removeCartLine,
    decrementProductDefaultOrLatest,
    clearCart,
    getProductQuantity,
    isProductAvailable,
    cartHasUnavailableItems,
    getVanDistance,
    filteredVans,
    filteredProducts,
    orders,
    getOrderById,
    placeOrder,
    updateOrderStatus,
    cancelStudentOrder,
    callRequests,
    getCallRequestById,
    getActiveCallForVan,
    submitCallRequest,
    updateCallRequestStatus,
    cancelCallRequest,
    notifications,
    studentNotifications,
    operatorNotifications,
    adminNotifications,
    unreadNotificationCount,
    unreadOperatorNotificationCount,
    unreadAdminNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
    latestToastNotification,
    dismissToastNotification,
    platformConfig,
    auditLogs,
    prepFeedback,
    recordPrepRecommendationFeedback,
    includeTestSamplesInIntel,
    setIncludeTestSamplesInIntel,
    seedDevSampleOrders,
    clearDevSampleOrders,
    devSampleOrdersCount,
    adminSetStudentStatus,
    adminSetOperatorStatus,
    adminAddFoodVan,
    adminUpdateFoodVan,
    adminSetVanApproval,
    adminUpdateMenuProduct,
    adminCorrectOrder,
    adminCorrectCallRequest,
    adminAddCampusLocation,
    adminUpdateCampusLocation,
    adminToggleCampusLocation,
    adminUpdatePlatformConfig,
  };

  return (
    <SnackStopContext.Provider value={value}>
      {children}
    </SnackStopContext.Provider>
  );
}
