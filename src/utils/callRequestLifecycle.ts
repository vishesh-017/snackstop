import type {
  CallRequest,
  CallRequestStatus,
  OrderActor,
  OrderNotification,
  Van,
} from '../types/snackstop';

export const CALL_REQUEST_PROGRESS_STEPS: {
  status: CallRequestStatus;
  shortTitle: string;
  studentMessage: string;
}[] = [
  {
    status: 'Pending',
    shortTitle: 'Request Placed',
    studentMessage: 'Your Call the Van request has been sent to the van operator.',
  },
  {
    status: 'Accepted',
    shortTitle: 'Accepted',
    studentMessage: 'The food van operator accepted your pickup request.',
  },
  {
    status: 'On the Way',
    shortTitle: 'On the Way',
    studentMessage:
      'Operator updated status: heading toward your requested campus point.',
  },
  {
    status: 'Arrived',
    shortTitle: 'Arrived',
    studentMessage:
      'The food van has arrived near your requested campus pickup point!',
  },
];

export const ALLOWED_CALL_TRANSITIONS: Record<
  CallRequestStatus,
  CallRequestStatus[]
> = {
  Pending: ['Accepted', 'Rejected', 'Cancelled'],
  Accepted: ['On the Way'],
  'On the Way': ['Arrived'],
  Arrived: [],
  Rejected: [],
  Cancelled: [],
};

export function isValidCallTransition(
  current: CallRequestStatus,
  next: CallRequestStatus
): boolean {
  return ALLOWED_CALL_TRANSITIONS[current]?.includes(next) ?? false;
}

export function getCallRequestTimestamp(
  req: CallRequest,
  status: CallRequestStatus
): string | null {
  switch (status) {
    case 'Pending':
      return req.createdAt;
    case 'Accepted':
      return req.acceptedAt;
    case 'On the Way':
      return req.onTheWayAt;
    case 'Arrived':
      return req.arrivedAt;
    case 'Rejected':
      return req.rejectedAt;
    case 'Cancelled':
      return req.cancelledAt;
    default:
      return null;
  }
}

export function createCallRequestRecord(params: {
  van: Van;
  requestedLocation: string;
  studentId?: string;
}): CallRequest {
  const now = new Date().toISOString();
  const rand = Math.floor(1000 + Math.random() * 9000);
  const requestId = `CR-${Date.now().toString().slice(-3)}${rand}`;

  return {
    id: requestId,
    requestId,
    studentId: params.studentId ?? 'student-nirma-demo',
    vanId: params.van.id,
    vanName: params.van.name,
    requestedLocation: params.requestedLocation,
    currentLocation: params.van.currentLocation,
    status: 'Pending',
    createdAt: now,
    acceptedAt: null,
    onTheWayAt: null,
    arrivedAt: null,
    rejectedAt: null,
    cancelledAt: null,
    statusHistory: [
      {
        previousStatus: null,
        newStatus: 'Pending',
        timestamp: now,
        updatedBy: 'student',
        note: `Requested at ${params.requestedLocation}`,
      },
    ],
    isDemo: true,
  };
}

