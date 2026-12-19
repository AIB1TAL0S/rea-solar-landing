"use client";

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DASH_TARGETS,
  DOT_TARGETS,
  IMG_AR,
  LAYER_KEYS,
  NAV_CHAPTERS,
  NIGHT_ROOF_POINTS,
  SCENE_TAGS,
  STILLS,
  T_END,
  TOTAL_C0_FRAMES,
  type LayerKey,
} from '../solarData';
import { Drawers, type DrawerMode } from '../components/Drawers';

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
const easeInOut = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);

function sampleLayer(keys: LayerKey[], t: number) {
  if (t <= keys[0].t) {
    return keys[0].t === 0 ? { o: keys[0].o, s: keys[0].s, x: keys[0].x, y: keys[0].y } : { o: 0, s: keys[0].s, x: keys[0].x, y: keys[0].y };
  }
  const last = keys[keys.length - 1];
  if (t >= last.t) {
    return last.t === T_END ? { o: last.o, s: last.s, x: last.x, y: last.y } : { o: 0, s: last.s, x: last.x, y: last.y };
  }
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (t >= a.t && t <= b.t) {
      const p = easeInOut((t - a.t) / (b.t - a.t));
      return {
        o: a.o + (b.o - a.o) * p,
        s: a.s + (b.s - a.s) * p,
        x: a.x + (b.x - a.x) * p,
        y: a.y + (b.y - a.y) * p,
      };
    }
  }
  return { o: 0, s: 1, x: 0, y: 0 };
}

function frameUrl(frameNum: number) {
  return `/assets/c0/${String(frameNum).padStart(4, '0')}.jpg`;
}

