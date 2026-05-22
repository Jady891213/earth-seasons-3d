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

  const PLANETS = [
    { name: '水星', radius: 0.3, orbitRadius: 4, color: '#888888', orbit: 88, rot: 58.6 },
    { name: '金星', radius: 0.76, orbitRadius: 7, color: '#e3bb76', orbit: 225, rot: 243 },
    { name: '火星', radius: 0.42, orbitRadius: 21, color: '#c1440e', orbit: 687, rot: 1.03 },
    { name: '木星', radius: 1.8, orbitRadius: 35, color: '#d39c7e', orbit: 4333, rot: 0.41 },
    { name: '土星', radius: 1.5, orbitRadius: 50, color: '#ead6b8', orbit: 10759, rot: 0.45 },
    { name: '天王星', radius: 1.0, orbitRadius: 70, color: '#93b8c4', orbit: 30687, rot: 0.72 },
    { name: '海王星', radius: 1.0, orbitRadius: 90, color: '#4b70dd', orbit: 60190, rot: 0.67 }
  ];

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
        
        return (
          <group key={p.name}>
            <Line points={p.orbitPoints} color="white" opacity={0.15} transparent lineWidth={1} />
            <group position={[px, 0, pz]}>
              <mesh rotation={[0, pRot, 0]}>
                <sphereGeometry args={[p.radius, 32, 32]} />
                <meshStandardMaterial color={p.color} roughness={0.7} />
              </mesh>
              {p.name === '土星' && (
                <mesh rotation={[Math.PI/3, pRot, 0]}>
                  <ringGeometry args={[p.radius * 1.3, p.radius * 2.2, 64]} />
                  <meshStandardMaterial color={p.color} side={THREE.DoubleSide} transparent opacity={0.6} />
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
        <group>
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
