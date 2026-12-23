"use client";

import { useEffect, useRef, useState } from "react";
import type { BufferAttribute, Vector3 } from "three";

/**
 * The hero's 3D piece: a procedural mountain rendered as a topographic map
 * (contour lines drawn in a shader), with an orange route that climbs from the
 * valley to an orange north marker on the summit. The camera drifts slowly and
 * leans toward the pointer.
 *
 * - three.js is loaded only in the browser, after first paint.
 * - Stops rendering when off-screen or the tab is hidden.
 * - prefers-reduced-motion: renders one still frame.
 * - No WebGL: renders nothing, so the SVG contours behind it stay visible.
 */

type Tone = "light" | "dark";

const PALETTE: Record<Tone, { paper: [number, number, number]; ink: [number, number, number]; lineAlpha: number }> = {
  light: { paper: [0.953, 0.953, 0.941], ink: [0.067, 0.067, 0.063], lineAlpha: 0.75 },
  dark: { paper: [0.086, 0.086, 0.102], ink: [0.95, 0.95, 0.93], lineAlpha: 0.55 },
};

/** Height field: one main summit, a shoulder ridge and gentle noise. Deterministic. */
function heightAt(x: number, z: number): number {
  const g = (cx: number, cz: number, s: number, h: number) => h * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (2 * s * s));
  let y = g(0.6, -0.8, 1.55, 2.35) + g(-1.9, 0.6, 1.1, 0.95) + g(2.4, 1.4, 0.9, 0.6) + g(-0.6, -2.6, 0.8, 0.55);
  y += 0.09 * Math.sin(x * 2.1 + z * 0.7) * Math.cos(z * 1.7 - x * 0.4);
  y += 0.05 * Math.sin(x * 4.3 - z * 3.1);
  return y;
}

