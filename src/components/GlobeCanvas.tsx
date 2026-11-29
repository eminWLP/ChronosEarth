import React, { useEffect, useMemo, useRef, useState } from 'react';
import Globe from 'globe.gl';
import * as THREE from 'three';
import { CATEGORY_META, formatNumberTr, formatRelativeTimeTr, getCategorySvg, STRATEGIC_CHOKEPOINTS } from '../services/dataService';
import {
  groupEventsForGlobe,
  SPATIAL_CLUSTER_THRESHOLD,
  type GlobeClusterWorkerRequest,
  type GlobeClusterWorkerResponse,
  type GlobeEventGroup,
} from '../services/globeClusters';
import { getGlobePolygonFeatures } from '../services/globePolygons';
import { getChokepointMarkers } from '../services/globeOverlays';
import { getClusterFocusAltitude, getGlobePixelRatio, scaleGlobePointOfView, type GlobeControlActions } from '../services/globeControls';
import { getGlobeMarkerZIndex } from '../services/globeMarkerPriority';
import { selectGlobeRingEvents } from '../services/globeRings';
import { createGlobeDensityLayer, getGlobeDensityColor, type GlobeDensityLayer, type GlobeDensityPoint } from '../services/globeDensity';
import { getSubsolarPoint } from '../services/sunPosition';
import type {
  CountryFeature,
  CountryIntel,
  EventCategory,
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
  events: IntelEvent[];
  viewMode: GlobeViewMode;
  autoRotate: boolean;
  selectedCountry: CountryIntel | null;
  selectedEvent: IntelEvent | null;
  selectedProvince?: ProvinceInfo | null;
  selectedRegion?: RegionInfo | null;
  selectedChokepoint?: StrategicChokepoint | null;
  showChokepoints?: boolean;
  showEventDensity: boolean;
  focusTarget: { lat: number; lng: number; altitude?: number; nonce: number } | null;
  onRegisterGlobeActions?: (actions: GlobeControlActions | null) => void;
  onSelectCountry: (country: CountryIntel) => void;
  onSelectEvent: (event: IntelEvent) => void;
  onSelectProvince?: (province: ProvinceInfo) => void;
  onSelectRegion?: (region: RegionInfo) => void;
  onSelectChokepoint?: (chokepoint: StrategicChokepoint) => void;
}

type GlobeInstanceType = InstanceType<typeof Globe>;

type GlobeOverlayItem = GlobeEventGroup
  | ReturnType<typeof getChokepointMarkers>[number]
  | { type: 'region'; id: string; data: RegionInfo; lat: number; lng: number };

const CHOKEPOINT_SHORT_NAMES: Record<string, string> = {
  'choke-istanbul': 'İstanbul',
  'choke-hormuz': 'Hürmüz',
  'choke-bab': 'Bab el-Mendeb',
  'choke-suez': 'Süveyş',
  'choke-malacca': 'Malakka',
  'choke-taiwan': 'Tayvan',
  'choke-panama': 'Panama',
  'choke-gibraltar': 'Cebelitarık',
};

const EARTH_NIGHT = '/textures/earth-night.jpg';
const EARTH_BLUE_MARBLE = '/textures/earth-blue-marble.jpg';
const EARTH_DARK = '/textures/earth-dark.jpg';
const EARTH_TOPOLOGY = '/textures/earth-topology.png';

function escapeHtml(text: string | number | undefined | null): string {
  if (text === null || text === undefined) return '';
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function positionEventTooltip(marker: HTMLElement): void {
  const bounds = marker.getBoundingClientRect();
  marker.dataset.tooltipHorizontal = bounds.left < 160
    ? 'left'
    : bounds.right > window.innerWidth - 160 ? 'right' : 'center';
  marker.dataset.tooltipVertical = bounds.top < 130 ? 'below' : 'above';
}

function getWorldSunDirection(date: Date): THREE.Vector3 {
  const { lat, lng } = getSubsolarPoint(date);
  const latitude = THREE.MathUtils.degToRad(lat);
  const longitude = THREE.MathUtils.degToRad(lng);
  return new THREE.Vector3(
    Math.cos(latitude) * Math.sin(longitude),
    Math.sin(latitude),
    Math.cos(latitude) * Math.cos(longitude),
  ).applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2).normalize();
}

