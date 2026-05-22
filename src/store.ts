import { create } from 'zustand';

interface EarthState {
  dayOfYear: number;
  timeOfDay: number;
  isPlaying: boolean;
  speed: number;
  selectedObserver: 'northern' | 'southern' | 'equator';
  cameraView: 'free' | 'earth';
  showOtherPlanets: boolean;
  totalDays: number;
  setDayOfYear: (day: number) => void;
  setTimeOfDay: (time: number) => void;
  setIsPlaying: (playing: boolean) => void;
  setSpeed: (speed: number) => void;
  setSelectedObserver: (observer: 'northern' | 'southern' | 'equator') => void;
  setCameraView: (view: 'free' | 'earth') => void;
  setShowOtherPlanets: (show: boolean) => void;
  setTotalDays: (days: number) => void;
}

export const useStore = create<EarthState>((set) => ({
  dayOfYear: 172, // Summer solstice (around June 21)
  totalDays: 172,
  timeOfDay: 12,
  isPlaying: false,
  speed: 0.5, // days per real second
  selectedObserver: 'northern',
  cameraView: 'free',
  showOtherPlanets: false,
  setDayOfYear: (day) => set({ dayOfYear: day }),
  setTotalDays: (days) => set({ totalDays: days }),
  setTimeOfDay: (time) => set({ timeOfDay: time }),
  setIsPlaying: (isPlaying) => set({ isPlaying }),
  setSpeed: (speed) => set({ speed }),
  setSelectedObserver: (selectedObserver) => set({ selectedObserver }),
  setCameraView: (cameraView) => set({ cameraView }),
  setShowOtherPlanets: (showOtherPlanets) => set({ showOtherPlanets }),
}));

