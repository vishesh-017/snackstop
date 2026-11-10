import { describe, expect, it } from 'vitest';
import { NEARBY_VANS } from '../data/snackstopData';
import {
  createCallRequestRecord,
  transitionCallRequestStatus,
} from '../utils/callRequestLifecycle';

describe('Call the Van Request Lifecycle', () => {
  it('progresses Pending -> Accepted -> On the Way -> Arrived cleanly', () => {
    const van = NEARBY_VANS[0];
    const req = createCallRequestRecord({
      van,
      requestedLocation: 'Nirma University Hostel Area',
      studentId: 'student-01',
    });

    expect(req.status).toBe('Pending');

    const accepted = transitionCallRequestStatus({
      request: req,
      nextStatus: 'Accepted',
      updatedBy: 'operator',
    });
    expect(accepted.ok).toBe(true);
    if (!accepted.ok) return;

    const onTheWay = transitionCallRequestStatus({
      request: accepted.updatedRequest,
      nextStatus: 'On the Way',
      updatedBy: 'operator',
    });
    expect(onTheWay.ok).toBe(true);
    if (!onTheWay.ok) return;

    const arrived = transitionCallRequestStatus({
      request: onTheWay.updatedRequest,
      nextStatus: 'Arrived',
      updatedBy: 'operator',
    });
    expect(arrived.ok).toBe(true);
    if (!arrived.ok) return;
    expect(arrived.updatedRequest.currentLocation).toBe('Nirma University Hostel Area');
    expect(arrived.updatedRequest.statusHistory).toHaveLength(4);
  });

  it('prevents invalid transitions and enforces student-only cancellation', () => {
    const req = createCallRequestRecord({
      van: NEARBY_VANS[1],
      requestedLocation: 'Nirma University Main Gate',
    });

    const opCancel = transitionCallRequestStatus({
      request: req,
      nextStatus: 'Cancelled',
      updatedBy: 'operator',
    });
    expect(opCancel.ok).toBe(false);

    const skipArrive = transitionCallRequestStatus({
      request: req,
      nextStatus: 'Arrived',
      updatedBy: 'operator',
    });
    expect(skipArrive.ok).toBe(false);

    const studentCancel = transitionCallRequestStatus({
      request: req,
      nextStatus: 'Cancelled',
      updatedBy: 'student',
    });
    expect(studentCancel.ok).toBe(true);
  });
});