export function transitionCallRequestStatus(params: {
  request: CallRequest;
  nextStatus: CallRequestStatus;
  updatedBy: OrderActor;
}):
  | { ok: true; updatedRequest: CallRequest }
  | { ok: false; error: string } {
  const { request, nextStatus, updatedBy } = params;
  const current = request.status;

  if (
    current === 'Arrived' ||
    current === 'Rejected' ||
    current === 'Cancelled'
  ) {
    return {
      ok: false,
      error: `Request ${request.requestId} is already "${current}" and cannot be changed.`,
    };
  }

  if (updatedBy !== 'operator' && nextStatus !== 'Cancelled') {
    return {
      ok: false,
      error: 'Only the food van operator can update Call the Van progress.',
    };
  }

  if (updatedBy === 'operator' && nextStatus === 'Cancelled') {
    return {
      ok: false,
      error: 'Only students can cancel a pending Call the Van request.',
    };
  }

  if (!isValidCallTransition(current, nextStatus)) {
    return {
      ok: false,
      error: `Invalid transition from "${current}" to "${nextStatus}".`,
    };
  }

  const now = new Date().toISOString();

  const updatedRequest: CallRequest = {
    ...request,
    status: nextStatus,
    currentLocation:
      nextStatus === 'Arrived'
        ? request.requestedLocation
        : request.currentLocation,
    acceptedAt: nextStatus === 'Accepted' ? now : request.acceptedAt,
    onTheWayAt: nextStatus === 'On the Way' ? now : request.onTheWayAt,
    arrivedAt: nextStatus === 'Arrived' ? now : request.arrivedAt,
    rejectedAt: nextStatus === 'Rejected' ? now : request.rejectedAt,
    cancelledAt: nextStatus === 'Cancelled' ? now : request.cancelledAt,
    statusHistory: [
      ...request.statusHistory,
      {
        previousStatus: current,
        newStatus: nextStatus,
        timestamp: now,
        updatedBy,
        note:
          nextStatus === 'Arrived'
            ? `Van arrived at ${request.requestedLocation}`
            : undefined,
      },
    ],
  };

  return { ok: true, updatedRequest };
}

export function buildCallRequestNotification(
  request: CallRequest,
  audience: 'student' | 'operator'
): OrderNotification {
  if (audience === 'operator') {
    const isCancelled = request.status === 'Cancelled';
    return {
      id: `notif-op-${request.requestId}-${request.status}-${Date.now()}`,
      audience: 'operator',
      kind: 'call_request',
      requestId: request.requestId,
      vanId: request.vanId,
      vanName: request.vanName,
      status: request.status,
      title: isCancelled
        ? 'Student cancelled a request'
        : 'New Call the Van request received',
      message: isCancelled
        ? `${request.studentId} cancelled request ${request.requestId} (${request.requestedLocation}).`
        : `${request.studentId} requested ${request.vanName} at ${request.requestedLocation}.`,
      createdAt: new Date().toISOString(),
      read: false,
    };
  }

  const studentCopy: Record<
    CallRequestStatus,
    { title: string; message: string }
  > = {
    Pending: {
      title: 'Call request sent',
      message: `Your request for ${request.vanName} at ${request.requestedLocation} is pending.`,
    },
    Accepted: {
      title: 'Van accepted your request!',
      message: `${request.vanName} accepted your request for ${request.requestedLocation}.`,
    },
    'On the Way': {
      title: 'Van is on the way!',
      message: `${request.vanName} is heading toward ${request.requestedLocation}.`,
    },
    Arrived: {
      title: 'Van has arrived!',
      message: `${request.vanName} has arrived at ${request.requestedLocation}.`,
    },
    Rejected: {
      title: 'Van rejected your request',
      message: `${request.vanName} could not move to ${request.requestedLocation} right now.`,
    },
    Cancelled: {
      title: 'Call request cancelled',
      message: `Your Call the Van request ${request.requestId} was cancelled.`,
    },
  };

  const copy = studentCopy[request.status];

  return {
    id: `notif-st-${request.requestId}-${request.status}-${Date.now()}`,
    audience: 'student',
    kind: 'call_request',
    requestId: request.requestId,
    vanId: request.vanId,
    vanName: request.vanName,
    status: request.status,
    title: copy.title,
    message: copy.message,
    createdAt: new Date().toISOString(),
    read: false,
  };
}

export function getCallStatusBadgeStyle(status: CallRequestStatus): string {
  switch (status) {
    case 'Pending':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'Accepted':
      return 'bg-[#FFF8F2] text-[#FC8019] border-[#FC8019]/30';
    case 'On the Way':
      return 'bg-purple-50 text-[#6B21A8] border-purple-200';
    case 'Arrived':
      return 'bg-emerald-600 text-white border-emerald-600';
    case 'Rejected':
    case 'Cancelled':
      return 'bg-red-50 text-red-700 border-red-200';
    default:
      return 'bg-neutral-100 text-neutral-700 border-neutral-200';
  }
}
