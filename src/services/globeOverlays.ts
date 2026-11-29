import type { StrategicChokepoint } from '../types/intel';

export interface ChokepointGlobeMarker {
  type: 'chokepoint';
  id: string;
  data: StrategicChokepoint;
  lat: number;
  lng: number;
  isSelected: boolean;
}

export function getChokepointMarkers(
  chokepoints: StrategicChokepoint[],
  visible: boolean,
  selectedId: string | null = null,
): ChokepointGlobeMarker[] {
  if (!visible) return [];
  return chokepoints.map((data) => ({
    type: 'chokepoint',
    id: data.id,
    data,
    lat: data.lat,
    lng: data.lng,
    isSelected: data.id === selectedId,
  }));
}