export default function Terrain3D({ tone = "light", className = "" }: { tone?: Tone; className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const THREE = await import("three");
      if (disposed) return;

      const canvas = document.createElement("canvas");
      const gl = canvas.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: true });
      if (!gl) return; // no WebGL2: keep the static fallback

      const renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setClearColor(0x000000, 0);
      canvas.style.width = "100%";
      canvas.style.height = "100%";
      canvas.style.display = "block";
      el.appendChild(canvas);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);

      // Terrain mesh
      const SIZE = 9;
      const SEG = 220;
      const geo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position as BufferAttribute;
      for (let i = 0; i < pos.count; i++) pos.setY(i, heightAt(pos.getX(i), pos.getZ(i)));
      geo.computeVertexNormals();

      const pal = PALETTE[tone];
      const terrainMat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: true,
        uniforms: {
          uPaper: { value: new THREE.Vector3(...pal.paper) },
          uInk: { value: new THREE.Vector3(...pal.ink) },
          uLineAlpha: { value: pal.lineAlpha },
          uTime: { value: 0 },
          uSize: { value: SIZE },
        },
        vertexShader: /* glsl */ `
          varying float vH;
          varying vec3 vN;
          varying vec2 vXZ;
          void main() {
            vH = position.y;
            vN = normalize(normalMatrix * normal);
            vXZ = position.xz;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uPaper;
          uniform vec3 uInk;
          uniform float uLineAlpha;
          uniform float uTime;
          uniform float uSize;
          varying float vH;
          varying vec3 vN;
          varying vec2 vXZ;
          float contour(float v, float density, float width) {
            float f = v * density;
            float d = abs(fract(f - 0.5) - 0.5) / fwidth(f);
            return 1.0 - clamp(d / width, 0.0, 1.0);
          }
          void main() {
            // Minor contours every 0.12 units, index contours every 5th line.
            float minor = contour(vH, 8.333, 1.0);
            float major = contour(vH, 1.6667, 1.4);
            float shade = clamp(dot(vN, normalize(vec3(-0.4, 0.9, 0.35))), 0.0, 1.0);
            vec3 col = mix(uPaper * (0.9 + 0.1 * shade), uInk, (minor * 0.35 + major * 0.65) * uLineAlpha);
            // A soft scan line sweeping up the mountain.
            float scan = smoothstep(0.06, 0.0, abs(vH - mod(uTime * 0.35, 3.0)));
            col = mix(col, vec3(1.0, 0.353, 0.122), scan * 0.35 * minor);
            // Fade the square edges into the page.
            float r = length(vXZ) / (uSize * 0.5);
            float alpha = smoothstep(1.0, 0.62, r);
            gl_FragColor = vec4(col, alpha);
          }`,
      });
      const terrain = new THREE.Mesh(geo, terrainMat);
      scene.add(terrain);

      // The route: a switchback path from the valley to the summit, hugging the surface.
      const pts: Vector3[] = [];
      const ctrl = [
        [-3.0, 2.6], [-1.9, 2.1], [-0.4, 2.25], [0.7, 1.35], [-0.5, 0.65], [0.2, 0.05], [1.35, -0.2], [0.95, -0.65], [0.6, -0.8],
      ];
      const spline = new THREE.CatmullRomCurve3(ctrl.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, "centripetal");
      for (const p of spline.getSpacedPoints(260)) pts.push(new THREE.Vector3(p.x, heightAt(p.x, p.z) + 0.035, p.z));
      const routeCurve = new THREE.CatmullRomCurve3(pts);
      const tubeGeo = new THREE.TubeGeometry(routeCurve, 600, 0.02, 8, false);
      const routeMat = new THREE.MeshBasicMaterial({ color: 0xff5a1f });
      const route = new THREE.Mesh(tubeGeo, routeMat);
      const totalIdx = tubeGeo.index ? tubeGeo.index.count : 0;
      tubeGeo.setDrawRange(0, 0);
      scene.add(route);

      // Waypoints along the route (applications on the way up).
      const dotGeo = new THREE.SphereGeometry(0.06, 16, 12);
      const dotMat = new THREE.MeshBasicMaterial({ color: tone === "light" ? 0x111110 : 0xf3f3f0 });
      const waypoints = [0.18, 0.42, 0.66].map((t) => {
        const m = new THREE.Mesh(dotGeo, dotMat);
        m.position.copy(routeCurve.getPointAt(t));
        m.scale.setScalar(0);
        scene.add(m);
        return { m, t };
      });

      // Summit marker: an orange north arrow (cone) on a thin mast.
      const summit = routeCurve.getPointAt(1);
      const marker = new THREE.Group();
      const mast = new THREE.Mesh(
        new THREE.CylinderGeometry(0.012, 0.012, 0.55, 8),
        new THREE.MeshBasicMaterial({ color: tone === "light" ? 0x111110 : 0xf3f3f0 }),
      );
      mast.position.y = 0.275;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.3, 4), new THREE.MeshBasicMaterial({ color: 0xff5a1f }));
      cone.position.y = 0.66;
      marker.add(mast, cone);
      marker.position.copy(summit);
      marker.scale.setScalar(0);
      scene.add(marker);

      // Size & camera
      const resize = () => {
        const w = el.clientWidth || 1;
        const h = el.clientHeight || 1;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(el);

      // Pointer lean
      const target = { x: 0, y: 0 };
      const lean = { x: 0, y: 0 };
      const onPointer = (e: PointerEvent) => {
        const r = el.getBoundingClientRect();
        target.x = ((e.clientX - r.left) / r.width - 0.5) * 2;
        target.y = ((e.clientY - r.top) / r.height - 0.5) * 2;
      };
      window.addEventListener("pointermove", onPointer, { passive: true });

      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      let visible = true;
      const io = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting), { threshold: 0 });
      io.observe(el);

      const clock = new THREE.Clock();
      const ease = (t: number) => 1 - Math.pow(1 - Math.min(Math.max(t, 0), 1), 3);
      let raf = 0;

      const frame = () => {
        const t = reduced ? 10 : clock.getElapsedTime();
        lean.x += (target.x - lean.x) * 0.04;
        lean.y += (target.y - lean.y) * 0.04;

        const angle = -0.55 + Math.sin(t * 0.06) * 0.35 + lean.x * 0.22;
        const radius = 12.5;
        camera.position.set(Math.sin(angle) * radius, 5.6 - lean.y * 0.7, Math.cos(angle) * radius);
        camera.lookAt(0.2, 0.55, -0.2);

        terrainMat.uniforms.uTime.value = t;

        // Route draws in over 2.6s after a short pause, then waypoints and summit pop.
        const p = ease((t - 0.5) / 2.6);
        tubeGeo.setDrawRange(0, Math.floor(totalIdx * p) - (Math.floor(totalIdx * p) % 3));
        for (const w of waypoints) {
          const s = ease((p - w.t) / 0.08);
          w.m.scale.setScalar(s * (1 + 0.15 * Math.sin(t * 3 + w.t * 10)));
        }
        const ms = ease((t - 3.0) / 0.6);
        marker.scale.setScalar(ms);
        cone.rotation.y = t * 0.8;

        renderer.render(scene, camera);
      };

      const loop = () => {
        raf = requestAnimationFrame(loop);
        if (!visible || document.hidden) return;
        frame();
      };
      if (reduced) frame();
      else loop();
      setReady(true);

      cleanup = () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        io.disconnect();
        window.removeEventListener("pointermove", onPointer);
        geo.dispose();
        tubeGeo.dispose();
        dotGeo.dispose();
        terrainMat.dispose();
        routeMat.dispose();
        dotMat.dispose();
        renderer.dispose();
        canvas.remove();
      };
    })().catch(() => {
      /* WebGL unavailable: the fallback stays */
    });

    return () => {
      disposed = true;
      cleanup();
    };
  }, [tone]);

  return (
    <div
      ref={host}
      aria-hidden
      className={`transition-opacity duration-1000 ${ready ? "opacity-100" : "opacity-0"} ${className}`}
    />
  );
}
