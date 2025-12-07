import { render, screen } from '@testing-library/react';
import { it, describe, expect } from 'vitest';
import '@testing-library/jest-dom';


const App = () => <div>no products</div>

describe('app', () => {
  it('renders hello world', () => {
    render(<App />);
    const linkElement = screen.getByText(/no products/i);
    expect(linkElement).toBeInTheDocument();
  })
});
