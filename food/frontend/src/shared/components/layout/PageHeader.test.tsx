import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { PageHeader } from './PageHeader';

describe('PageHeader', () => {
  it('does not trigger onBackClick when clicking outside the back button', async () => {
    const onBackClick = vi.fn();
    render(<PageHeader title="Test title" onBackClick={onBackClick} />);

    fireEvent.click(screen.getByText('Test title'));

    expect(onBackClick).not.toHaveBeenCalled();
  });
});
