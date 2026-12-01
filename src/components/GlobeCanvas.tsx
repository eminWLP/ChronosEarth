import React, { useEffect, useMemo, useRef, useState } from 'react';
import Globe from 'globe.gl';
import * as THREE from 'three';
import { CATEGORY_META, STRATEGIC_CHOKEPOINTS } from '../services/dataService';
import { getGlobePolygonFeatures } from '../services/globePolygons';
import { getChokepointMarkers } from '../services/globeOverlays';
import { getGlobePixelRatio, scaleGlobePointOfView, type GlobeControlActions } from '../services/globeControls';
import { selectGlobeRingEvents } from '../services/globeRings';
import { createGlobeDensityLayer, getGlobeDensityColor, type GlobeDensityLayer, type GlobeDensityPoint } from '../services/globeDensity';
import { computeCountryEventCounts } from '../services/globeCountryChoropleth';
import {
  getPolygonAltitude,
  getPolygonCapColor,
  getPolygonSideColor,
  getPolygonStrokeColor,
  type PolygonStyleContext,
} from '../services/globePolygonStyles';
import { createAtmosphereHaloMesh, createNightTerminatorLayer, createStarfieldPoints } from '../services/globeAtmosphere';
import { buildPolygonTooltipHtml, createGlobeMarkerElement, type GlobeOverlayItem } from '../services/globeMarkerHtml';
import { useGlobeClusterWorker } from '../hooks/useGlobeClusterWorker';
import { GlobeTelemetryPill } from './globe/GlobeTelemetryPill';
import type {
  CountryFeature,
  CountryIntel,
  DisputedAreaFeature,
  DistrictFeature,
  GlobeViewMode,
  IntelEvent,
  ProvinceFeature,
  ProvinceInfo,
  RegionInfo,
  StrategicChokepoint,
} from '../types/intel';

interface GlobeCanvasProps {
  countries: CountryFeature[];
  provinceFeatures: ProvinceFeature[];
  showProvinces: boolean;
  districtFeatures?: DistrictFeature[];
  showDistricts?: boolean;
  disputedAreas?: DisputedAreaFeature[];
  showDisputedAreas?: boolean;
  events: IntelEvent[];
  viewMode: GlobeViewMode;
  autoRotate: boolean;
  selectedCountry: CountryIntel | null;
  selectedEvent: IntelEvent | null;
  selectedProvince?: ProvinceInfo | null;
  selectedRegion?: RegionInfo | null;
  selectedChokepoint?: StrategicChokepoint | null;
  selectedDisputedArea?: DisputedAreaFeature | null;
  showChokepoints?: boolean;
  showEventDensity: boolean;
  showCountryChoropleth?: boolean;
  focusTarget: { lat: number; lng: number; altitude?: number; nonce: number } | null;
  onRegisterGlobeActions?: (actions: GlobeControlActions | null) => void;
  onSelectCountry: (country: CountryIntel) => void;
  onSelectEvent: (event: IntelEvent) => void;
  onSelectProvince?: (province: ProvinceInfo) => void;
  onSelectRegion?: (region: RegionInfo) => void;
  onSelectChokepoint?: (chokepoint: StrategicChokepoint) => void;
  onSelectDisputedArea?: (area: DisputedAreaFeature) => void;
}

type GlobeInstanceType = InstanceType<typeof Globe>;

const EARTH_NIGHT = '/textures/earth-night.jpg';
const EARTH_BLUE_MARBLE = '/textures/earth-blue-marble.jpg';
const EARTH_DARK = '/textures/earth-dark.jpg';
const EARTH_TOPOLOGY = '/textures/earth-topology.png';

