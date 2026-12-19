import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SnackStopProvider } from '../context/SnackStopContext';
import { useSnackStop } from '../context/useSnackStop';
import { AppRoutes } from '../App';

function TestHarness({ initialEntries = ['/'] }: { initialEntries?: string[] }) {
  return (
    <SnackStopProvider>
      <MemoryRouter initialEntries={initialEntries}>
        <AppRoutes />
      </MemoryRouter>
    </SnackStopProvider>
  );
}

describe('Swiggy SnackStop End-to-End Integration', () => {
  it('registers a student, orders customised food, and updates order through pickup code to completion', async () => {
    render(<TestHarness initialEntries={['/register']} />);

    // 1. Register new student
    const nameInput = await screen.findByLabelText(
      /Full Name/i,
      {},
      { timeout: 5000 }
    );
    fireEvent.change(nameInput, { target: { value: 'Rohan Mehta' } });
    fireEvent.change(screen.getByLabelText(/University Email/i), {
      target: { value: 'rohan.mehta@nirmauni.ac.in' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Create Student Account/i }));

    expect(
      await screen.findByText(/Welcome to SnackStop, Rohan Mehta/i)
    ).toBeInTheDocument();

    // 2. Navigate to Student Home (/explore) & open The Frankie Stop menu
    fireEvent.click(screen.getByRole('button', { name: /Browse Vans/i }));
    const exploreVansLinks = await screen.findAllByRole(
      'link',
      { name: /Explore Campus Vans|Explore Vans|Order Food/i },
      { timeout: 5000 }
    );
    fireEvent.click(exploreVansLinks[0]);
    const frankieMenus = await screen.findAllByRole(
      'link',
      { name: /View Menu/i },
      { timeout: 5000 }
    );
    fireEvent.click(frankieMenus[0]);

    // 3. Open Veg Frankie customisation modal
    const vegFrankieImg = await screen.findByRole(
      'button',
      { name: /Inspect Veg Frankie/i },
      { timeout: 10000 }
    );
    fireEvent.click(vegFrankieImg);

    const mediumOption = await screen.findByText(/Medium/i);
    fireEvent.click(mediumOption);

    const extraCheeseBtn = screen.getByText(/Extra cheese/i);
    fireEvent.click(extraCheeseBtn);

    // Increase quantity to 2 (₹49 + ₹15 = ₹64 x 2 = ₹128)
    const incBtn = screen.getByRole('button', { name: /Increase quantity/i });
    fireEvent.click(incBtn);

    const addCustomisedBtn = screen.getByRole('button', {
      name: /Add to Cart — ₹128/i,
    });
    fireEvent.click(addCustomisedBtn);

    // 4. Add 1 Cold Coffee (₹59) -> subtotal ₹187
    const coldCoffeeBtn = await screen.findByRole('button', {
      name: /Inspect Cold Coffee/i,
    });
    fireEvent.click(coldCoffeeBtn);
    const addColdCoffeeBtn = await screen.findByRole('button', {
      name: /Add to Cart — ₹59/i,
    });
    fireEvent.click(addColdCoffeeBtn);

    // 5. Open Cart Drawer & go to Checkout
    const bagBtn = screen.getByRole('button', { name: /Open cart with 3 items/i });
    fireEvent.click(bagBtn);

    const checkoutLink = await screen.findByRole(
      'button',
      { name: /Proceed to Checkout/i },
      { timeout: 5000 }
    );
    fireEvent.click(checkoutLink);

    expect(
      await screen.findByText(
        /Almost there\. Your food is getting ready\./i,
        {},
        { timeout: 5000 }
      )
    ).toBeInTheDocument();

    // 6. Place order
    const confirmBtn = screen.getByRole('button', { name: /Confirm Order/i });
    fireEvent.click(confirmBtn);

    expect(
      await screen.findByText(/Your order is confirmed!/i, {}, { timeout: 5000 })
    ).toBeInTheDocument();

    const storedOrders = JSON.parse(
      window.localStorage.getItem('snackstop_orders_v2') || '[]'
    ) as Array<{ orderId: string; pickupCode: string; totalAmount: number; currentStatus: string }>;
    expect(storedOrders).toHaveLength(1);
    expect(storedOrders[0].totalAmount).toBe(187);
    expect(storedOrders[0].currentStatus).toBe('Order Placed');
    const createdPickupCode = storedOrders[0].pickupCode;

    // 7. Navigate to Login Hub -> Sign Out Student -> One-Click Operator Sign-In
    fireEvent.click(screen.getByRole('link', { name: /Student profile/i }));
    fireEvent.click(await screen.findByRole('button', { name: /Sign Out/i }));
    fireEvent.click(
      await screen.findByRole('button', { name: /Food Van Operator/i })
    );
    fireEvent.click(
      await screen.findByRole('button', { name: /The Frankie Stop/i })
    );

    expect(
      await screen.findByText(
        /Good Morning, Food Partner!/i,
        {},
        { timeout: 5000 }
      )
    ).toBeInTheDocument();

    // Accept incoming order
    const incomingBtn = screen.getAllByRole('button', {
      name: /Incoming Orders/i,
    })[0];
    fireEvent.click(incomingBtn);

    const acceptBtn = await screen.findByRole('button', { name: /ACCEPT ORDER/i });
    fireEvent.click(acceptBtn);

    // Move to Active Orders: Start Preparing -> Mark Ready -> Bad Code -> Valid Code -> Mark Completed
    const activeOrdersBtn = screen.getAllByRole('button', {
      name: /Active Orders/i,
    })[0];
    fireEvent.click(activeOrdersBtn);

    fireEvent.click(await screen.findByRole('button', { name: /START PREPARING/i }));
    fireEvent.click(
      await screen.findByRole('button', { name: /MARK READY FOR PICKUP/i })
    );

    const pickupInput = await screen.findByLabelText(/Enter Student Pickup Code/i);
    fireEvent.change(pickupInput, { target: { value: 'Z000' } });
    fireEvent.click(screen.getByRole('button', { name: /CONFIRM PICKUP/i }));
    const errMessages = await screen.findAllByText(/Incorrect pickup code/i);
    expect(errMessages[0]).toBeInTheDocument();

    fireEvent.change(pickupInput, { target: { value: createdPickupCode } });
    fireEvent.click(screen.getByRole('button', { name: /CONFIRM PICKUP/i }));

    fireEvent.click(await screen.findByRole('button', { name: /MARK COMPLETED/i }));

    await waitFor(() => {
      const updated = JSON.parse(
        window.localStorage.getItem('snackstop_orders_v2') || '[]'
      ) as Array<{ currentStatus: string }>;
      expect(updated[0].currentStatus).toBe('Completed');
    });
  }, 20000);

  it('protects admin dashboard routes and enforces student suspension blocking', async () => {
    function ContextInspector() {
      const { adminSession, adminSetStudentStatus, placeOrder, users } =
        useSnackStop();
      return (
        <div>
          <span data-testid="admin-email">{adminSession?.email ?? 'none'}</span>
          <button
            type="button"
            onClick={() => {
              const stu = users.find((u) => u.role === 'student')!;
              adminSetStudentStatus(stu.userId, 'Suspended', 'Policy audit test');
            }}
          >
            SuspendActiveStudent
          </button>
          <button
            type="button"
            onClick={() => {
              const res = placeOrder({
                pickupLocation: {
                  id: 'nirma-main-gate',
                  label: 'Nirma University Main Gate',
                  bayHint: 'Gate',
                },
                pickupSlot: {
                  id: 'asap',
                  label: 'ASAP',
                  estimateNote: '15m',
                  isDemoEstimate: true,
                },
                paymentMethod: 'Pay at Pickup',
              });
              window.localStorage.setItem('test_order_err', res.error ?? '');
            }}
          >
            AttemptBlockedOrder
          </button>
        </div>
      );
    }

    render(
      <SnackStopProvider>
        <MemoryRouter initialEntries={['/admin/login']}>
          <AppRoutes />
          <ContextInspector />
        </MemoryRouter>
      </SnackStopProvider>
    );

    const fillAdmin = await screen.findByRole(
      'button',
      { name: /Fill Demo Admin Details/i },
      { timeout: 5000 }
    );
    fireEvent.click(fillAdmin);
    fireEvent.click(
      screen.getByRole('button', { name: /Sign In to Admin Dashboard/i })
    );

    expect(
      await screen.findByText(
        /Welcome to SnackStop Admin/i,
        {},
        { timeout: 5000 }
      )
    ).toBeInTheDocument();
    expect(screen.getByTestId('admin-email').textContent).toBe(
      'superadmin@snackstop.demo'
    );

    fireEvent.click(screen.getByRole('button', { name: 'SuspendActiveStudent' }));
    fireEvent.click(screen.getByRole('button', { name: 'AttemptBlockedOrder' }));
    expect(window.localStorage.getItem('test_order_err')).toMatch(/suspended/i);
  });
});
