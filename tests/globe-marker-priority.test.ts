import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getGlobeMarkerZIndex } from '../src/services/globeMarkerPriority';

const componentSource = fs.readFileSync(path.resolve(process.cwd(), 'src/components/GlobeCanvas.tsx'), 'utf8');
const styleSource = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');

describe('globe marker priority', () => {
  it('keeps selected and urgent records above static overlays', () => {
    expect(getGlobeMarkerZIndex('event', 'kritik')).toBeGreaterThan(getGlobeMarkerZIndex('cluster', 'kritik'));
    expect(getGlobeMarkerZIndex('cluster', 'kritik')).toBeGreaterThan(getGlobeMarkerZIndex('chokepoint'));
    expect(getGlobeMarkerZIndex('chokepoint')).toBeGreaterThan(getGlobeMarkerZIndex('region'));
    expect(getGlobeMarkerZIndex('event', 'dusuk', true)).toBeGreaterThan(getGlobeMarkerZIndex('event', 'kritik'));
    expect(getGlobeMarkerZIndex('chokepoint', undefined, true)).toBeGreaterThan(getGlobeMarkerZIndex('event', 'kritik'));
  });

  it('hover exit restores the marker priority instead of lowering selected markers', () => {
    expect(componentSource).toMatch(
      /onmouseleave = \(\) => \{\s*el\.style\.zIndex = String\(getGlobeMarkerZIndex\('event', ev\.severity, isSelected\)\);/
    );
    expect(componentSource).toMatch(
      /onmouseleave = \(\) => \{\s*el\.style\.transform = 'scale\(1\.0\) translateY\(0\)';\s*el\.style\.boxShadow = `0 0 14px \$\{glowColor\}, inset 0 1px 0 rgba\(255, 255, 255, 0\.3\)`;\s*el\.style\.zIndex = String\(getGlobeMarkerZIndex\('region', undefined, isSelected\)\);/
    );
  });

  it('desktop globe markers retain precise visible hit targets', () => {
    expect(styleSource).not.toMatch(/@media \(pointer: coarse\)/);
    expect(styleSource).not.toMatch(/liveuamap-(badge|cluster|chokepoint-badge)::before/);
    expect(styleSource).toMatch(/\.liveuamap-badge:hover/);
    expect(styleSource).toMatch(/\.liveuamap-cluster:hover/);
  });

  it('event hover cards expose source details and stay inside desktop viewport edges', () => {
    expect(componentSource).toMatch(/data-tooltip/);
    expect(componentSource).toMatch(/formatRelativeTimeTr\(ev\.publishedAt\)/);
    expect(componentSource).toMatch(/positionEventTooltip\(el\)/);
    expect(componentSource).toMatch(/tooltipHorizontal = bounds\.left < 160/);
    expect(componentSource).toMatch(/tooltipVertical = bounds\.top < 130/);
    expect(styleSource).toMatch(/content: attr\(data-tooltip\)/);
    expect(styleSource).toMatch(/-webkit-line-clamp: 8/);
    expect(styleSource).toMatch(/data-tooltip-horizontal='left'/);
    expect(styleSource).toMatch(/data-tooltip-horizontal='right'/);
    expect(styleSource).toMatch(/data-tooltip-vertical='below'/);
  });

  it('urgent event markers add non-color severity symbols while retaining category icons', () => {
    expect(componentSource).toMatch(/if \(isUrgent\)/);
    expect(componentSource).toMatch(/ev\.severity === 'kritik' \? '!' : '▲'/);
    expect(componentSource).toMatch(/el\.innerHTML = getCategorySvg/);
    expect(styleSource).toMatch(/\.liveuamap-badge__severity--kritik/);
    expect(styleSource).toMatch(/\.liveuamap-badge__severity--yuksek/);
  });

  it('critical pulse animation runs only for a hovered, focused, or selected marker', () => {
    expect(styleSource).toMatch(/\.liveuamap-badge--kritik::after \{[\s\S]*?opacity: 0;\s*pointer-events: none;/);
    expect(styleSource).toMatch(
      /\.liveuamap-badge--kritik:hover::after,[\s\S]*?\.liveuamap-badge--kritik\.is-selected::after \{\s*animation: globe-event-pulse/
    );
    expect(styleSource).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.liveuamap-badge--kritik::after \{/
    );
  });
});