function loadTextureWithFallback(loader: THREE.TextureLoader, url: string): THREE.Texture {
  const texture = new THREE.Texture();
  loader.load(url, (loaded) => {
    texture.image = loaded.image;
    texture.colorSpace = loaded.colorSpace;
    texture.needsUpdate = true;
    loaded.dispose();
  }, undefined, () => {
    // Remote texture errors keep the material's neutral fallback instead of flashing a blank layer.
  });
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export const GlobeCanvas: React.FC<GlobeCanvasProps> = ({
  countries,
  provinceFeatures,
  showProvinces,
  events,
  viewMode,
  autoRotate,
  selectedCountry,
  selectedEvent,
  selectedProvince,
  selectedRegion,
  selectedChokepoint,
  showChokepoints = true,
  showEventDensity,
  focusTarget,
  onRegisterGlobeActions,
  onSelectCountry,
  onSelectEvent,
  onSelectProvince,
  onSelectRegion,
  onSelectChokepoint,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const globeRef = useRef<GlobeInstanceType | null>(null);
  const nightLayerRef = useRef<THREE.Mesh | null>(null);
  const haloMeshRef = useRef<THREE.Mesh | null>(null);
  const clusterWorkerRef = useRef<Worker | null>(null);
  const clusterRequestIdRef = useRef(0);
  const latestClusterRequestRef = useRef<GlobeClusterWorkerRequest | null>(null);
  const zoomAltitudeRef = useRef(2.2);
  const detailLevelRef = useRef<0 | 1 | 2>(2);
  const [hoveredCountryIso3, setHoveredCountryIso3] = useState<string | null>(null);
  const [hoveredProvinceId, setHoveredProvinceId] = useState<string | null>(null);
  const [isLowMotion, setIsLowMotion] = useState(false);
  const [detailLevel, setDetailLevel] = useState<0 | 1 | 2>(2);
  const [clusteredEvents, setClusteredEvents] = useState<GlobeEventGroup[]>([]);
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
    () => getGlobePolygonFeatures(countries, provinceFeatures, showProvinces, selectedCountry?.iso3 || null),
    [countries, provinceFeatures, showProvinces, selectedCountry?.iso3],
  );

  useEffect(() => () => {
    clusterWorkerRef.current?.terminate();
    clusterWorkerRef.current = null;
  }, []);

  useEffect(() => {
    const request: GlobeClusterWorkerRequest = {
      requestId: ++clusterRequestIdRef.current,
      events,
      detailLevel,
      selectedEventId: selectedEvent?.id || null,
    };
    latestClusterRequestRef.current = request;

    if (events.length <= SPATIAL_CLUSTER_THRESHOLD) {
      setClusteredEvents(groupEventsForGlobe(events, detailLevel, request.selectedEventId));
      return;
    }

    const fallbackToSync = () => {
      setClusteredEvents(groupEventsForGlobe(request.events, request.detailLevel, request.selectedEventId));
    };

    try {
      let worker = clusterWorkerRef.current;
      if (!worker) {
        worker = new Worker(new URL('../workers/globeCluster.worker.ts', import.meta.url), { type: 'module' });
        clusterWorkerRef.current = worker;
        worker.onmessage = (message: MessageEvent<GlobeClusterWorkerResponse>) => {
          if (message.data.requestId !== latestClusterRequestRef.current?.requestId) return;
          setClusteredEvents(message.data.groups);
        };
        worker.onerror = () => {
          worker?.terminate();
          if (clusterWorkerRef.current === worker) clusterWorkerRef.current = null;
          const latestRequest = latestClusterRequestRef.current;
          if (latestRequest) {
            setClusteredEvents(groupEventsForGlobe(
              latestRequest.events,
              latestRequest.detailLevel,
              latestRequest.selectedEventId,
            ));
          }
        };
      }
      worker.postMessage(request);
    } catch {
      clusterWorkerRef.current?.terminate();
      clusterWorkerRef.current = null;
      fallbackToSync();
    }
  }, [events, detailLevel, selectedEvent?.id]);

  const overlayItems = useMemo<GlobeOverlayItem[]>(() => {
    const eventItems: GlobeOverlayItem[] = clusteredEvents;
    const chokepointItems: GlobeOverlayItem[] = getChokepointMarkers(
      STRATEGIC_CHOKEPOINTS,
      showChokepoints,
      selectedChokepoint?.id || null,
    );

    if (!selectedCountry) {
      return [...eventItems, ...chokepointItems];
    }

    const regions = selectedCountry.regions || [];
    const regionItems: GlobeOverlayItem[] = regions.map((reg) => ({
      type: 'region',
      id: `reg-${reg.id}`,
      data: reg,
      lat: reg.lat,
      lng: reg.lng,
    }));

    return [...eventItems, ...chokepointItems, ...regionItems];
  }, [clusteredEvents, selectedCountry, showChokepoints, selectedChokepoint?.id]);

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
      setCameraTelemetry({
        lat: Number(pointOfView.lat.toFixed(2)),
        lng: Number(pointOfView.lng.toFixed(2)),
        altitude: Number(pointOfView.altitude.toFixed(2)),
      });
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

    // Uzay yıldız alanı: yoğunluğu küçük ekranlarda düşük tut.
    const starCount = window.innerWidth < 768 ? 700 : 1400;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 600 + Math.random() * 950;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      starPositions[i * 3 + 2] = r * Math.cos(phi);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xe2e8f0,
      size: 1.4,
      transparent: true,
      opacity: 0.75,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // Gece yarısı şehir ışıkları (96 segment yüksek çözünürlük)
    const textureLoader = new THREE.TextureLoader();
    textureLoader.setCrossOrigin('anonymous');
    const nightTex = loadTextureWithFallback(textureLoader, EARTH_NIGHT);
    const nightGeo = new THREE.SphereGeometry(100.28, 64, 64);
    const nightMat = new THREE.ShaderMaterial({
      uniforms: {
        nightMap: { value: nightTex },
        sunDirection: { value: new THREE.Vector3(0, 0, 1) },
        nightOpacity: { value: 0.62 },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vSphereNormal;
        void main() {
          vUv = uv;
          vSphereNormal = normalize(normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D nightMap;
        uniform vec3 sunDirection;
        uniform float nightOpacity;
        varying vec2 vUv;
        varying vec3 vSphereNormal;
        void main() {
          float daylight = dot(normalize(vSphereNormal), normalize(sunDirection));
          float nightMask = 1.0 - smoothstep(-0.12, 0.08, daylight);
          vec4 nightColor = texture2D(nightMap, vUv);
          gl_FragColor = vec4(nightColor.rgb, nightMask * nightOpacity);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
      transparent: true,
      blending: THREE.NormalBlending,
      depthWrite: false,
    });
    nightMat.userData.ownedTexture = nightTex;
    const nightMesh = new THREE.Mesh(nightGeo, nightMat);
    nightMesh.rotation.y = -Math.PI / 2;
    scene.add(nightMesh);
    nightLayerRef.current = nightMesh;
    const updateNightTerminator = () => {
      nightMat.uniforms.sunDirection.value.copy(getWorldSunDirection(new Date()));
    };
    updateNightTerminator();
    const nightUpdateInterval = window.setInterval(updateNightTerminator, 60_000);

    // Özel Fresnel atmosfer halesi shader katmanı
    const haloGeo = new THREE.SphereGeometry(113.8, 64, 64);
    const haloMat = new THREE.ShaderMaterial({
      uniforms: {
        glowColor: { value: new THREE.Color('#0c5b87') },
      },
      vertexShader: `
        varying vec3 vNormal;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 glowColor;
        varying vec3 vNormal;
        void main() {
          float intensity = pow(0.72 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 3.0);
          gl_FragColor = vec4(glowColor, 1.0) * intensity * 0.34;
        }
      `,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    });
    const haloMesh = new THREE.Mesh(haloGeo, haloMat);
    scene.add(haloMesh);
    haloMeshRef.current = haloMesh;

    // Poligon Tooltip ve Vektör Etkileşimi
    globe
      .polygonLabel((d: object) => {
        const anyFeat = d as { isProvinceFeature?: boolean; properties?: Record<string, unknown> };
        if (anyFeat.isProvinceFeature) {
          const prov = anyFeat.properties as unknown as ProvinceFeature['properties'];
          const countryTitle = selectedCountryRef.current?.nameTr || prov.countryIso3;
          return `
            <div style="background:rgba(28,28,30,0.85);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);border:1px solid rgba(255,255,255,0.25);padding:10px 14px;border-radius:16px;font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display',sans-serif;color:#f5f5f7;min-width:180px;box-shadow:inset 0 1px 0 rgba(255,255,255,0.3), 0 16px 36px rgba(0,0,0,0.6);">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                <span style="font-weight:700;font-size:13px;letter-spacing:-0.02em;color:#ffffff;">${prov.plateCode ? `${escapeHtml(prov.plateCode)} · ` : ''}${escapeHtml(prov.name)}</span>
                <span style="font-size:10px;background:rgba(100,210,255,0.25);color:#64d2ff;border:1px solid rgba(100,210,255,0.4);padding:1px 7px;border-radius:9999px;font-weight:600;">${escapeHtml(prov.type || 'İl / Bölge')}</span>
              </div>
              ${prov.population ? `<div style="font-size:11px;color:#d1d5db;margin-top:4px;">Nüfus: <b style="color:#ffffff;font-family:'SF Mono',monospace;">${escapeHtml(formatNumberTr(prov.population))}</b></div>` : ''}
              <div style="font-size:11px;color:#9ca3af;margin-top:3px;">${escapeHtml(countryTitle)}${prov.region ? ` · ${escapeHtml(prov.region)}` : ''}</div>
              <div style="font-size:10px;color:#64d2ff;margin-top:6px;border-top:1px solid rgba(255,255,255,0.12);padding-top:4px;">İl dosyasını açmak ve odaklanmak için tıklayın</div>
            </div>
          `;
        }

        const feat = d as CountryFeature;
        const p = feat.properties;
        return `
          <div style="background:rgba(28,28,30,0.85);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);border:1px solid rgba(255,255,255,0.25);padding:10px 14px;border-radius:16px;font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display',sans-serif;color:#f5f5f7;min-width:190px;box-shadow:inset 0 1px 0 rgba(255,255,255,0.3), 0 16px 36px rgba(0,0,0,0.6);">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
              <span style="font-weight:700;font-size:13px;letter-spacing:-0.02em;color:#ffffff;">${escapeHtml(p.nameTr)}</span>
              <span style="font-size:10px;background:rgba(100,210,255,0.15);color:#64d2ff;border:1px solid rgba(100,210,255,0.3);padding:1px 7px;border-radius:9999px;font-weight:600;">${escapeHtml(p.iso3)}</span>
            </div>
            <div style="font-size:11px;color:#9ca3af;margin-top:4px;">Başkent: <b style="color:#ffffff;">${escapeHtml(p.capitalTr)}</b></div>
            <div style="font-size:11px;color:#d1d5db;margin-top:2px;">Bölge: ${escapeHtml(p.regionTr)}</div>
            <div style="font-size:10px;color:#64d2ff;margin-top:6px;border-top:1px solid rgba(255,255,255,0.12);padding-top:4px;">Ülke sınırını vurgulamak ve profilini açmak için tıklayın</div>
          </div>
        `;
      })
      .onPolygonHover((hoverD: object | null) => {
        const feat = hoverD as (CountryFeature & { isProvinceFeature?: boolean }) | null;
        if (feat?.isProvinceFeature) {
          setHoveredProvinceId(String(feat.id || ''));
          setHoveredCountryIso3(null);
        } else {
          setHoveredProvinceId(null);
          setHoveredCountryIso3(feat?.properties?.iso3 || null);
        }
        if (containerRef.current) {
          containerRef.current.style.cursor = feat ? 'pointer' : 'grab';
        }
      })
      .onPolygonClick((clickedD: object) => {
        const feat = clickedD as (CountryFeature & { isProvinceFeature?: boolean; properties?: Record<string, unknown> });
        if (feat?.isProvinceFeature) {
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
      .htmlElement((d: object) => {
        const item = d as GlobeOverlayItem;

        // Bölgesel coğrafya rozeti; statik bölge kayıtları canlı askerî statü değildir.
        if (item.type === 'region') {
          const reg = item.data;
          const isSelected = Boolean(selectedCountryRef.current?.iso3 && selectedRegionRef.current?.id === reg.id);
          const accentColor = '#64d2ff';
          const glowColor = 'rgba(10, 132, 255, 0.4)';

          const el = document.createElement('div');
          el.className = 'tactical-region-badge';
          el.style.zIndex = String(getGlobeMarkerZIndex('region', undefined, isSelected));
          el.setAttribute('role', 'button');
          el.setAttribute('tabindex', '0');
          el.style.display = 'flex';
          el.style.alignItems = 'center';
          el.style.gap = '6px';
          el.style.padding = '4px 10px';
          el.style.borderRadius = '9999px';
          el.style.backgroundColor = isSelected ? 'rgba(10, 132, 255, 0.92)' : 'rgba(24, 24, 27, 0.88)';
          el.style.backdropFilter = 'blur(16px)';
          el.style.setProperty('-webkit-backdrop-filter', 'blur(16px)');
          el.style.border = `1.5px solid ${isSelected ? '#ffffff' : accentColor}`;
          el.style.boxShadow = `0 0 14px ${glowColor}, inset 0 1px 0 rgba(255, 255, 255, 0.3)`;
          el.style.color = '#ffffff';
          el.style.fontSize = '11px';
          el.style.fontWeight = '700';
          el.style.fontFamily = '-apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif';
          el.style.letterSpacing = '-0.015em';
          el.style.cursor = 'pointer';
          el.style.whiteSpace = 'nowrap';
          el.style.userSelect = 'none';
          el.style.pointerEvents = 'auto';
          el.style.transition = 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.22s ease';

          const statusDot = `<span style="width:7px;height:7px;border-radius:50%;background:${accentColor};display:inline-block;box-shadow:0 0 8px ${accentColor};"></span>`;

          const statusText = 'COĞRAFİ BÖLGE';

          el.setAttribute('aria-label', `${reg.name}, coğrafi bölge. Bölge ayrıntılarını aç.`);

          el.innerHTML = `
            ${statusDot}
            <span>${escapeHtml(reg.shortName || reg.name)}</span>
            <span style="font-size:9px;font-family:'SF Mono',monospace;background:rgba(255,255,255,0.14);padding:1px 6px;border-radius:9999px;font-weight:600;color:${accentColor};">${statusText}</span>
          `;

          el.title = `${reg.name} · Coğrafi bölge · Detaylar için tıklayın`;

          el.onmouseenter = () => {
            el.style.transform = 'scale(1.18) translateY(-2px)';
            el.style.boxShadow = `0 0 22px ${accentColor}, 0 8px 24px rgba(0,0,0,0.85)`;
            el.style.zIndex = '9999';
          };
          el.onmouseleave = () => {
            el.style.transform = 'scale(1.0) translateY(0)';
            el.style.boxShadow = `0 0 14px ${glowColor}, inset 0 1px 0 rgba(255, 255, 255, 0.3)`;
            el.style.zIndex = String(getGlobeMarkerZIndex('region', undefined, isSelected));
          };
          el.onclick = (e) => {
            e.stopPropagation();
            if (onSelectRegionRef.current) {
              onSelectRegionRef.current(reg);
            }
          };
          el.onkeydown = (e) => {
            if (e.key !== 'Enter' && e.key !== ' ') return;
            e.preventDefault();
            e.stopPropagation();
            onSelectRegionRef.current?.(reg);
          };
          return el;
        }

        if (item.type === 'chokepoint') {
          const chokepoint = item.data;
          const el = document.createElement('button');
          el.type = 'button';
          el.className = `liveuamap-chokepoint-badge${item.isSelected ? ' is-selected' : ''}`;
          el.style.zIndex = String(getGlobeMarkerZIndex('chokepoint', undefined, item.isSelected));
          el.setAttribute('aria-label', `${chokepoint.name}, stratejik geçit. Yerel referans kaydı; canlı trafik veya tehdit bildirimi değildir.`);
          el.title = `${chokepoint.name} · ${chokepoint.region} · Statik coğrafi referans; canlı trafik veya tehdit bilgisi değildir.`;

          const icon = document.createElement('span');
          icon.className = 'liveuamap-chokepoint-badge__icon';
          icon.setAttribute('aria-hidden', 'true');
          icon.innerHTML = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="3"/><line x1="12" y1="22" x2="12" y2="8"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/></svg>';
          const label = document.createElement('span');
          label.textContent = CHOKEPOINT_SHORT_NAMES[item.id] || chokepoint.name;
          el.append(icon, label);
          el.onclick = (event) => {
            event.stopPropagation();
            onSelectChokepointRef.current?.(chokepoint);
          };
          return el;
        }

        if (item.type === 'cluster') {
          const meta = CATEGORY_META[item.category];
          const clusterCategories = Object.entries(item.categoryCounts)
            .sort((a, b) => b[1] - a[1])
            .map(([category]) => CATEGORY_META[category as EventCategory].shortLabel);
          const categorySummary = clusterCategories.length > 1
            ? `${clusterCategories.slice(0, 2).join(' · ')}${clusterCategories.length > 2 ? ` +${clusterCategories.length - 2}` : ''}`
            : meta.shortLabel;
          const categoryDescription = clusterCategories.join(', ');
          const drillDownLabel = item.detailLevel === 2 ? 'bölgesel kümeleri aç' : 'tekil kayıtları göster';
          const el = document.createElement('div');
          el.className = `liveuamap-cluster liveuamap-cluster--${item.severity}`;
          el.style.zIndex = String(getGlobeMarkerZIndex('cluster', item.severity));
          el.style.setProperty('--event-color', meta.color);
          const size = Math.min(54, Math.round(38 + Math.log2(item.count) * 4));
          const labelWidth = categorySummary.length * 4.5 + 16;
          el.style.width = `${Math.max(size, String(item.count).length * 9 + 12, labelWidth)}px`;
          el.style.height = `${size}px`;
          const countLabel = document.createElement('span');
          countLabel.textContent = String(item.count);
          const categoryMarkers = document.createElement('span');
          categoryMarkers.className = 'liveuamap-cluster__categories';
          categoryMarkers.setAttribute('aria-hidden', 'true');
          Object.entries(item.categoryCounts).forEach(([category, count]) => {
            if (!count) return;
            const marker = document.createElement('i');
            marker.style.flexGrow = String(count);
            marker.style.backgroundColor = CATEGORY_META[category as EventCategory].color;
            categoryMarkers.append(marker);
          });
          const categoryLabel = document.createElement('small');
          categoryLabel.textContent = categorySummary;
          el.append(countLabel, categoryMarkers, categoryLabel);
          if (item.sourceCount > 1) {
            const sourcesLabel = document.createElement('small');
            sourcesLabel.className = 'liveuamap-cluster__sources';
            sourcesLabel.textContent = `${item.sourceCount} KAYNAK`;
            el.append(sourcesLabel);
          }
          el.setAttribute('role', 'button');
          el.setAttribute('tabindex', '0');
          el.setAttribute('aria-label', `${item.count} kayıt${categoryDescription ? `, türler: ${categoryDescription}` : ''}${item.sourceCount > 1 ? `, ${item.sourceCount} kaynak` : ''}; ${drillDownLabel} için yakınlaştır.`);
          el.title = `${item.count} kayıt · ${categoryDescription || meta.label} · ${drillDownLabel}`;
          const zoomIntoCluster = () => globe.pointOfView({
            lat: item.lat,
            lng: item.lng,
            altitude: getClusterFocusAltitude(item.detailLevel),
          }, 850);
          el.onclick = (event) => {
            event.stopPropagation();
            zoomIntoCluster();
          };
          el.onkeydown = (event) => {
            if (event.key !== 'Enter' && event.key !== ' ') return;
            event.preventDefault();
            event.stopPropagation();
            zoomIntoCluster();
          };
          return el;
        }

        // CANLI OLAY ROZETİ (LIVEUAMAP STİLİ DAİRESEL VEKTÖR İKON)
        const ev = item.data;
        const meta = CATEGORY_META[ev.category];
        const el = document.createElement('div');
        const isSelected = selectedEventRef.current?.id === ev.id;
        const isUrgent = ev.severity === 'kritik' || ev.severity === 'yuksek';
        const markerSize = isSelected ? 34 : isUrgent ? 28 : 24;
        el.className = `liveuamap-badge liveuamap-badge--${ev.severity}${isSelected ? ' is-selected' : ''}`;
        el.style.zIndex = String(getGlobeMarkerZIndex('event', ev.severity, isSelected));
        el.style.setProperty('--event-color', meta.color);
        el.style.setProperty('--event-glow', meta.glowColor);
        el.style.width = `${markerSize}px`;
        el.style.height = `${markerSize}px`;
        el.innerHTML = getCategorySvg(meta.iconName, meta.color, isSelected ? 15 : 12);
        if (isUrgent) {
          const severityMarker = document.createElement('span');
          severityMarker.className = `liveuamap-badge__severity liveuamap-badge__severity--${ev.severity}`;
          severityMarker.setAttribute('aria-hidden', 'true');
          severityMarker.textContent = ev.severity === 'kritik' ? '!' : '▲';
          el.append(severityMarker);
        }
        el.setAttribute('role', 'button');
        el.setAttribute('tabindex', '0');
        el.setAttribute('aria-pressed', String(isSelected));
        el.setAttribute('data-event-id', ev.id);
        el.setAttribute('data-event-selected', String(isSelected));
        el.setAttribute('aria-label', `${meta.label}, ${ev.severity} öncelik: ${ev.titleTr}. ${ev.locationNameTr}. Kaynak: ${ev.sourceName || ev.sourceDomain}`);
        el.setAttribute('data-tooltip', [
          `${isSelected ? 'SEÇİLİ · ' : ''}${meta.label} · ${ev.severity.toLocaleUpperCase('tr-TR')}`,
          ev.titleTr,
          `${ev.locationNameTr}${ev.countryNameTr ? ` · ${ev.countryNameTr}` : ''}`,
          `Kaynak: ${ev.sourceName || ev.sourceDomain} · ${formatRelativeTimeTr(ev.publishedAt)}`,
        ].join('\n'));

        el.onmouseenter = () => {
          positionEventTooltip(el);
          el.style.zIndex = '9999';
        };
        el.onfocus = () => positionEventTooltip(el);
        el.onmouseleave = () => {
          el.style.zIndex = String(getGlobeMarkerZIndex('event', ev.severity, isSelected));
        };
        el.onclick = (e) => {
          e.stopPropagation();
          if (onSelectEventRef.current) {
            onSelectEventRef.current(ev);
          }
        };
        el.onkeydown = (e) => {
          if (e.key !== 'Enter' && e.key !== ' ') return;
          e.preventDefault();
          e.stopPropagation();
          onSelectEventRef.current?.(ev);
        };
        return el;
      })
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
      starGeo.dispose();
      starMat.dispose();
      nightGeo.dispose();
      nightMat.dispose();
      nightTex.dispose();
      haloGeo.dispose();
      haloMat.dispose();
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

    globe
      .polygonAltitude((d: object) => {
        const anyFeat = d as { isProvinceFeature?: boolean; properties?: Record<string, unknown>; id?: string };
        if (anyFeat.isProvinceFeature) {
          const hcKey = (anyFeat.properties as unknown as ProvinceFeature['properties'])?.hcKey;
          if (selectedProvinceRef.current?.id === hcKey) return 0.028;
          if (hoveredProvinceIdRef.current === anyFeat.id) return 0.020;
          return 0.012;
        }

        const iso = (anyFeat as unknown as CountryFeature).properties?.iso3;
        if (selectedCountryRef.current?.iso3 === iso) return 0.018;
        if (hoveredCountryIso3Ref.current === iso) return 0.010;
        return 0.004;
      })
      .polygonCapColor((d: object) => {
        const anyFeat = d as { isProvinceFeature?: boolean; properties?: Record<string, unknown>; id?: string };
        if (anyFeat.isProvinceFeature) {
          const hcKey = (anyFeat.properties as unknown as ProvinceFeature['properties'])?.hcKey;
          if (selectedProvinceRef.current?.id === hcKey) {
            return 'rgba(10, 132, 255, 0.45)';
          }
          if (hoveredProvinceIdRef.current === anyFeat.id) {
            return 'rgba(100, 210, 255, 0.35)';
          }
          return viewModeRef.current === 'tactical'
            ? 'rgba(100, 210, 255, 0.15)'
            : 'rgba(255, 255, 255, 0.08)';
        }

        const iso = (anyFeat as unknown as CountryFeature).properties?.iso3;
        if (selectedCountryRef.current?.iso3 === iso) {
          return 'rgba(10, 132, 255, 0.28)';
        }
        if (hoveredCountryIso3Ref.current === iso) {
          return 'rgba(255, 255, 255, 0.14)';
        }
        return viewModeRef.current === 'tactical'
          ? 'rgba(28, 28, 30, 0.72)'
          : 'rgba(255, 255, 255, 0.02)';
      })
      .polygonSideColor((d: object) => {
        const anyFeat = d as { isProvinceFeature?: boolean };
        return anyFeat.isProvinceFeature
          ? 'rgba(100, 210, 255, 0.25)'
          : 'rgba(255, 255, 255, 0.12)';
      })
      .polygonStrokeColor((d: object) => {
        const anyFeat = d as { isProvinceFeature?: boolean; properties?: Record<string, unknown>; id?: string };
        if (anyFeat.isProvinceFeature) {
          const hcKey = (anyFeat.properties as unknown as ProvinceFeature['properties'])?.hcKey;
          if (selectedProvinceRef.current?.id === hcKey) return '#93c5fd';
          if (hoveredProvinceIdRef.current === anyFeat.id) return '#64d2ff';
          return 'rgba(255, 255, 255, 0.75)';
        }

        const iso = (anyFeat as unknown as CountryFeature).properties?.iso3;
        if (selectedCountryRef.current?.iso3 === iso) return '#38bdf8';
        if (hoveredCountryIso3Ref.current === iso) return 'rgba(255, 255, 255, 0.85)';
        return viewModeRef.current === 'tactical'
          ? 'rgba(125, 211, 252, 0.48)'
          : 'rgba(255, 255, 255, 0.34)';
      });
  }, [
    selectedCountry,
    selectedProvince,
    hoveredCountryIso3,
    hoveredProvinceId,
    viewMode,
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

  const altitudeTier = cameraTelemetry.altitude > 1.8
    ? 'Küresel'
    : cameraTelemetry.altitude > 0.85
      ? 'Kıtasal'
      : 'Bölgesel';
  const latHemisphere = cameraTelemetry.lat >= 0 ? 'K' : 'G';
  const lngHemisphere = cameraTelemetry.lng >= 0 ? 'D' : 'B';

  return (
    <div className="absolute inset-0 w-full h-full overflow-hidden bg-slate-950">
      <div
        ref={containerRef}
        className="w-full h-full"
        aria-label="3D Küresel İstihbarat ve Şehir Küresi"
      />
      {webglLost && (
        <div
          role="status"
          className="pointer-events-none absolute left-1/2 top-20 z-30 -translate-x-1/2 rounded-full border border-amber-400/40 bg-slate-950/90 px-4 py-1.5 text-xs font-medium text-amber-200 shadow-lg"
        >
          WebGL bağlamı sıfırlandı; grafik sürücüsü geri yükleniyor…
        </div>
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-16 right-4 z-10 hidden sm:flex items-center gap-2.5 rounded-full border border-white/15 bg-black/55 px-3 py-1 font-mono text-[10px] tabular-nums text-slate-300 backdrop-blur-md"
      >
        <span className="text-cyan-300">
          {Math.abs(cameraTelemetry.lat).toFixed(2)}°{latHemisphere} {Math.abs(cameraTelemetry.lng).toFixed(2)}°{lngHemisphere}
        </span>
        <span className="text-white/25">·</span>
        <span>{altitudeTier} ({cameraTelemetry.altitude.toFixed(2)}R)</span>
      </div>
    </div>
  );
};