export default function App() {
  const [drawer, setDrawer] = useState<DrawerMode>('none');
  const [activeNav, setActiveNav] = useState('panels');

  const stageRef = useRef<HTMLDivElement>(null);
  const uiRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const energyGlowRef = useRef<HTMLDivElement>(null);
  const traceSvgRef = useRef<SVGSVGElement>(null);
  const tracePathRef = useRef<SVGPathElement>(null);
  const sideShadeRef = useRef<HTMLDivElement>(null);

  const layerRefs = useRef<Array<HTMLDivElement | null>>([]);
  const heroImgRef = useRef<HTMLImageElement>(null);
  const heroCopyRef = useRef<HTMLDivElement>(null);
  const dotsRef = useRef<HTMLDivElement>(null);
  const dotBtnRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const exploreRef = useRef<HTMLButtonElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const railLabRef = useRef<HTMLDivElement>(null);
  const statRef = useRef<HTMLDivElement>(null);
  const counterRef = useRef<HTMLDivElement>(null);
  const cSmRef = useRef<HTMLDivElement>(null);
  const cWordRef = useRef<HTMLSpanElement>(null);
  const cNumRef = useRef<HTMLDivElement>(null);
  const cUnitRef = useRef<HTMLSpanElement>(null);
  const infoRef = useRef<HTMLDivElement>(null);
  const infoTextRef = useRef<HTMLSpanElement>(null);
  const dashesRef = useRef<HTMLDivElement>(null);
  const dashBtnRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const resiRef = useRef<HTMLDivElement>(null);
  const tlRef = useRef<HTMLDivElement>(null);
  const scrubRef = useRef<HTMLDivElement>(null);
  const nowRef = useRef<HTMLDivElement>(null);
  const finaleRef = useRef<HTMLDivElement>(null);
  const tagRefs = useRef<Array<HTMLDivElement | null>>([]);
  const utilRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const heroInRef = useRef<HTMLDivElement>(null);
  const roundRef = useRef<HTMLButtonElement>(null);

  const jumpToTime = useCallback((targetT: number, behavior: ScrollBehavior = 'smooth') => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const maxScroll = Math.max(1, (scroller.scrollHeight - window.innerHeight) * 0.96);
    const y = (clamp(targetT, 0, T_END) / T_END) * maxScroll;
    window.scrollTo({ top: y, behavior });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawer('none');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isSmall = () => window.innerWidth <= 820 || (window.innerHeight > window.innerWidth && window.innerWidth <= 1024);

    let W = window.innerWidth;
    let H = window.innerHeight;
    let iw = W;
    let ih = H;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    // LRU ImageBitmap cache for c0 (192 frames)
    const maxCache = isSmall() ? 40 : 70;
    const bitmaps = new Map<number, ImageBitmap>();
    const failed = new Set<number>();
    const loading = new Set<number>();
    let inFlight = 0;
    let lastDrawnFrame = -1;
    let lastDrawnBitmap: ImageBitmap | null = null;
    let targetFrameWanted = 1;
    const MAX_IN_FLIGHT = 6;

    const updateSize = () => {
      W = window.innerWidth;
      H = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (W / H > IMG_AR) {
        iw = Math.ceil(W);
        ih = Math.ceil(W / IMG_AR);
      } else {
        ih = Math.ceil(H);
        iw = Math.ceil(H * IMG_AR);
      }
      const stage = stageRef.current;
      if (stage) {
        stage.style.setProperty('--iw', `${iw}px`);
        stage.style.setProperty('--ih', `${ih}px`);
      }
      const canvas = canvasRef.current;
      if (canvas) {
        canvas.width = Math.max(1, Math.round(W * dpr));
        canvas.height = Math.max(1, Math.round(H * dpr));
      }
      lastDrawnFrame = -1;
    };

    updateSize();
    window.addEventListener('resize', updateSize);

    const getFromCache = (frame: number): ImageBitmap | null => {
      const bm = bitmaps.get(frame);
      if (!bm) return null;
      // refresh LRU position
      bitmaps.delete(frame);
      bitmaps.set(frame, bm);
      return bm;
    };

    const putInCache = (frame: number, bm: ImageBitmap) => {
      if (bitmaps.has(frame)) {
        bitmaps.delete(frame);
      }
      bitmaps.set(frame, bm);
      while (bitmaps.size > maxCache) {
        const oldestKey = bitmaps.keys().next().value;
        if (oldestKey === undefined) break;
        const old = bitmaps.get(oldestKey);
        bitmaps.delete(oldestKey);
        if (old && old !== lastDrawnBitmap) {
          old.close();
        }
      }
    };

    let disposed = false;

    const requestFrame = (frame: number) => {
      if (disposed || frame < 1 || frame > TOTAL_C0_FRAMES) return;
      if (bitmaps.has(frame) || loading.has(frame) || failed.has(frame)) return;
      if (inFlight >= MAX_IN_FLIGHT) return;

      loading.add(frame);
      inFlight++;
      fetch(frameUrl(frame))
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.blob();
        })
        .then((blob) => createImageBitmap(blob))
        .then((bm) => {
          if (disposed) {
            bm.close();
            return;
          }
          putInCache(frame, bm);
        })
        .catch(() => {
          failed.add(frame);
        })
        .finally(() => {
          loading.delete(frame);
          inFlight--;
          if (!disposed) pumpQueue();
        });
    };

    const queue: number[] = [];
    // Prioritize start frames + keyframes across whole flight for instant responsive scrubbing
    for (let f = 1; f <= 16; f++) queue.push(f);
    for (let f = 24; f <= TOTAL_C0_FRAMES; f += 12) queue.push(f);
    for (let f = 17; f <= TOTAL_C0_FRAMES; f++) {
      if (!queue.includes(f)) queue.push(f);
    }

    const pumpQueue = () => {
      if (disposed) return;
      // First fulfill around current scroll target
      const windowFrames: number[] = [targetFrameWanted];
      for (let d = 1; d <= 12; d++) {
        if (targetFrameWanted + d <= TOTAL_C0_FRAMES) windowFrames.push(targetFrameWanted + d);
        if (targetFrameWanted - d >= 1) windowFrames.push(targetFrameWanted - d);
      }
      for (const f of windowFrames) {
        if (inFlight >= MAX_IN_FLIGHT) return;
        requestFrame(f);
      }
      for (const f of queue) {
        if (inFlight >= MAX_IN_FLIGHT) return;
        requestFrame(f);
      }
    };

    pumpQueue();

    const drawCanvasFrame = (frame: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      let chosen: ImageBitmap | null = getFromCache(frame);
      let chosenIdx = frame;

      if (!chosen) {
        for (let d = 1; d <= 12; d++) {
          if (frame - d >= 1) {
            const b = getFromCache(frame - d);
            if (b) {
              chosen = b;
              chosenIdx = frame - d;
              break;
            }
          }
          if (frame + d <= TOTAL_C0_FRAMES) {
            const b = getFromCache(frame + d);
            if (b) {
              chosen = b;
              chosenIdx = frame + d;
              break;
            }
          }
        }
      }

      if (!chosen) {
        chosen = lastDrawnBitmap;
        chosenIdx = lastDrawnFrame;
      }

      if (!chosen) return;
      if (chosenIdx === lastDrawnFrame && chosen === lastDrawnBitmap) return;

      const cw = canvas.width;
      const ch = canvas.height;
      const s = Math.max(cw / chosen.width, ch / chosen.height);
      const dw = chosen.width * s;
      const dh = chosen.height * s;
      ctx.drawImage(chosen, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
      lastDrawnBitmap = chosen;
      lastDrawnFrame = chosenIdx;
    };

    // Rolling slot helper
    const rollSlot = (
      el: HTMLElement | null,
      text: string,
      dir: 1 | -1,
      extraClass = ''
    ) => {
      if (!el) return;
      if (el.dataset.val === text && el.dataset.cls === extraClass) return;
      const hadPrev = el.dataset.val !== undefined;
      el.dataset.val = text;
      el.dataset.cls = extraClass;

      const span = document.createElement('span');
      if (extraClass) span.className = extraClass;
      span.textContent = text;

      if (!hadPrev || reduced) {
        el.innerHTML = '';
        el.appendChild(span);
        return;
      }

      const prevSpans = Array.from(el.querySelectorAll('span'));
      span.style.transform = `translateY(${dir * 100}%)`;
      span.style.opacity = '0';
      el.appendChild(span);

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          span.style.transform = 'none';
          span.style.opacity = '1';
          prevSpans.forEach((ps) => {
            ps.style.transform = `translateY(${-dir * 100}%)`;
            ps.style.opacity = '0';
            window.setTimeout(() => ps.remove(), 340);
          });
        });
      });
    };

    // State trackers for DOM updates
    let lastRailVal = '';
    let lastSmVal = '';
    let lastWordVal = '';
    let lastUnitVal = '';
    let lastNumVal = -1;
    let lastNumStr = '';
    let lastInfoText = '';
    let lastActiveNav = 'panels';
    let lastDash = -1;
    let lastDot = -1;
    let introAt = 0;
    let introStarted = false;

    const triggerEntrance = () => {
      if (introStarted || disposed) return;
      introStarted = true;
      introAt = performance.now();
      uiRef.current?.classList.add('ready');

      if (reduced) return;

      const anims: Array<{ el: HTMLElement | null; delay: number; y: number; blur?: boolean }> = [
        { el: utilRef.current, delay: 0, y: -14 },
        { el: navRef.current, delay: 50, y: -14 },
        { el: heroInRef.current, delay: 180, y: 28, blur: true },
        { el: railRef.current, delay: 350, y: 0 },
        { el: counterRef.current, delay: 550, y: 16 },
        { el: roundRef.current, delay: 600, y: 16 },
      ];

      anims.forEach(({ el, delay, y, blur }) => {
        if (!el || typeof el.animate !== 'function') return;
        const from: Keyframe = {
          opacity: 0,
          transform: y !== 0 ? `translateY(${y}px)` : 'none',
        };
        if (blur) from.filter = 'blur(10px)';
        const to: Keyframe = { opacity: 1, transform: 'none' };
        if (blur) to.filter = 'blur(0px)';

        el.animate([from, to], {
          duration: 1000,
          delay,
          easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
          fill: 'backwards',
        });
      });
    };

    // Wait for hero image decode with failsafes at 2.5s and 4s
    const heroImg = heroImgRef.current;
    if (heroImg && heroImg.complete && heroImg.naturalWidth > 0) {
      triggerEntrance();
    } else if (heroImg && typeof heroImg.decode === 'function') {
      heroImg.decode().then(triggerEntrance).catch(triggerEntrance);
    }
    const failTimer1 = window.setTimeout(triggerEntrance, 2500);
    const failTimer2 = window.setTimeout(triggerEntrance, 4000);

    let cur = 0;
    let prevT = 0;

    const getTargetT = () => {
      const scroller = scrollerRef.current;
      if (!scroller) return 0;
      const maxScroll = Math.max(1, (scroller.scrollHeight - window.innerHeight) * 0.96);
      return clamp((window.scrollY / maxScroll) * T_END, 0, T_END);
    };

    // Initialize current scroll position cleanly
    cur = getTargetT();
    prevT = cur;

    const render = (t: number, now: number) => {
      const dir: 1 | -1 = t >= prevT ? 1 : -1;
      prevT = t;

      // Scene stills transform & opacity
      const layerStates: Array<{ o: number; s: number; x: number; y: number }> = [];
      for (let k = 0; k < 6; k++) {
        const st = sampleLayer(LAYER_KEYS[k], t);
        let px = st.x;
        let py = st.y;

        // Night-still focus framing so the glowing Queenslander stays in view
        if (k === 5 && iw * st.s > 1.3 * W) {
          const focusF = W / H < 0.6 ? 0.74 : 0.71;
          px += ((0.5 - focusF) * iw * st.s) / W;
        }

        // Pan clamp so no picture edge ever shows
        const maxPanX = Math.max(0, (iw * st.s - W) / 2 / W);
        const maxPanY = Math.max(0, (ih * st.s - H) / 2 / H);
        px = clamp(px, -maxPanX, maxPanX);
        py = clamp(py, -maxPanY, maxPanY);

        layerStates.push({ o: st.o, s: st.s, x: px, y: py });

        const el = layerRefs.current[k];
        if (el) {
          el.style.opacity = st.o.toFixed(4);
          el.style.visibility = st.o <= 0.001 ? 'hidden' : 'visible';
          el.style.transform = `translate3d(${(px * W).toFixed(2)}px, ${(py * H).toFixed(2)}px, 0) scale(${st.s.toFixed(4)})`;
        }
      }

      // Flight canvas for c0 (1.0 -> 2.9, holds last frame to 3.6, smooth fade out 3.6 -> 3.85)
      let flightOpacity = 0;
      if (t >= 1.0 && t < 3.85) {
        if (t <= 3.6) {
          flightOpacity = 1;
        } else {
          flightOpacity = clamp(1 - (t - 3.6) / 0.25, 0, 1);
        }
        const p = clamp((t - 1.0) / 1.9, 0, 1);
        const frame = clamp(Math.round(p * (TOTAL_C0_FRAMES - 1)) + 1, 1, TOTAL_C0_FRAMES);
        targetFrameWanted = frame;
        pumpQueue();
        drawCanvasFrame(frame);
      } else if (t < 1.0) {
        targetFrameWanted = 1;
      }

      const canvas = canvasRef.current;
      if (canvas) {
        canvas.style.opacity = flightOpacity.toFixed(4);
      }
      const flightOn = flightOpacity > 0.5;

      // Subtle warm amber light sweep bridging macro panels (k2) -> battery (k3)
      const glow = energyGlowRef.current;
      if (glow) {
        if (t > 4.65 && t < 6.45) {
          const gp = (t - 4.65) / 1.8;
          const go = Math.sin(clamp(gp, 0, 1) * Math.PI) * 0.65;
          const gx = -12 + gp * 28;
          const gy = 6 - gp * 10;
          glow.style.opacity = go.toFixed(3);
          glow.style.transform = `translate3d(${gx.toFixed(1)}%, ${gy.toFixed(1)}%, 0) scale(${(0.92 + gp * 0.25).toFixed(3)})`;
        } else {
          glow.style.opacity = '0';
        }
      }

      // Soft left scrim opacity (strongest during hero & finale)
      if (sideShadeRef.current) {
        const heroScrim = clamp(1 - (t - 0.8) / 0.7, 0, 1);
        const finScrim = clamp((t - 8.9) / 0.5, 0, 1);
        sideShadeRef.current.style.opacity = Math.max(heroScrim, finScrim * 0.85).toFixed(3);
      }

      // Entrance factor for dots & explore button
      let ie = 1;
      if (introStarted && !reduced) {
        const ik = clamp((now - introAt - 450) / 900, 0, 1);
        ie = 1 - Math.pow(1 - ik, 3);
      } else if (!introStarted) {
        ie = 0;
      }

      // Hero copy fade & blur lift
      const hk = clamp((t - 1.0) / 0.45, 0, 1);
      if (heroCopyRef.current) {
        heroCopyRef.current.style.opacity = (1 - hk).toFixed(4);
        heroCopyRef.current.style.filter = hk > 0.001 ? `blur(${(8 * hk).toFixed(2)}px)` : 'none';
        heroCopyRef.current.style.transform = `translate3d(0, ${(-30 * hk).toFixed(2)}px, 0)`;
      }

      const driftY = (1 - ie) * 16;
      if (dotsRef.current) {
        dotsRef.current.style.opacity = ((1 - hk) * ie).toFixed(4);
        dotsRef.current.style.filter = hk > 0.001 ? `blur(${(6 * hk).toFixed(2)}px)` : 'none';
        dotsRef.current.style.transform = `translate3d(0, ${(driftY - 20 * hk).toFixed(2)}px, 0)`;
        dotsRef.current.style.pointerEvents = hk > 0.5 ? 'none' : 'auto';
      }
      if (exploreRef.current) {
        exploreRef.current.style.opacity = ((1 - hk) * ie).toFixed(4);
        exploreRef.current.style.filter = hk > 0.001 ? `blur(${(6 * hk).toFixed(2)}px)` : 'none';
        exploreRef.current.style.transform = `translate3d(0, ${(driftY - 20 * hk).toFixed(2)}px, 0)`;
        exploreRef.current.style.pointerEvents = hk > 0.5 ? 'none' : 'auto';
      }

      // Left dots active highlight (middle dot white on hero load)
      const mappedDot = t < 4.0 ? 1 : t < 8.2 ? 0 : 2;
      if (mappedDot !== lastDot) {
        lastDot = mappedDot;
        dotBtnRefs.current.forEach((b, idx) => {
          b?.classList.toggle('on', idx === mappedDot);
        });
      }

      // Live counter (#counter)
      if (counterRef.current) {
        counterRef.current.classList.toggle('big-on', t >= 1.0);
      }

      const smVal = t < 4.9 ? 'GENERATING' : t < 6.3 ? 'STORING' : 'ON BATTERY';
      if (smVal !== lastSmVal) {
        lastSmVal = smVal;
        rollSlot(cSmRef.current, smVal, dir);
      }

      let wordVal = 'OUTPUT';
      let unitVal = 'kW';
      let numVal = 0.4;
      let numStr = '0.4';

      if (t < 4.9) {
        wordVal = 'OUTPUT';
        unitVal = 'kW';
        numVal = 0.4 + 6.2 * easeInOut(clamp((t - 1.0) / 3.6, 0, 1));
        numStr = numVal.toFixed(1);
      } else if (t < 7.7) {
        wordVal = 'BATTERY';
        unitVal = '%';
        numVal = Math.round(12 + 88 * clamp((t - 4.9) / 1.4, 0, 1));
        numStr = String(numVal);
      } else {
        wordVal = 'GRID IMPORT';
        unitVal = 'kW';
        numVal = 0.0;
        numStr = '0.0';
      }

      if (wordVal !== lastWordVal && cWordRef.current) {
        lastWordVal = wordVal;
        cWordRef.current.textContent = wordVal;
      }
      if (unitVal !== lastUnitVal && cUnitRef.current) {
        lastUnitVal = unitVal;
        cUnitRef.current.textContent = unitVal;
      }
      if (numStr !== lastNumStr) {
        const numDir: 1 | -1 = numVal >= lastNumVal ? 1 : -1;
        lastNumVal = numVal;
        lastNumStr = numStr;
        rollSlot(cNumRef.current, numStr, numDir);
      }

      // Info caption
      const showInfo = t >= 1.0 && t < 9.25;
      infoRef.current?.classList.toggle('show', showInfo);
      const infoTxt = t < 4.9 ? '24/7 PANEL MONITORING' : 'STORED FOR LATER USE';
      if (infoTxt !== lastInfoText && infoTextRef.current) {
        lastInfoText = infoTxt;
        infoTextRef.current.textContent = infoTxt;
      }

      // Dashes
      const showDashes = t >= 1.0 && t < 9.25;
      dashesRef.current?.classList.toggle('show', showDashes);
      const dashIdx = t < 3.6 ? 0 : t < 4.9 ? 1 : t < 6.3 ? 2 : t < 7.7 ? 3 : 4;
      if (dashIdx !== lastDash) {
        lastDash = dashIdx;
        dashBtnRefs.current.forEach((b, idx) => b?.classList.toggle('on', idx === dashIdx));
      }

      // Rail label (rolling)
      let railVal = '01';
      let railSmall = false;
      if (t < 1.0) {
        railVal = '01';
      } else if (t < 3.6) {
        railVal = 'APPROACH';
        railSmall = true;
      } else if (t < 4.9) {
        railVal = 'ARRAY';
        railSmall = true;
      } else if (t < 6.3) {
        railVal = 'STORAGE';
        railSmall = true;
      } else if (t < 7.7) {
        railVal = 'HOME';
        railSmall = true;
      } else if (t < 9.25) {
        railVal = 'NIGHT';
        railSmall = true;
      } else {
        railVal = '01';
      }
      if (railVal !== lastRailVal) {
        lastRailVal = railVal;
        rollSlot(railLabRef.current, railVal, dir, railSmall ? 'small' : '');
      }

      // Stat badge
      statRef.current?.classList.toggle('show', t >= 3.0 && t < 4.7);

      // Residence caption
      resiRef.current?.classList.toggle('show', t >= 3.6 && t < 9.0);

      // Active nav underline
      const nextNav =
        t < 4.6 ? 'panels' : t < 7.1 ? 'battery' : t < 8.6 ? 'residential' : 'about';
      if (nextNav !== lastActiveNav) {
        lastActiveNav = nextNav;
        setActiveNav(nextNav);
      }

      // Solar-day timeline
      const showTl = t >= 3.6 && t < 9.0;
      tlRef.current?.classList.toggle('show', showTl);
      if (showTl || (t >= 3.5 && t <= 9.1)) {
        const f = clamp((t - 3.6) / 5.4, 0, 1);
        const pct = `${(f * 100).toFixed(2)}%`;
        if (scrubRef.current) scrubRef.current.style.left = pct;
        if (nowRef.current) {
          nowRef.current.style.left = pct;
          const totalMin = 16 * 60 + Math.round(f * 270);
          const hh = String(Math.floor(totalMin / 60)).padStart(2, '0');
          const mm = String(totalMin % 60).padStart(2, '0');
          const phase =
            t < 4.9 ? 'GOLDEN HOUR' : t < 6.3 ? 'STORING' : t < 7.7 ? 'DUSK' : 'ON BATTERY';
          nowRef.current.textContent = `${hh}:${mm} · ${phase}`;
        }
      }

      // Scene tags mapped to exact still coordinates
      SCENE_TAGS.forEach((tag, idx) => {
        const el = tagRefs.current[idx];
        if (!el) return;
        const ls = layerStates[tag.k];
        const useUnzoomed = flightOn && tag.k === 1;
        const sc = useUnzoomed ? 1 : ls.s;
        const px = useUnzoomed ? 0 : ls.x;
        const py = useUnzoomed ? 0 : ls.y;

        const x0 = (W - iw) / 2 + tag.u * iw;
        const y0 = (H - ih) / 2 + tag.v * ih;
        let x = W / 2 + (x0 - W / 2) * sc + px * W;
        const y = H / 2 + (y0 - H / 2) * sc + py * H;

        const tagW = el.offsetWidth || 160;
        x = clamp(x, tagW / 2 + 8, W - tagW / 2 - 8);

        el.style.left = `${x.toFixed(1)}px`;
        el.style.top = `${y.toFixed(1)}px`;

        const visibleOpacity = useUnzoomed ? flightOpacity : ls.o;
        const showTag = t >= tag.inT && t <= tag.outT && visibleOpacity > 0.4;
        el.classList.toggle('show', showTag);
      });

      // Finale
      finaleRef.current?.classList.toggle('fin-on', t >= 9.25);

      // Night roofline light trace (#trace)
      const traceSvg = traceSvgRef.current;
      const tracePath = tracePathRef.current;
      if (traceSvg && tracePath) {
        const tk = clamp((t - 9.5) / 0.5, 0, 1);
        if (tk > 0.001 && layerStates[5].o > 0.1) {
          const ls = layerStates[5];
          const pts = NIGHT_ROOF_POINTS.map(([u, v]) => {
            const x0 = (W - iw) / 2 + u * iw;
            const y0 = (H - ih) / 2 + v * ih;
            const x = W / 2 + (x0 - W / 2) * ls.s + ls.x * W;
            const y = H / 2 + (y0 - H / 2) * ls.s + ls.y * H;
            return `${x.toFixed(1)},${y.toFixed(1)}`;
          });
          const d = `M ${pts[0]} L ${pts[1]} L ${pts[2]} L ${pts[3]}`;
          if (tracePath.getAttribute('d') !== d) {
            tracePath.setAttribute('d', d);
          }
          const len = tracePath.getTotalLength();
          tracePath.style.strokeDasharray = `${len}`;
          tracePath.style.strokeDashoffset = `${len * (1 - tk)}`;
          traceSvg.style.opacity = `${Math.min(1, 3 * tk).toFixed(3)}`;
        } else {
          traceSvg.style.opacity = '0';
        }
      }
    };

    // Animation loop
    let rafId = 0;
    const tick = (now: number) => {
      const target = getTargetT();
      if (reduced) {
        cur = target;
      } else {
        const diff = target - cur;
        if (Math.abs(diff) < 0.0005) {
          cur = target;
        } else {
          cur += diff * 0.085;
        }
      }
      render(cur, now);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', updateSize);
      window.clearTimeout(failTimer1);
      window.clearTimeout(failTimer2);
      bitmaps.forEach((bm) => bm.close());
      bitmaps.clear();
    };
  }, []);

  // Interactive timeline scrubbing
  const handleTimelineScrub = (clientX: number, behavior: ScrollBehavior) => {
    const tl = tlRef.current;
    if (!tl) return;
    const rect = tl.getBoundingClientRect();
    const f = clamp((clientX - rect.left) / Math.max(1, rect.width), 0, 1);
    jumpToTime(3.6 + f * 5.4, behavior);
  };

  return (
    <>
      {/* Fixed Stage */}
      <div id="stage" ref={stageRef} aria-hidden="true">
        {STILLS.map((src, k) => (
          <div
            key={k}
            className="layer"
            data-k={k}
            ref={(el) => {
              layerRefs.current[k] = el;
            }}
          >
            <img
              ref={k === 0 ? heroImgRef : undefined}
              src={src}
              alt=""
              draggable={false}
              decoding={k === 0 ? 'sync' : 'async'}
              loading={k <= 1 ? 'eager' : 'eager'}
            />
          </div>
        ))}
        <canvas id="flight" ref={canvasRef} />
        <div id="energyGlow" ref={energyGlowRef} />
        <svg id="trace" ref={traceSvgRef}>
          <path ref={tracePathRef} />
        </svg>
        <div id="shade" />
        <div id="sideShade" ref={sideShadeRef} />
      </div>

      {/* Fixed UI Overlay */}
      <div id="ui" ref={uiRef}>
        {/* Utility Row */}
        <div className="util ld" ref={utilRef}>
          <span>Solar &amp; Battery · Queensland</span>
          <div className="util-right">
            <a href="tel:1300360047" className="util-phone">
              <svg viewBox="0 0 20 20" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4.2 3.2h3.1l1.4 3.6-1.9 1.3a11 11 0 0 0 5.1 5.1l1.3-1.9 3.6 1.4v3.1a1.5 1.5 0 0 1-1.6 1.5C8.5 16.9 3.1 11.5 2.7 4.8a1.5 1.5 0 0 1 1.5-1.6Z" />
              </svg>
              <span>1300 360 047</span>
            </a>
            <button
              type="button"
              className="util-icon-btn"
              aria-label="Search scenes and specs"
              onClick={() => setDrawer('search')}
            >
              <svg viewBox="0 0 20 20" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="9" cy="9" r="5.5" />
                <path d="M13.2 13.2 17 17" />
              </svg>
            </button>
            <button
              type="button"
              className="util-icon-btn"
              aria-label="Homeowner account"
              onClick={() => setDrawer('account')}
            >
              <svg viewBox="0 0 20 20" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="10" cy="6.5" r="3" />
                <path d="M4 16.5c0-2.8 2.7-4.8 6-4.8s6 2 6 4.8" />
              </svg>
            </button>
          </div>
        </div>

        {/* Main Navigation */}
        <nav className="main ld" ref={navRef} aria-label="Primary navigation">
          <a
            href="#top"
            className="brand"
            onClick={(e) => {
              e.preventDefault();
              jumpToTime(0);
            }}
          >
            <b>REA SOLAR</b>
          </a>

          <div className="links">
            {NAV_CHAPTERS.map((ch) => (
              <button
                key={ch.id}
                type="button"
                className={activeNav === ch.id ? 'on' : undefined}
                onClick={() => {
                  setActiveNav(ch.id);
                  jumpToTime(ch.targetT);
                }}
              >
                {ch.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="book"
            onClick={() => setDrawer('quote')}
          >
            GET A QUOTE
          </button>

          <button
            type="button"
            className="burger"
            aria-label="Menu"
            onClick={() => setDrawer('menu')}
          >
            <i />
            <i />
            <i />
          </button>
        </nav>

        {/* Hero Copy */}
        <div className="hero" ref={heroCopyRef}>
          <div id="heroIn" className="ld" ref={heroInRef}>
            <div className="eyebrow">Energy Independence</div>
            <h1 className="h1">LIVE ON YOUR OWN LIGHT.</h1>
          </div>
        </div>

        {/* Left Dots */}
        <div className="dots" ref={dotsRef} aria-label="Quick chapter jump">
          {DOT_TARGETS.map((dt, idx) => (
            <button
              key={dt}
              type="button"
              aria-label={`Jump to chapter ${idx + 1}`}
              ref={(el) => {
                dotBtnRefs.current[idx] = el;
              }}
              className={idx === 1 ? 'on' : undefined}
              onClick={() => jumpToTime(dt)}
            />
          ))}
        </div>

        {/* Explore Button */}
        <button
          type="button"
          className="explore"
          ref={exploreRef}
          onClick={() => jumpToTime(3.25)}
        >
          SEE HOW IT WORKS
        </button>

        {/* Round Quote Button */}
        <button
          type="button"
          className="round ld"
          ref={roundRef}
          aria-label="Quote"
          onClick={() => setDrawer('quote')}
        >
          <i />
          <i />
          <i />
        </button>

        {/* Output Rail */}
        <div className="rail ld" id="rail" ref={railRef} aria-hidden="true">
          <div className="top">01</div>
          <div className="line" />
          <div className="word">OUTPUT</div>
          <div className="dot" />
          <div id="railLab" ref={railLabRef} />
          <div id="stat" ref={statRef}>
            6.6 kW
            <small>SYSTEM SIZE</small>
          </div>
        </div>

        {/* Live Counter */}
        <div id="counter" className="ld" ref={counterRef} aria-live="polite">
          <div id="cSm" ref={cSmRef} />
          <div className="big">
            <span id="cWord" ref={cWordRef}>OUTPUT</span>
            <div id="cNum" ref={cNumRef} />
            <span id="cUnit" ref={cUnitRef}>kW</span>
          </div>
        </div>

        {/* Info Caption */}
        <div id="info" ref={infoRef}>
          <svg viewBox="0 0 10 14" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M7.5 1.5 2 7l5.5 5.5" />
          </svg>
          <span id="infoT" ref={infoTextRef}>24/7 PANEL MONITORING</span>
        </div>

        {/* Dashes */}
        <div id="dashes" ref={dashesRef} aria-label="Ride chapters">
          {DASH_TARGETS.map((dt, idx) => (
            <button
              key={dt}
              type="button"
              aria-label={`Chapter ${idx + 1}`}
              ref={(el) => {
                dashBtnRefs.current[idx] = el;
              }}
              onClick={() => jumpToTime(dt)}
            >
              <i />
            </button>
          ))}
        </div>

        {/* Residence Caption */}
        <div id="resi" ref={resiRef}>QUEENSLANDER HOME · 6.6 kW SYSTEM</div>

        {/* Solar-Day Timeline */}
        <div
          id="tl"
          ref={tlRef}
          role="slider"
          aria-label="Solar day timeline"
          aria-valuemin={0}
          aria-valuemax={100}
          onClick={(e) => handleTimelineScrub(e.clientX, 'smooth')}
          onPointerDown={(e) => {
            if (e.buttons !== 1) return;
            const move = (ev: PointerEvent) => handleTimelineScrub(ev.clientX, 'auto');
            const up = () => {
              window.removeEventListener('pointermove', move);
              window.removeEventListener('pointerup', up);
            };
            window.addEventListener('pointermove', move);
            window.addEventListener('pointerup', up);
          }}
        >
          <div className="ln" />
          {[
            { pct: '0%', label: '16:00' },
            { pct: '33.3%', label: '17:30' },
            { pct: '66.7%', label: '19:00' },
            { pct: '100%', label: '20:30' },
          ].map((tk) => (
            <div key={tk.label}>
              <div className="tk" style={{ left: tk.pct }} />
              <div className="tk-lab" style={{ left: tk.pct }}>
                {tk.label}
              </div>
            </div>
          ))}
          <div id="scrub" ref={scrubRef} />
          <div id="now" ref={nowRef}>16:00 · GOLDEN HOUR</div>
        </div>

        {/* Scene Callout Tags */}
        {SCENE_TAGS.map((tag, idx) => (
          <div
            key={tag.id}
            className="tag"
            ref={(el) => {
              tagRefs.current[idx] = el;
            }}
          >
            <span>{tag.text}</span>
            <i />
            <b />
          </div>
        ))}

        {/* Finale */}
        <div id="finale" ref={finaleRef}>
          <div className="fin">
            <div className="eyebrow fx">After Sunset</div>
            <h2 className="h1 fx">
              STILL LIT.
              <br />
              STILL YOURS.
            </h2>
            <p className="fx">
              Generate on your roof. Store it for later. Rely less on the grid.
            </p>
            <button
              type="button"
              className="pv fx"
              onClick={() => setDrawer('quote')}
            >
              BOOK A FREE ASSESSMENT
            </button>
          </div>

          <div className="fcta fx">
            <button
              type="button"
              className="solid"
              onClick={() => setDrawer('quote')}
            >
              GET A QUOTE
            </button>
            <button
              type="button"
              className="ghost"
              onClick={() => jumpToTime(0)}
            >
              SEE HOW IT WORKS
            </button>
          </div>
        </div>
      </div>

      {/* Tall Scroll Container */}
      <div id="scroller" ref={scrollerRef} />

      {/* Interactive Drawers */}
      <Drawers
        mode={drawer}
        onClose={() => setDrawer('none')}
        onJumpTo={(t) => jumpToTime(t)}
        onOpenQuote={() => setDrawer('quote')}
      />
    </>
  );
}
