import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { fetchForecasts } from '@/features/dispatch/api';
import { FuelProduct } from '@/features/dispatch/constants';
import { Dashboard } from '.';

vi.mock('@/features/dispatch/api', () => ({ fetchForecasts: vi.fn() }));

describe('Dashboard', () => {
  it('shows the last dip, average sales and days to runout for each tank', async () => {
    vi.mocked(fetchForecasts).mockResolvedValue([
      {
        siteId: 1,
        siteName: 'Main site',
        lastDipAt: null,
        daysToRunout: 4.5,
        dipRequestedAt: null,
        tanks: [
          {
            product: FuelProduct.Regular,
            volumeLitres: 111,
            dipTcVolumeLitres: 222,
            dipUllage90Litres: 333,
            availableLitres: 444,
            avgDailySalesLitres: 555,
            daysToRunout: 4.5,
          },
        ],
      },
    ]);

    render(<Dashboard />);

    const headers = await screen.findAllByRole('columnheader');
    expect(headers.map((h) => h.textContent)).toEqual([
      'Tank',
      'TC volume',
      '90% ullage',
      'Average sales per day',
      'Days to runout',
    ]);
    const cells = screen.getAllByRole('cell').slice(1);
    expect(cells.map((c) => c.textContent)).toEqual([
      '222 L',
      '333 L',
      '555 L',
      '4.5 days',
    ]);
  });

  it('marks only the sites that are running low as ready to delivery', async () => {
    const site = {
      lastDipAt: null,
      dipRequestedAt: null,
      tanks: [],
    };
    vi.mocked(fetchForecasts).mockResolvedValue([
      { ...site, siteId: 1, siteName: 'Low', daysToRunout: 3 },
      { ...site, siteId: 2, siteName: 'Stocked', daysToRunout: 3.1 },
      { ...site, siteId: 3, siteName: 'Unknown', daysToRunout: null },
    ]);

    render(<Dashboard />);

    const label = await screen.findByText('Ready to delivery');
    expect(label.parentElement).toHaveTextContent('Low');
  });
});
