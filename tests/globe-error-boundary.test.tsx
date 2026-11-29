import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { GlobeErrorBoundary } from '../src/components/GlobeErrorBoundary';

function ExplodingGlobe({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) {
    throw new Error('WebGL context failed');
  }
  return <div data-testid="globe-ok">3B Küre Hazır</div>;
}

describe('GlobeErrorBoundary', () => {
  it('catches WebGL errors and allows retrying', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let shouldThrow = true;

    const Wrapper = () => <ExplodingGlobe shouldThrow={shouldThrow} />;

    render(
      <GlobeErrorBoundary>
        <Wrapper />
      </GlobeErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText(/3B Küre Görünümü Başlatılamadı/i)).toBeInTheDocument();
    expect(screen.getByText('WebGL context failed')).toBeInTheDocument();

    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: /3B Küreyi Yeniden Dene/i }));

    expect(screen.getByTestId('globe-ok')).toBeInTheDocument();
    consoleSpy.mockRestore();
  });
});
