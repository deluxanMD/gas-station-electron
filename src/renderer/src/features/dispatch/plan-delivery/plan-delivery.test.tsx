import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import {
  createTrip,
  fetchDrivers,
  fetchForecasts,
  fetchOutages,
  fetchSites,
  fetchTrailers,
  fetchTrucks,
} from '@/features/dispatch/api';
import { FuelProduct } from '@/features/dispatch/constants';
import { PlanDelivery } from '.';

vi.mock('@/features/dispatch/api', () => ({
  createTrip: vi.fn(),
  fetchDrivers: vi.fn(),
  fetchForecasts: vi.fn(),
  fetchOutages: vi.fn(),
  fetchSites: vi.fn(),
  fetchTrailers: vi.fn(),
  fetchTrucks: vi.fn(),
}));

const unit = { plate: null, active: true };

function mockOptions(): void {
  vi.mocked(fetchDrivers).mockResolvedValue([
    { id: 3, name: 'Sam', phone: null, email: null, active: true },
  ]);
  vi.mocked(fetchTrucks).mockResolvedValue([
    { ...unit, id: 1, unitNumber: 'T-1' },
  ]);
  vi.mocked(fetchTrailers).mockResolvedValue([
    { ...unit, id: 2, unitNumber: 'TR-2', compartmentLitres: [8000, 6000] },
  ]);
  vi.mocked(fetchOutages).mockResolvedValue([]);
  vi.mocked(fetchSites).mockResolvedValue([
    {
      id: 1,
      name: 'Main',
      address: null,
      active: true,
      tanks: [
        {
          tankNumber: 1,
          product: FuelProduct.Regular,
          capacityLitres: 50_000,
          safeFillLitres: 45_000,
          bufferLitres: 2000,
        },
      ],
    },
  ]);
  vi.mocked(fetchForecasts).mockResolvedValue([
    {
      siteId: 1,
      siteName: 'Main',
      lastDipAt: null,
      daysToRunout: null,
      dipRequestedAt: null,
      tanks: [
        {
          product: FuelProduct.Regular,
          volumeLitres: 0,
          dipTcVolumeLitres: 0,
          dipUllage90Litres: 10_000,
          availableLitres: 10_000,
          avgDailySalesLitres: null,
          daysToRunout: null,
        },
      ],
    },
  ]);
}

describe('PlanDelivery', () => {
  it('adds a load once the driver is chosen and fills it from the site popup', async () => {
    mockOptions();
    vi.mocked(createTrip).mockResolvedValue({} as never);
    const onPlanned = vi.fn();
    const user = userEvent.setup();
    render(<PlanDelivery onPlanned={onPlanned} />);

    const addLoad = await screen.findByRole('button', { name: 'Add load' });
    await user.selectOptions(screen.getByLabelText('Truck'), '1');
    await user.selectOptions(screen.getByLabelText('Trailer'), '2');
    expect(addLoad).toBeDisabled();
    await user.selectOptions(screen.getByLabelText('Driver'), '3');
    await user.click(addLoad);

    await user.type(
      screen.getByLabelText('Truck origination location'),
      'Yard',
    );
    await user.type(screen.getByLabelText('Fuel pickup terminal'), 'Oakville');
    await user.selectOptions(screen.getByLabelText('Site'), '1');

    expect(screen.getByRole('dialog')).toHaveTextContent('45,000 L');
    await user.selectOptions(
      screen.getByLabelText('Compartment 1 fuel'),
      FuelProduct.Regular,
    );
    await user.type(screen.getByLabelText('Compartment 1 litres'), '9000');
    await user.click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.getByRole('alert')).toHaveTextContent('holds 8000');

    await user.clear(screen.getByLabelText('Compartment 1 litres'));
    await user.type(screen.getByLabelText('Compartment 1 litres'), '7000');
    await user.click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Save delivery plan' }),
    );
    expect(createTrip).toHaveBeenCalledWith(
      expect.objectContaining({
        driverId: 3,
        loads: [
          {
            terminal: 'Oakville',
            compartments: [
              {
                compartmentNumber: 1,
                product: FuelProduct.Regular,
                litres: 7000,
                siteId: 1,
              },
            ],
          },
        ],
      }),
    );
    expect(onPlanned).toHaveBeenCalled();
  });
});
