import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { TimelineBar } from '../src/components/TimelineBar';

describe('TimelineBar', () => {
  it('renders time range presets, current window, and visible event count', () => {
    const onSelectTimeRange = vi.fn();
    const onChangeTimelineHours = vi.fn();

    render(
      <TimelineBar
        timeRange="24h"
        timelineHours={24}
        visibleCount={42}
        onSelectTimeRange={onSelectTimeRange}
        onChangeTimelineHours={onChangeTimelineHours}
      />,
    );

    expect(screen.getByText('Son 24 Saat', { selector: 'button' })).toBeInTheDocument();
    expect(screen.getByText('Son 3 Gün')).toBeInTheDocument();
    expect(screen.getByText('Son 7 Gün')).toBeInTheDocument();
    expect(screen.getByText('42 olay gösteriliyor')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Son 3 Gün' }));
    expect(onSelectTimeRange).toHaveBeenCalledWith('3d');

    fireEvent.change(screen.getByLabelText('Zaman çizelgesi saat aralığı'), {
      target: { value: '72' },
    });
    expect(onChangeTimelineHours).toHaveBeenCalledWith(72);
  });

  it('toggles play/pause state on playback button click', () => {
    render(
      <TimelineBar
        timeRange="24h"
        timelineHours={24}
        visibleCount={10}
        onSelectTimeRange={vi.fn()}
        onChangeTimelineHours={vi.fn()}
      />,
    );

    const playBtn = screen.getByLabelText('Zaman akışını oynat');
    fireEvent.click(playBtn);
    expect(screen.getByLabelText('Zaman akışını duraklat')).toBeInTheDocument();
  });
});