export const GlobeCanvas: React.FC<GlobeCanvasProps> = ({
  countries,
  provinceFeatures,
  showProvinces,
  districtFeatures = [],
  showDistricts = false,
  disputedAreas = [],
  showDisputedAreas = false,
  events,
  viewMode,
  autoRotate,
  selectedCountry,
  selectedEvent,
  selectedProvince,
  selectedRegion,
  selectedChokepoint,
  selectedDisputedArea,
  showChokepoints = true,
  showEventDensity,
  showCountryChoropleth = false,
  focusTarget,
  onRegisterGlobeActions,
  onSelectCountry,
  onSelectEvent,
  onSelectProvince,
  onSelectRegion,
  onSelectChokepoint,
  onSelectDisputedArea,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const globeRef = useRef<GlobeInstanceType | null>(null);
  const nightLayerRef = useRef<THREE.Mesh | null>(null);
  const haloMeshRef = useRef<THREE.Mesh | null>(null);
  const zoomAltitudeRef = useRef(2.2);
  const detailLevelRef = useRef<0 | 1 | 2>(2);
  const [hoveredCountryIso3, setHoveredCountryIso3] = useState<string | null>(null);
  const [hoveredProvinceId, setHoveredProvinceId] = useState<string | null>(null);
  const [hoveredDisputedAreaId, setHoveredDisputedAreaId] = useState<string | null>(null);
  const [isLowMotion, setIsLowMotion] = useState(false);
  const [detailLevel, setDetailLevel] = useState<0 | 1 | 2>(2);
  const clusteredEvents = useGlobeClusterWorker(events, detailLevel, selectedEvent?.id || null);
  const [cameraTelemetry, setCameraTelemetry] = useState<{ lat: number; lng: number; altitude: number }>({
    lat: 39,
    lng: 35,
    altitude: 2.2,
  });
  const [webglLost, setWebglLost] = useState(false);

  const onSelectCountryRef = useRef(onSelectCountry);
  const onSelectEventRef = useRef(onSelectEvent);
  const onSelectProvinceRef = useRef(onSelectProvince);
  const onSelectRegionRef = useRef(onSelectRegion);
  const onSelectChokepointRef = useRef(onSelectChokepoint);
  const onSelectDisputedAreaRef = useRef(onSelectDisputedArea);
  const onRegisterGlobeActionsRef = useRef(onRegisterGlobeActions);
  const selectedCountryRef = useRef(selectedCountry);
  const selectedEventRef = useRef(selectedEvent);
  const selectedProvinceRef = useRef(selectedProvince);
  const selectedRegionRef = useRef(selectedRegion);
  const hoveredCountryIso3Ref = useRef(hoveredCountryIso3);
  const hoveredProvinceIdRef = useRef(hoveredProvinceId);
  const viewModeRef = useRef(viewMode);
  const autoRotateRef = useRef(autoRotate);
  const coarsePointerQueryRef = useRef<MediaQueryList | null>(null);

  onSelectCountryRef.current = onSelectCountry;
  onSelectEventRef.current = onSelectEvent;
  onSelectProvinceRef.current = onSelectProvince;
  onSelectRegionRef.current = onSelectRegion;
  onSelectChokepointRef.current = onSelectChokepoint;
  onSelectDisputedAreaRef.current = onSelectDisputedArea;
  onRegisterGlobeActionsRef.current = onRegisterGlobeActions;
  selectedCountryRef.current = selectedCountry;
  selectedEventRef.current = selectedEvent;
  selectedProvinceRef.current = selectedProvince;
  selectedRegionRef.current = selectedRegion;
  hoveredCountryIso3Ref.current = hoveredCountryIso3;
  hoveredProvinceIdRef.current = hoveredProvinceId;
  viewModeRef.current = viewMode;
  autoRotateRef.current = autoRotate;

  const renderedPolygons = useMemo(
    () =>
      getGlobePolygonFeatures(
        countries,
        provinceFeatures,
        showProvinces,
        selectedCountry?.iso3 || null,
        districtFeatures,
        showDistricts,
        disputedAreas,
        showDisputedAreas,
      ),
    [
      countries,
      provinceFeatures,
      showProvinces,
      selectedCountry?.iso3,
      districtFeatures,
      showDistricts,
      disputedAreas,
      showDisputedAreas,
    ],
  );

  const overlayItems = useMemo<GlobeOverlayItem[]>(() => {
    const eventItems: GlobeOverlayItem[] = clusteredEvents;
    const chokepointItems: GlobeOverlayItem[] = getChokepointMarkers(
      STRATEGIC_CHOKEPOINTS,
      showChokepoints,
      selectedChokepoint?.id || null,
    );

    if (!selectedCountry || detailLevel > 1) {
      return [...eventItems, ...chokepointItems];
    }

    const regions = selectedCountry.regions || [];
    const regionItems: GlobeOverlayItem[] = regions.map((reg) => ({
      type: 'region',
      id: `reg-${reg.id}`,
      data: reg,
      lat: reg.lat,
      lng: reg.lng,
      isSelected: selectedRegion?.id === reg.id,
    }));

    return [...eventItems, ...chokepointItems, ...regionItems];
  }, [clusteredEvents, selectedCountry, detailLevel, showChokepoints, selectedChokepoint?.id, selectedRegion?.id]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const globe = new Globe(container)
      .backgroundColor('#020617')
      .globeImageUrl(EARTH_BLUE_MARBLE)
      .bumpImageUrl(EARTH_TOPOLOGY)
      .showGraticules(true)
      .showAtmosphere(true)
      .atmosphereColor('#38bdf8')
      .atmosphereAltitude(0.11)
      .pointOfView({ lat: 39, lng: 35, altitude: window.innerWidth < 768 ? 2.45 : 2.2 }, 0);

    globeRef.current = globe;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const coarsePointer = window.matchMedia('(pointer: coarse)');
    coarsePointerQueryRef.current = coarsePointer;

    // Desktop GPU kapasitesine göre ekran yoğunluğunu güvenli biçimde seç.
    let rendererDomElement: HTMLCanvasElement | null = null;
    const handleContextLost = (event: Event) => {
      event.preventDefault();
      setWebglLost(true);
    };
    const handleContextRestored = () => {
      setWebglLost(false);
    };
    try {
      const renderer = globe.renderer();
      if (renderer) {
        const device = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
        renderer.setPixelRatio(getGlobePixelRatio({
          devicePixelRatio: window.devicePixelRatio || 1,
          isCoarsePointer: coarsePointer.matches,
          saveData: device.connection?.saveData === true,
          deviceMemory: device.deviceMemory,
          hardwareConcurrency: navigator.hardwareConcurrency,
        }));
        rendererDomElement = renderer.domElement;
        rendererDomElement.addEventListener('webglcontextlost', handleContextLost);
        rendererDomElement.addEventListener('webglcontextrestored', handleContextRestored);
      }
    } catch {
      // ignore
    }

    const controls = globe.controls();
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 112;
    controls.maxDistance = 460;
    const device = navigator as Navigator & { connection?: { saveData?: boolean } };
    const lowMotion = prefersReducedMotion.matches || coarsePointer.matches || device.connection?.saveData === true;
    setIsLowMotion(lowMotion);
    if (document.visibilityState === 'hidden') {
      globe.pauseAnimation();
    }
    controls.autoRotate = document.visibilityState === 'visible' && autoRotateRef.current && !lowMotion;
    controls.autoRotateSpeed = 0.32;
    globe.onZoom((pointOfView) => {
      zoomAltitudeRef.current = pointOfView.altitude;
      const nextLat = Number(pointOfView.lat.toFixed(2));
      const nextLng = Number(pointOfView.lng.toFixed(2));
      const nextAlt = Number(pointOfView.altitude.toFixed(2));
      setCameraTelemetry((prev) =>
        prev.lat === nextLat && prev.lng === nextLng && prev.altitude === nextAlt
          ? prev
          : { lat: nextLat, lng: nextLng, altitude: nextAlt }
      );
      const nextDetailLevel: 0 | 1 | 2 = pointOfView.altitude > 1.8 ? 2 : pointOfView.altitude > 0.85 ? 1 : 0;
      if (detailLevelRef.current !== nextDetailLevel) {
        detailLevelRef.current = nextDetailLevel;
        setDetailLevel(nextDetailLevel);
      }
    });
    const changeZoom = (scale: number) => {
      globe.pointOfView(scaleGlobePointOfView(globe.pointOfView(), scale), 360);
    };
    onRegisterGlobeActionsRef.current?.({
      zoomIn: () => changeZoom(0.78),
      zoomOut: () => changeZoom(1.28),
    });

    const updateVisibility = () => {
      const isVisible = document.visibilityState === 'visible';
      const lowMotionRequested = prefersReducedMotion.matches
        || coarsePointer.matches
        || device.connection?.saveData === true;
      setIsLowMotion(lowMotionRequested);
      controls.autoRotate = isVisible && autoRotateRef.current && !lowMotionRequested;
      if (isVisible) globe.resumeAnimation();
      else globe.pauseAnimation();
    };
    document.addEventListener('visibilitychange', updateVisibility);
    prefersReducedMotion.addEventListener('change', updateVisibility);
    coarsePointer.addEventListener('change', updateVisibility);

    const scene = globe.scene();

    // Uzay yıldız alanı, gece terminatörü ve atmosfer halesi
    const starCount = window.innerWidth < 768 ? 700 : 1400;
    const stars = createStarfieldPoints(starCount);
    scene.add(stars);

    const { mesh: nightMesh, material: nightMat, updateSun: updateNightTerminator } = createNightTerminatorLayer(EARTH_NIGHT);
    scene.add(nightMesh);
    nightLayerRef.current = nightMesh;
    const nightUpdateInterval = window.setInterval(updateNightTerminator, 60_000);

    const haloMesh = createAtmosphereHaloMesh();
    scene.add(haloMesh);
    haloMeshRef.current = haloMesh;

    // Poligon Tooltip ve Vektör Etkileşimi
    globe
      .polygonLabel((d: object) => buildPolygonTooltipHtml(d, selectedCountryRef.current?.nameTr))
      .onPolygonHover((hoverD: object | null) => {
        const feat = hoverD as (CountryFeature & {
          isProvinceFeature?: boolean;
          isDistrictFeature?: boolean;
          isDisputedAreaFeature?: boolean;
        }) | null;
        if (feat?.isDisputedAreaFeature) {
          setHoveredDisputedAreaId(String(feat.id || ''));
          setHoveredProvinceId(null);
          setHoveredCountryIso3(null);
        } else if (feat?.isProvinceFeature) {
          setHoveredDisputedAreaId(null);
          setHoveredProvinceId(String(feat.id || ''));
          setHoveredCountryIso3(null);
        } else if (feat?.isDistrictFeature) {
          setHoveredDisputedAreaId(null);
          setHoveredProvinceId(null);
          setHoveredCountryIso3(null);
        } else {
          setHoveredDisputedAreaId(null);
          setHoveredProvinceId(null);
          setHoveredCountryIso3(feat?.properties?.iso3 || null);
        }
        if (containerRef.current) {
          containerRef.current.style.cursor = feat ? 'pointer' : 'grab';
        }
      })
      .onPolygonClick((clickedD: object) => {
        const feat = clickedD as (CountryFeature & {
          isProvinceFeature?: boolean;
          isDistrictFeature?: boolean;
          isDisputedAreaFeature?: boolean;
          properties?: Record<string, unknown>;
        });
        if (feat?.isDisputedAreaFeature) {
          onSelectDisputedAreaRef.current?.(feat as unknown as DisputedAreaFeature);
        } else if (feat?.isDistrictFeature) {
          const dist = feat.properties as unknown as DistrictFeature['properties'];
          globe.pointOfView({ lat: dist.lat, lng: dist.lng, altitude: 0.55 }, 650);
        } else if (feat?.isProvinceFeature) {
          const prov = feat.properties as unknown as ProvinceFeature['properties'];
          if (onSelectProvinceRef.current) {
            onSelectProvinceRef.current({
              id: prov.hcKey,
              name: prov.name,
              countryIso3: prov.countryIso3,
              lat: prov.lat,
              lng: prov.lng,
              population: prov.population,
              plateCode: prov.plateCode,
              region: prov.region,
              altitude: 0.75,
            });
          }
        } else if (feat?.properties) {
          onSelectCountryRef.current(feat.properties as unknown as CountryIntel);
        }
      })
      // Liveuamap Stili Dairesel İkon Rozetleri & Dinamik Bölge Taktik Kapsülleri
      .htmlLat((d: object) => (d as GlobeOverlayItem).lat)
      .htmlLng((d: object) => (d as GlobeOverlayItem).lng)
      .htmlAltitude((d: object) => {
        const item = d as GlobeOverlayItem;
        if (item.type === 'chokepoint') return 0.038;
        return item.type === 'region' || item.type === 'cluster' ? 0.024 : 0.014;
      })
      .htmlElement((d: object) =>
        createGlobeMarkerElement(d as GlobeOverlayItem, {
          isRegionSelected: (regionId) =>
            Boolean(selectedCountryRef.current?.iso3 && selectedRegionRef.current?.id === regionId),
          isEventSelected: (eventId) => selectedEventRef.current?.id === eventId,
          onSelectRegion: (reg) => onSelectRegionRef.current?.(reg),
          onSelectChokepoint: (cp) => onSelectChokepointRef.current?.(cp),
          onSelectEvent: (ev) => onSelectEventRef.current?.(ev),
          onZoomCluster: (lat, lng, altitude) => globe.pointOfView({ lat, lng, altitude }, 850),
        })
      )
      // Yalnızca kaynak olayları için hareketli halkalar çizilir.
      .ringLat((d: object) => (d as { lat: number }).lat)
      .ringLng((d: object) => (d as { lng: number }).lng)
      .ringColor((d: object) => {
        const item = d as IntelEvent;
        return CATEGORY_META[item.category].color;
      })
      .ringMaxRadius((d: object) => {
        const item = d as IntelEvent;
        return item.severity === 'kritik' ? 5.2 : 3.2;
      })
      .ringPropagationSpeed(2.2)
      .ringRepeatPeriod((d: object) => {
        const item = d as IntelEvent;
        return item.severity === 'kritik' ? 1100 : 1800;
      })
      .arcsData([]);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          globe.width(width).height(height);
        }
      }
    });
    resizeObserver.observe(container);

    return () => {
      document.removeEventListener('visibilitychange', updateVisibility);
      prefersReducedMotion.removeEventListener('change', updateVisibility);
      coarsePointer.removeEventListener('change', updateVisibility);
      rendererDomElement?.removeEventListener('webglcontextlost', handleContextLost);
      rendererDomElement?.removeEventListener('webglcontextrestored', handleContextRestored);
      window.clearInterval(nightUpdateInterval);
      resizeObserver.disconnect();
      onRegisterGlobeActionsRef.current?.(null);
      stars.geometry.dispose();
      (stars.material as THREE.Material).dispose();
      nightMesh.geometry.dispose();
      nightMat.dispose();
      const ownedTexture = nightMat.userData.ownedTexture as THREE.Texture | undefined;
      if (ownedTexture) {
        ownedTexture.userData.disposed = true;
        ownedTexture.dispose();
      }
      haloMesh.geometry.dispose();
      (haloMesh.material as THREE.Material).dispose();
      try {
        globe.renderer()?.dispose();
      } catch {
        // WebGL bağlamı zaten kaybolmuş olabilir.
      }
      (globe as unknown as { _destructor?: () => void })._destructor?.();
      container.innerHTML = '';
      globeRef.current = null;
    };
  }, []);

  useEffect(() => {
    const globe = globeRef.current;
    if (!globe) return;

    if (viewMode === 'satellite') {
      globe
        .globeImageUrl(EARTH_BLUE_MARBLE)
        .bumpImageUrl(EARTH_TOPOLOGY)
        .atmosphereColor('#1789c2')
        .atmosphereAltitude(0.085);
      if (nightLayerRef.current) {
        nightLayerRef.current.visible = true;
      }
      if (haloMeshRef.current) {
        (haloMeshRef.current.material as THREE.ShaderMaterial).uniforms.glowColor.value.set(
          '#0c5b87'
        );
      }
    } else {
      globe
        .globeImageUrl(EARTH_DARK)
        .bumpImageUrl(EARTH_TOPOLOGY)
        .atmosphereColor('#0d567d')
        .atmosphereAltitude(0.085);
      if (nightLayerRef.current) {
        nightLayerRef.current.visible = false;
      }
      if (haloMeshRef.current) {
        (haloMeshRef.current.material as THREE.ShaderMaterial).uniforms.glowColor.value.set(
          '#0c5b87'
        );
      }
    }
  }, [viewMode]);

  useEffect(() => {
    const globe = globeRef.current;
    if (!globe) return;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const device = navigator as Navigator & { connection?: { saveData?: boolean } };
    const isCoarsePointer = coarsePointerQueryRef.current?.matches ?? false;
    globe.controls().autoRotate = document.visibilityState === 'visible'
      && autoRotate
      && !prefersReducedMotion.matches
      && !isCoarsePointer
      && device.connection?.saveData !== true;
  }, [autoRotate, isLowMotion]);

  const countryActivityCounts = useMemo(
    () => (showCountryChoropleth ? computeCountryEventCounts(events) : new Map<string, number>()),
    [events, showCountryChoropleth]
  );
  const maxCountryActivity = useMemo(() => {
    let max = 0;
    for (const count of countryActivityCounts.values()) {
      if (count > max) max = count;
    }
    return max;
  }, [countryActivityCounts]);

  // Poligon Geometri Verisi: Yalnızca sınır veri kümesi değiştiğinde yeniden yüklenir
  useEffect(() => {
    const globe = globeRef.current;
    if (!globe) return;
    globe.polygonsData(renderedPolygons);
  }, [renderedPolygons]);

  // Poligon Stil Erişimcileri: Hover/Seçim değişiminde geometriyi yeniden üçgenlemeden günceller
  useEffect(() => {
    const globe = globeRef.current;
    if (!globe) return;

    const styleCtx: PolygonStyleContext = {
      selectedCountryIso3: selectedCountry?.iso3 || null,
      hoveredCountryIso3,
      selectedProvinceId: selectedProvince?.id || null,
      hoveredProvinceId,
      selectedDisputedAreaId: selectedDisputedArea?.id || null,
      hoveredDisputedAreaId,
      viewMode,
      showCountryChoropleth,
      countryActivityCounts,
      maxCountryActivity,
    };

    globe
      .polygonAltitude((d: object) => getPolygonAltitude(d, styleCtx))
      .polygonCapColor((d: object) => getPolygonCapColor(d, styleCtx))
      .polygonSideColor((d: object) => getPolygonSideColor(d))
      .polygonStrokeColor((d: object) => getPolygonStrokeColor(d, styleCtx));
  }, [
    selectedCountry,
    selectedProvince,
    selectedDisputedArea,
    hoveredCountryIso3,
    hoveredProvinceId,
    hoveredDisputedAreaId,
    viewMode,
    showCountryChoropleth,
    countryActivityCounts,
    maxCountryActivity,
  ]);

  useEffect(() => {
    const globe = globeRef.current;
    if (!globe) return;

    const visibleRingLimit = detailLevel === 2 ? 2 : detailLevel === 1 ? 4 : 8;
    const selectedCenter = selectedEvent && selectedEvent.lat !== null && selectedEvent.lng !== null
      ? { lat: selectedEvent.lat, lng: selectedEvent.lng }
      : globe.pointOfView();
    const ringEvents = selectGlobeRingEvents(
      events,
      selectedEvent,
      selectedCenter,
      visibleRingLimit,
      isLowMotion,
    );
    globe
      .htmlElementsData(overlayItems)
      .ringsData(ringEvents)
      .arcsData([]);
  }, [events, overlayItems, selectedEvent, isLowMotion, detailLevel]);

  const densityLayers = useMemo(
    () => showEventDensity ? createGlobeDensityLayer(events, detailLevel) : [],
    [events, detailLevel, showEventDensity]
  );

  useEffect(() => {
    const globe = globeRef.current;
    if (!globe) return;

    globe
      .heatmapsData(densityLayers)
      .heatmapPoints((layer: object) => (layer as GlobeDensityLayer).points)
      .heatmapPointLat((point: object) => (point as GlobeDensityPoint).lat)
      .heatmapPointLng((point: object) => (point as GlobeDensityPoint).lng)
      .heatmapPointWeight((point: object) => (point as GlobeDensityPoint).weight)
      .heatmapBandwidth((layer: object) => (layer as GlobeDensityLayer).bandwidth)
      .heatmapColorFn(() => getGlobeDensityColor)
      .heatmapColorSaturation(1.5)
      .heatmapBaseAltitude(0.004)
      .heatmapTopAltitude((layer: object) => (layer as GlobeDensityLayer).topAltitude)
      .heatmapsTransitionDuration(isLowMotion ? 0 : 180);
  }, [densityLayers, isLowMotion]);

  useEffect(() => {
    const globe = globeRef.current;
    if (!globe || !focusTarget) return;
    globe.pointOfView(
      {
        lat: focusTarget.lat,
        lng: focusTarget.lng,
        altitude: focusTarget.altitude ?? 1.45,
      },
      950
    );
  }, [focusTarget]);

  return (
    <div className="absolute inset-0 z-0 isolate w-full h-full overflow-hidden bg-slate-950">
      <div
        ref={containerRef}
        role="region"
        className="w-full h-full"
        aria-label="3D Küresel İstihbarat ve Şehir Küresi"
      />
      <GlobeTelemetryPill
        lat={cameraTelemetry.lat}
        lng={cameraTelemetry.lng}
        altitude={cameraTelemetry.altitude}
        webglLost={webglLost}
      />
    </div>
  );
};
