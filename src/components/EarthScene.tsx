import React, { useRef, useMemo, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { useStore } from '../store';
import * as THREE from 'three';
import { Sphere, Line, Text, Html, useTexture, OrbitControls } from '@react-three/drei';
import chinaData from '../china.json';

const AXIAL_TILT = (23.5 * Math.PI) / 180;
const ORBIT_RADIUS = 15;
const EARTH_RADIUS = 0.8;
const SUN_RADIUS = 2;
const MOON_RADIUS = 0.2;
const MOON_ORBIT_RADIUS = 2;

const PLANETS = [
  { name: '水星', radius: 0.3, orbitRadius: 4, color: '#888888', orbit: 88, rot: 58.6, inclination: 7.01, lan: 48.33 },
  { name: '金星', radius: 0.76, orbitRadius: 7, color: '#e3bb76', orbit: 225, rot: 243, inclination: 3.39, lan: 76.68 },
  { name: '火星', radius: 0.42, orbitRadius: 21, color: '#c1440e', orbit: 687, rot: 1.03, inclination: 1.85, lan: 49.56 },
  { name: '木星', radius: 1.8, orbitRadius: 35, color: '#d39c7e', orbit: 4333, rot: 0.41, inclination: 1.30, lan: 100.46 },
  { name: '土星', radius: 1.5, orbitRadius: 50, color: '#ead6b8', orbit: 10759, rot: 0.45, inclination: 2.49, lan: 113.69 },
  { name: '天王星', radius: 1.0, orbitRadius: 70, color: '#93b8c4', orbit: 30687, rot: 0.72, inclination: 0.77, lan: 74.01 },
  { name: '海王星', radius: 1.0, orbitRadius: 90, color: '#4b70dd', orbit: 60190, rot: 0.67, inclination: 1.77, lan: 131.78 }
];

// Procedural Planet Texture Generator using 2D HTML Canvas
function createPlanetTexture(name: string, baseColor: string): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  
  // Fill base color
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 512, 256);
  
  if (name === '水星') {
    // Mercury: Dark grey, patchy craters and highlands
    ctx.fillStyle = '#444444';
    ctx.fillRect(0, 0, 512, 256);
    // Darker highland patches
    for (let i = 0; i < 35; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 256;
      const r = Math.random() * 40 + 15;
      const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, '#282828');
      grad.addColorStop(0.65, '#383838');
      grad.addColorStop(1, '#44444400');
      ctx.fillStyle = grad;
      ctx.globalAlpha = 0.8;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Lighter patches
    for (let i = 0; i < 20; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 256;
      const r = Math.random() * 30 + 10;
      const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, '#666666');
      grad.addColorStop(1, '#44444400');
      ctx.fillStyle = grad;
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Crater rims and hollows
    ctx.globalAlpha = 1.0;
    for (let i = 0; i < 280; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 256;
      const r = Math.random() * 3.5 + 1.2;
      
      // Shadow
      ctx.fillStyle = '#121212';
      ctx.beginPath();
      ctx.arc(x + r*0.15, y + r*0.15, r, 0, Math.PI * 2);
      ctx.fill();
      
      // Lit rim (bright ejecta)
      ctx.fillStyle = '#dcdcdc';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      
      // Flat center
      ctx.fillStyle = '#3c3c3c';
      ctx.beginPath();
      ctx.arc(x, y, r * 0.72, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (name === '金星') {
    // Venus: Sulphur yellow/orange soft atmospheric clouds
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#86642d');
    grad.addColorStop(0.2, '#ccb078');
    grad.addColorStop(0.4, '#e6ce9c');
    grad.addColorStop(0.65, '#ffd99c');
    grad.addColorStop(0.85, '#cca15c');
    grad.addColorStop(1, '#815d1f');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Diagonal wind bands (layers of convective clouds)
    ctx.globalAlpha = 0.16;
    for (let i = 0; i < 40; i++) {
      const y = Math.random() * 256;
      const h = Math.random() * 30 + 10;
      const gradLine = ctx.createLinearGradient(0, y, 512, (y + 120) % 256);
      gradLine.addColorStop(0, '#ffffff');
      gradLine.addColorStop(0.5, '#ffd28a');
      gradLine.addColorStop(0.8, '#c29340');
      gradLine.addColorStop(1, '#ffffff');
      ctx.fillStyle = gradLine;
      ctx.fillRect(0, y, 512, h);
    }
    // High-altitude atmospheric layers
    ctx.globalAlpha = 0.28;
    ctx.strokeStyle = '#fffaf0';
    ctx.lineWidth = 1;
    for (let i = 0; i < 18; i++) {
      const y = Math.random() * 240 + 8;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(170, y - 18, 340, y + 18, 512, y - 8);
      ctx.stroke();
    }
  } else if (name === '火星') {
    // Mars: Red rust base with dark maria bands & dual polar ice caps
    ctx.fillStyle = '#b64218';
    ctx.fillRect(0, 0, 512, 256);
    
    // Maria (dark mineral areas like Syrtis Major)
    for (let i = 0; i < 22; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 140 + 55;
      const rx = Math.random() * 85 + 25;
      const ry = Math.random() * 45 + 15;
      const rot = Math.random() * Math.PI;
      const grad = ctx.createRadialGradient(x, y, 0, x, y, rx);
      grad.addColorStop(0, '#381a0c');
      grad.addColorStop(0.55, '#62260d');
      grad.addColorStop(1, '#b6421800');
      ctx.fillStyle = grad;
      ctx.globalAlpha = 0.7;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
      ctx.fill();
    }
    // High albedo orange-yellow dust dunes
    for (let i = 0; i < 16; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 180 + 38;
      const r = Math.random() * 35 + 15;
      const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, '#db9645');
      grad.addColorStop(1, '#b6421800');
      ctx.fillStyle = grad;
      ctx.globalAlpha = 0.38;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Polar Caps
    ctx.globalAlpha = 1.0;
    // North pole (wavy ice edge)
    ctx.fillStyle = '#fafdfd';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(512, 0);
    for (let x = 512; x >= 0; x -= 10) {
      const waveY = 13 + Math.sin(x * 0.08) * 2.5 + Math.cos(x * 0.06) * 1.2;
      ctx.lineTo(x, waveY);
    }
    ctx.closePath();
    ctx.fill();

    // South pole
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, 256);
    ctx.lineTo(512, 256);
    for (let x = 512; x >= 0; x -= 10) {
      const waveY = 243 + Math.sin(x * 0.09) * 3 + Math.cos(x * 0.11) * 1.5;
      ctx.lineTo(x, waveY);
    }
    ctx.closePath();
    ctx.fill();
  } else if (name === '木星') {
    // Jupiter: Gaseous bands with high detail and the Great Red Spot!
    const bands = [
      { y: 0, h: 22, color: '#3d291d' },
      { y: 22, h: 18, color: '#7a4d30' },
      { y: 40, h: 20, color: '#cc8c66' },
      { y: 60, h: 32, color: '#f3dcc0' },
      { y: 92, h: 24, color: '#9d4224' },
      { y: 116, h: 14, color: '#dfcca5' },
      { y: 130, h: 42, color: '#b65431' },
      { y: 172, h: 26, color: '#cca27c' },
      { y: 198, h: 26, color: '#76492d' },
      { y: 224, h: 32, color: '#322116' },
    ];
    bands.forEach(b => {
      ctx.fillStyle = b.color;
      ctx.fillRect(0, b.y, 512, b.h);
      
      // Horizontal turbulence streaks
      ctx.globalAlpha = 0.4;
      for (let j = 0; j < 6; j++) {
        const sy = b.y + Math.random() * b.h;
        const sh = Math.random() * 4 + 1;
        ctx.fillStyle = Math.random() > 0.48 ? '#ffffff' : '#190a03';
        ctx.fillRect(0, sy, 512, sh);
      }
    });

    // Great Red Spot
    ctx.globalAlpha = 1.0;
    const grsX = 312;
    const grsY = 176;
    const grsRx = 30;
    const grsRy = 16;
    
    // Outer shadow rim
    const rSpotGrad = ctx.createRadialGradient(grsX, grsY, 0, grsX, grsY, grsRx);
    rSpotGrad.addColorStop(0, '#c72e18');
    rSpotGrad.addColorStop(0.7, '#961e0e');
    rSpotGrad.addColorStop(1, 'rgba(150, 30, 14, 0)');
    ctx.fillStyle = rSpotGrad;
    ctx.beginPath();
    ctx.ellipse(grsX, grsY, grsRx, grsRy, 0, 0, Math.PI * 2);
    ctx.fill();

    // Inner bright active region
    ctx.fillStyle = '#ff5120';
    ctx.beginPath();
    ctx.ellipse(grsX, grsY, grsRx * 0.52, grsRy * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();

    // White storms (ovals)
    ctx.globalAlpha = 0.75;
    ctx.fillStyle = '#fafdfd';
    for (let i = 0; i < 6; i++) {
      const ox = (220 + i * 85) % 512;
      const oy = 108 + (i % 2) * 44;
      ctx.beginPath();
      ctx.ellipse(ox, oy, 8.5, 5, 0, 0, Math.PI*2);
      ctx.fill();
    }

    // General turbulence noise / swirls across bands
    ctx.globalAlpha = 0.14;
    for (let i = 0; i < 60; i++) {
      const wx = Math.random() * 512;
      const wy = Math.random() * 256;
      const wr = Math.random() * 18 + 5;
      ctx.fillStyle = Math.random() > 0.5 ? '#fff3e3' : '#281103';
      ctx.beginPath();
      ctx.arc(wx, wy, wr, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (name === '土星') {
    // Saturn: Butterscotch calm golden bands
    const bands = [
      { y: 0, h: 30, color: '#74624d' },
      { y: 30, h: 30, color: '#baa177' },
      { y: 60, h: 20, color: '#dbc598' },
      { y: 80, h: 45, color: '#ecd0a3' },
      { y: 125, h: 25, color: '#f5dbba' },
      { y: 150, h: 40, color: '#ecd0a3' },
      { y: 190, h: 34, color: '#baa177' },
      { y: 224, h: 32, color: '#74624d' },
    ];
    bands.forEach(b => {
      ctx.fillStyle = b.color;
      ctx.fillRect(0, b.y, 512, b.h);
      
      ctx.globalAlpha = 0.24;
      for (let j = 0; j < 5; j++) {
        const sy = b.y + Math.random() * b.h;
        const sh = Math.random() * 3 + 0.8;
        ctx.fillStyle = Math.random() > 0.5 ? '#ffffff' : '#302419';
        ctx.fillRect(0, sy, 512, sh);
      }
    });
    
    // Very quiet convective gaseous features
    ctx.globalAlpha = 0.08;
    for (let i = 0; i < 20; i++) {
      const wx = Math.random() * 512;
      const wy = Math.random() * 256;
      const wr = Math.random() * 35 + 15;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(wx, wy, wr, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (name === '天王星') {
    // Uranus: Soft cyan atmosphere with haze and pale polar bright rings
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#75a6b5');
    grad.addColorStop(0.35, '#9bc1cf');
    grad.addColorStop(0.5, '#b8e1ee');
    grad.addColorStop(0.65, '#9bc1cf');
    grad.addColorStop(1, '#75a6b5');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Ethereal wide quiet cloud bands
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 6; i++) {
      const y = Math.random() * 190 + 33;
      const h = Math.random() * 30 + 15;
      ctx.fillRect(0, y, 512, h);
    }
    
    // Ice poles
    const poleN = ctx.createLinearGradient(0, 0, 0, 35);
    poleN.addColorStop(0, 'rgba(255,255,255,0.4)');
    poleN.addColorStop(1, 'rgba(255,255,255,0.0)');
    ctx.fillStyle = poleN;
    ctx.fillRect(0, 0, 512, 35);

    const poleS = ctx.createLinearGradient(0, 256, 0, 221);
    poleS.addColorStop(0, 'rgba(255,255,255,0.4)');
    poleS.addColorStop(1, 'rgba(255,255,255,0.0)');
    ctx.fillStyle = poleS;
    ctx.fillRect(0, 221, 512, 35);
  } else if (name === '海王星') {
    // Neptune: Deep rich blue with wind bands, Great Dark Spot, and dynamic Scooter cirrus clouds
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#1c34a1');
    grad.addColorStop(0.35, '#2d4ccc');
    grad.addColorStop(0.55, '#3a5ee6');
    grad.addColorStop(0.75, '#2644bd');
    grad.addColorStop(1, '#152b8f');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Deep cyan-blue bands
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = '#567aff';
    for (let i = 0; i < 6; i++) {
      const y = 35 + i * 42 + Math.random() * 15;
      ctx.fillRect(0, y, 512, Math.random() * 14 + 4);
    }

    // Great Dark Spot Vortex
    ctx.globalAlpha = 0.6;
    const gdsX = 212;
    const gdsY = 140;
    const gdsRx = 26;
    const gdsRy = 15;
    const darkSpot = ctx.createRadialGradient(gdsX, gdsY, 0, gdsX, gdsY, gdsRx);
    darkSpot.addColorStop(0, '#051147');
    darkSpot.addColorStop(0.75, '#122482');
    darkSpot.addColorStop(1, 'rgba(18, 36, 130, 0)');
    ctx.fillStyle = darkSpot;
    ctx.beginPath();
    ctx.ellipse(gdsX, gdsY, gdsRx, gdsRy, -Math.PI / 8, 0, Math.PI * 2);
    ctx.fill();

    // High altitude white wind streaks (Scooter) - drawn using bezier curves
    ctx.globalAlpha = 0.6;
    ctx.strokeStyle = '#e2efff';
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 1.5;
    ctx.lineWidth = 1.25;
    for (let i = 0; i < 15; i++) {
      const x = Math.random() * 390 + 20;
      const y = Math.random() * 185 + 35;
      const len = Math.random() * 85 + 35;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(x + len*0.3, y - 4, x + len*0.7, y + 4, x + len, y);
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1.0;
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  return texture;
}

export function EarthScene() {
  const { dayOfYear, timeOfDay, isPlaying, speed, setDayOfYear, setTimeOfDay, selectedObserver, cameraView, showOtherPlanets, totalDays, setTotalDays } = useStore();
  const earthRef = useRef<THREE.Group>(null);
  const controlsRef = useRef<any>(null);
  
  // Procedural Sun Texture
  const sunTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#ff4400';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 6000; i++) {
      const size = Math.random() * 6 + 1;
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      ctx.fillStyle = Math.random() > 0.5 ? '#ff8800' : '#cc2200';
      ctx.globalAlpha = Math.random() * 0.5;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1.0;
    return new THREE.CanvasTexture(canvas);
  }, []);

  // Load textures
  const [earthMap, moonMap, earthNormal, earthSpecular] = useTexture([
    'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/earth_atmos_2048.jpg',
    'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/moon_1024.jpg',
    'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/earth_normal_2048.jpg',
    'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/earth_specular_2048.jpg'
  ]);

  // Handle play/pause updates and camera tracking
  useFrame((state, delta) => {
    let currentDay = dayOfYear;
    if (isPlaying) {
      const daysDelta = delta * speed;
      currentDay = (dayOfYear + daysDelta) % 365;
      const hoursDelta = daysDelta * 24;
      let newTime = timeOfDay + hoursDelta;
      
      setDayOfYear(currentDay);
      setTimeOfDay(newTime % 24);
      setTotalDays(totalDays + daysDelta);
    }

    const dAngle = ((currentDay - 172) / 365) * Math.PI * 2;
    const eX = Math.cos(dAngle) * ORBIT_RADIUS;
    const eZ = Math.sin(dAngle) * ORBIT_RADIUS;

    if (controlsRef.current) {
      const targetPos = new THREE.Vector3(cameraView === 'earth' ? eX : 0, 0, cameraView === 'earth' ? eZ : 0);
      const lastTarget = controlsRef.current.target.clone();
      controlsRef.current.target.copy(targetPos);
      const diff = new THREE.Vector3().subVectors(targetPos, lastTarget);
      if (diff.lengthSq() > 0.000001) {
        state.camera.position.add(diff);
      }
      controlsRef.current.update();
    }
  });

  const dayAngle = ((dayOfYear - 172) / 365) * Math.PI * 2; 

  const earthX = Math.cos(dayAngle) * ORBIT_RADIUS;
  const earthZ = Math.sin(dayAngle) * ORBIT_RADIUS;

  // Correct physical formula for solar noon tracking based on selected observer's longitude:
  const obsLng = selectedObserver === 'northern' ? 121.5 : selectedObserver === 'southern' ? 135 : 105;
  const rotationAngle = -dayAngle - Math.PI / 2 - (obsLng * Math.PI) / 180 + ((timeOfDay - 12) / 24) * Math.PI * 2;

  // Moon orbits ~27.3 days
  const moonAngle = (totalDays / 27.32) * Math.PI * 2;
  const moonX = Math.cos(moonAngle) * MOON_ORBIT_RADIUS;
  const moonZ = Math.sin(moonAngle) * MOON_ORBIT_RADIUS;

  const orbitPoints = useMemo(() => {
    const points = [];
    for (let i = 0; i <= 100; i++) {
      const angle = (i / 100) * Math.PI * 2;
      points.push(new THREE.Vector3(Math.cos(angle) * ORBIT_RADIUS, 0, Math.sin(angle) * ORBIT_RADIUS));
    }
    return points;
  }, []);

  // Helper to generate latitude rings on Earth
  const getLatitudeCirclePoints = (latDegrees: number, scale = 1.0) => {
    const rad = (latDegrees * Math.PI) / 180;
    const r = EARTH_RADIUS * Math.cos(rad) * scale;
    const y = EARTH_RADIUS * Math.sin(rad) * scale;
    const points = [];
    for (let i = 0; i <= 64; i++) {
      const angle = (i / 64) * Math.PI * 2;
      points.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r));
    }
    return points;
  };

  const equatorPoints = useMemo(() => getLatitudeCirclePoints(0, 1.005), []);
  const cancerPoints = useMemo(() => getLatitudeCirclePoints(23.5, 1.005), []);
  const capricornPoints = useMemo(() => getLatitudeCirclePoints(-23.5, 1.005), []);
  const arcticPoints = useMemo(() => getLatitudeCirclePoints(66.5, 1.005), []);
  const antarcticPoints = useMemo(() => getLatitudeCirclePoints(-66.5, 1.005), []);

  // Axial Tilt representation: an arc between orbital perpendicular (Y) and Earth rotation axis
  const angleArcPoints = useMemo(() => {
    const points = [];
    const radius = EARTH_RADIUS * 1.35;
    const steps = 24;
    const startAngle = Math.PI / 2;
    for (let i = 0; i <= steps; i++) {
      const a = startAngle + (i / steps) * AXIAL_TILT;
      points.push(new THREE.Vector3(Math.cos(a) * radius, Math.sin(a) * radius, 0));
    }
    return points;
  }, []);

  // Calculate local direction of the sun in the Earth's local frame to map subsolar point
  const localSunDir = useMemo(() => {
    const worldDir = new THREE.Vector3(-Math.cos(dayAngle), 0, -Math.sin(dayAngle)).normalize();
    return worldDir
      .applyAxisAngle(new THREE.Vector3(0, 0, 1), -AXIAL_TILT)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), -rotationAngle);
  }, [dayAngle, rotationAngle]);

  const subsolarPos = useMemo(() => {
    return localSunDir.clone().multiplyScalar(EARTH_RADIUS + 0.005);
  }, [localSunDir]);

  const sunWorldDir = useMemo(() => {
    return new THREE.Vector3(-Math.cos(dayAngle), 0, -Math.sin(dayAngle)).normalize();
  }, [dayAngle]);

  // Generate and cache procedural textures for other planets
  const planetTextures = useMemo(() => {
    const textures: { [name: string]: THREE.Texture } = {};
    PLANETS.forEach(p => {
      textures[p.name] = createPlanetTexture(p.name, p.color);
    });
    return textures;
  }, []);

  const planetOrbits = useMemo(() => {
    return PLANETS.map(p => {
      const pts = [];
      for(let i=0; i<=128; i++){
        const a = (i/128) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a)*p.orbitRadius, 0, Math.sin(a)*p.orbitRadius));
      }
      return { ...p, orbitPoints: pts };
    });
  }, []);
  
  const moonOrbitPoints = useMemo(() => {
    const points = [];
    for (let i = 0; i <= 64; i++) {
      const angle = (i / 64) * Math.PI * 2;
      points.push(new THREE.Vector3(Math.cos(angle) * MOON_ORBIT_RADIUS, 0, Math.sin(angle) * MOON_ORBIT_RADIUS));
    }
    return points;
  }, []);

  const observerLatitude = selectedObserver === 'northern' ? 35 : selectedObserver === 'southern' ? -35 : 0;
  const radLat = (observerLatitude * Math.PI) / 180;
  
  // Calculate marker positions relative to the sphere mapping.
  // Texture usually places GMT/Prime Meridian at -Z (if rotating around Y).
  // Assuming 105 degrees East for China, we rotate -105 deg (or +105) based on mapping.
  // Using typical spherical coordination:
  const getCartesian = (lat: number, lng: number, radius: number) => {
    const phi = (90 - lat) * (Math.PI / 180);
    const theta = (lng + 90) * (Math.PI / 180); // Adjusting base to align with texture map
    return new THREE.Vector3(
      -(radius * Math.sin(phi) * Math.cos(theta)),
      radius * Math.cos(phi),
      radius * Math.sin(phi) * Math.sin(theta)
    );
  };

  const chinaPos = getCartesian(35, 105, EARTH_RADIUS + 0.005);
  const shanghaiPos = getCartesian(31.2, 121.5, EARTH_RADIUS + 0.005);
  const chinaLines = React.useMemo(() => {
    const pointsList: THREE.Vector3[][] = [];
    const features = (chinaData as any).features;
    if (features && features.length > 0) {
      const geometry = features[0].geometry;
      if (geometry.type === 'MultiPolygon') {
        geometry.coordinates.forEach((polygon: any) => {
          polygon.forEach((ring: any) => {
            const points = ring.map((coord: [number, number]) => getCartesian(coord[1], coord[0], EARTH_RADIUS + 0.002));
            pointsList.push(points);
          });
        });
      } else if (geometry.type === 'Polygon') {
        geometry.coordinates.forEach((ring: any) => {
          const points = ring.map((coord: [number, number]) => getCartesian(coord[1], coord[0], EARTH_RADIUS + 0.002));
          pointsList.push(points);
        });
      }
    }
    return pointsList;
  }, []);
  const ausPos = getCartesian(-25, 135, EARTH_RADIUS + 0.005);
  const eqPos = getCartesian(0, 105, EARTH_RADIUS + 0.005);
  
  const activePos = selectedObserver === 'northern' ? chinaPos : selectedObserver === 'southern' ? ausPos : eqPos;
  const activeName = selectedObserver === 'northern' ? '中国 (China)' : selectedObserver === 'southern' ? '大洋洲 (Oceania)' : '赤道 (Equator)';

  return (
    <group>
      {/* Sun */}
      <mesh>
        <sphereGeometry args={[SUN_RADIUS, 64, 64]} />
        <meshBasicMaterial map={sunTexture} />
      </mesh>
      <pointLight intensity={3500} distance={0} decay={1.5} color="#ffffff" />
      <hemisphereLight intensity={0.35} color="#45548c" groundColor="#08081a" />
      <ambientLight intensity={0.25} />
      {/* Ray from Sun to Earth */}
      <Line 
        points={[new THREE.Vector3(0,0,0), new THREE.Vector3(earthX, 0, earthZ)]}
        color="#ffcc00"
        opacity={0.15}
        transparent
        dashed
        dashSize={0.5}
        gapSize={0.5}
      />

      {/* Orbit Path */}
      <Line points={orbitPoints} color="white" opacity={0.2} transparent lineWidth={1} />

      {/* Other Planets */}
      {showOtherPlanets && planetOrbits.map((p, idx) => {
        const pAngle = (totalDays / p.orbit) * Math.PI * 2;
        const px = Math.cos(pAngle) * p.orbitRadius;
        const pz = Math.sin(pAngle) * p.orbitRadius;
        const pRot = (totalDays / p.rot) * Math.PI * 2;
        const texture = planetTextures[p.name];
        
        // Counteract extreme PointLight proximity intensity near the sun.
        // We calculate an albedo exposure multiplier so close-in planets do not blow out to pure white circles.
        const lightScale = Math.min(0.85, Math.pow(p.orbitRadius / 16, 1.2));
        const matColor = new THREE.Color(lightScale, lightScale, lightScale);
        
        // A gentle self-illumination (4%) so details on the shadow sides are gracefully visible.
        const emissiveColor = new THREE.Color(p.color).multiplyScalar(0.04);

        const inclinationRad = (p.inclination * Math.PI) / 180;
        const lanRad = (p.lan * Math.PI) / 180;
        
        return (
          <group key={p.name} rotation={[inclinationRad * Math.cos(lanRad), 0, inclinationRad * Math.sin(lanRad)]}>
            <Line points={p.orbitPoints} color="white" opacity={0.15} transparent lineWidth={1} />
            <group position={[px, 0, pz]}>
              <mesh rotation={[0, pRot, 0]}>
                <sphereGeometry args={[p.radius, 32, 32]} />
                <meshStandardMaterial 
                  map={texture} 
                  color={matColor}
                  emissive={emissiveColor}
                  emissiveIntensity={1.0}
                  roughness={0.85}
                  metalness={0.06}
                />
              </mesh>
              {p.name === '土星' && (
                <mesh rotation={[Math.PI/3, pRot, 0]}>
                  <ringGeometry args={[p.radius * 1.3, p.radius * 2.2, 64]} />
                  <meshStandardMaterial 
                    color={new THREE.Color(0.8, 0.8, 0.8).multiply(new THREE.Color(p.color))}
                    side={THREE.DoubleSide} 
                    transparent 
                    opacity={0.5} 
                    roughness={0.8}
                  />
                </mesh>
              )}
              {/* Name Label */}
              <Html position={[0, p.radius + 0.5, 0]} distanceFactor={30} center>
                 <div className="bg-slate-900/80 text-white rounded px-2 py-0.5 text-xs whitespace-nowrap border border-slate-700/50 pointer-events-none">
                   {p.name}
                 </div>
              </Html>
            </group>
          </group>
        );
      })}

      {/* Earth & Moon Group positioned in orbit */}
      <group position={[earthX, 0, earthZ]}>
        
        {/* Moon and its orbit */}
        <group rotation={[5.14 * Math.PI / 180, 0, 15 * Math.PI / 180]}>
          <Line points={moonOrbitPoints} color="white" opacity={0.15} transparent lineWidth={1} />
          <mesh position={[moonX, 0, moonZ]}>
            <sphereGeometry args={[MOON_RADIUS, 32, 32]} />
            <meshStandardMaterial 
              map={moonMap} 
              bumpMap={moonMap} 
              bumpScale={0.015}
              color="#ffffff"
              roughness={0.9} 
              metalness={0.1} 
            />
          </mesh>
        </group>

        {/* Orbital Perpendicular Axis (Upright vertical in world coordinates, perpendicular to orbit plane) */}
        <Line 
          points={[new THREE.Vector3(0, -EARTH_RADIUS * 1.6, 0), new THREE.Vector3(0, EARTH_RADIUS * 1.6, 0)]}
          color="#38bdf8" 
          lineWidth={1.5}
          opacity={0.4}
          transparent
          dashed
          dashSize={0.06}
          gapSize={0.06}
        />


        {/* 23.5° Axial Tilt Angle Indicator Arc */}
        <Line 
          points={angleArcPoints}
          color="#fbbf24" 
          lineWidth={2}
          opacity={0.85}
          transparent
        />


        {/* Earth Tilt Group */}
        <group rotation={[0, 0, AXIAL_TILT]}>
          
          {/* Earth sphere spinning */}
          <group rotation={[0, rotationAngle, 0]} ref={earthRef}>
            <Sphere args={[EARTH_RADIUS, 64, 64]} rotation={[0, -Math.PI / 2, 0]}>
              <meshStandardMaterial 
                map={earthMap} 
                normalMap={earthNormal}
                roughnessMap={earthSpecular}
                roughness={0.8} 
                metalness={0.1} 
              />
            </Sphere>
            
            {/* Latitude Circles */}
            {/* Equator (赤道) */}
            <Line points={equatorPoints} color="#ffffff" lineWidth={2} opacity={0.8} transparent />
            {/* Tropic of Cancer (北回归线) */}
            <Line points={cancerPoints} color="#f97316" lineWidth={1.5} opacity={0.7} transparent />
            {/* Tropic of Capricorn (南回归线) */}
            <Line points={capricornPoints} color="#06b6d4" lineWidth={1.5} opacity={0.7} transparent />
            {/* Arctic & Antarctic Circles */}
            <Line points={arcticPoints} color="#94a3b8" lineWidth={1.0} opacity={0.5} transparent dashed dashSize={0.05} gapSize={0.03} />
            <Line points={antarcticPoints} color="#94a3b8" lineWidth={1.0} opacity={0.5} transparent dashed dashSize={0.05} gapSize={0.03} />
            {/* Subsolar Point Marker on Earth surface */}
            <mesh position={[subsolarPos.x, subsolarPos.y, subsolarPos.z]}>
               <sphereGeometry args={[0.016, 16, 16]} />
               <meshBasicMaterial color="#fbbf24" depthTest={false} transparent opacity={0.9} />
            </mesh>

            {/* Outline of China (if northern is selected) */}
            {selectedObserver === 'northern' && chinaLines.map((points, idx) => (
              <Line 
                key={idx}
                points={points} 
                color="#ef4444" 
                lineWidth={2} 
                dashed={false} 
              />
            ))}

            {/* Observer Point with Glow */}
            <mesh position={[activePos.x, activePos.y, activePos.z]}>
               <sphereGeometry args={[0.012, 16, 16]} />
               <meshBasicMaterial color="#ef4444" />
            </mesh>

            {/* Shanghai Marker */}
            <mesh position={[shanghaiPos.x, shanghaiPos.y, shanghaiPos.z]}>
               <sphereGeometry args={[0.008, 8, 8]} />
               <meshBasicMaterial color="#ffff00" />
            </mesh>
          </group>

          {/* Earth's Axis Line */}
          <Line 
            points={[new THREE.Vector3(0, -EARTH_RADIUS * 1.5, 0), new THREE.Vector3(0, EARTH_RADIUS * 1.5, 0)]}
            color="white" 
            lineWidth={1.5}
            opacity={0.5}
            transparent
          />
        </group>
      </group>

      <OrbitControls 
        ref={controlsRef}
        enablePan={false} 
        maxDistance={40} 
        minDistance={3} 
      />
    </group>
  );
}
