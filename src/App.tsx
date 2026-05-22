import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { Stars } from '@react-three/drei';
import { EarthScene } from './components/EarthScene';
import { useStore } from './store';
import { Play, Pause, FastForward, Info, Camera, ChevronLeft, ChevronRight } from 'lucide-react';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function getMonthFromDay(day: number) {
  return MONTHS[Math.floor(day / 30.416) % 12];
}

function getSeason(day: number, hemi: 'northern' | 'southern') {
  // roughly: 79 (Mar 20) Spring Equinox
  // 172 (Jun 21) Summer Solstice
  // 265 (Sep 22) Autumn Equinox
  // 355 (Dec 21) Winter Solstice
  
  let season = '';
  if (day >= 79 && day < 172) season = hemi === 'northern' ? 'Spring (春)' : 'Autumn (秋)';
  else if (day >= 172 && day < 265) season = hemi === 'northern' ? 'Summer (夏)' : 'Winter (冬)';
  else if (day >= 265 && day < 355) season = hemi === 'northern' ? 'Autumn (秋)' : 'Spring (春)';
  else season = hemi === 'northern' ? 'Winter (冬)' : 'Summer (夏)';
  return season;
}

export default function App() {
  const { dayOfYear, timeOfDay, isPlaying, speed, selectedObserver, cameraView, setDayOfYear, setTimeOfDay, setIsPlaying, setSpeed, setSelectedObserver, setCameraView } = useStore();
  const [isLeftPanelCollapsed, setIsLeftPanelCollapsed] = React.useState(false);
  const [isRightPanelCollapsed, setIsRightPanelCollapsed] = React.useState(false);

  const handlePlayPause = () => setIsPlaying(!isPlaying);

  return (
    <div className="flex flex-col h-screen bg-gradient-to-b from-indigo-950 via-slate-900 to-black text-white font-sans">
      <header className="p-4 bg-slate-900/50 backdrop-blur-sm border-b border-white/10 z-10 flex justify-between items-center">
        <h1 className="text-2xl font-bold bg-gradient-to-r from-cyan-400 to-emerald-400 bg-clip-text text-transparent drop-shadow-[0_0_10px_rgba(34,211,238,0.5)]">
          四季与天体运动 (Seasons & Celestial Motion)
        </h1>
        <div className="flex gap-4">
          <select 
            className="bg-slate-700 p-2 rounded-md outline-none focus:ring-2 focus:ring-blue-500"
            value={selectedObserver}
            onChange={(e) => setSelectedObserver(e.target.value as any)}
          >
             <option value="northern">北半球 (中国) Northern Hemisphere</option>
             <option value="equator">赤道 Equator</option>
             <option value="southern">南半球 (澳大利亚) Southern Hemisphere</option>
          </select>
        </div>
      </header>

      <main className="flex-1 relative flex overflow-hidden min-h-0 w-full h-full">
        {/* 3D Canvas Area */}
        <div className="flex-1 relative w-full h-full min-w-0">
          <Canvas camera={{ position: [0, 8, 20], fov: 45 }}>
            <color attach="background" args={['#050510']} />
            <Suspense fallback={null}>
              <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
              <EarthScene />
            </Suspense>
          </Canvas>

          {/* Left Panel Overlay */}
          <div 
            className={`absolute top-4 left-4 z-20 w-80 max-w-[calc(100vw-32px)] bg-slate-850/90 backdrop-blur-md p-4 rounded-xl border border-slate-700 shadow-2xl transition-all duration-300 flex flex-col pointer-events-auto overflow-visible
              ${isLeftPanelCollapsed ? '-translate-x-[calc(100%+16px)]' : 'translate-x-0'}`}
          >
            <h2 className="text-xl font-bold bg-gradient-to-r from-blue-300 to-cyan-200 bg-clip-text text-transparent flex items-center mb-2">
              <span>当前状态</span>
            </h2>
            <div className="flex justify-between mb-1">
              <span className="text-gray-300">月份:</span>
              <span className="font-semibold">{getMonthFromDay(dayOfYear)}</span>
            </div>
            <div className="flex justify-between mb-1">
              <span className="text-gray-300">时间:</span>
              <span className="font-semibold">{Math.floor(timeOfDay).toString().padStart(2, '0')}:{(Math.floor((timeOfDay % 1) * 60)).toString().padStart(2, '0')}</span>
            </div>
            <div className="flex justify-between mb-1">
              <span className="text-gray-300">季节 ({selectedObserver === 'northern' ? '北部' : selectedObserver === 'southern' ? '南部' : '赤道'}):</span>
              <span className="font-semibold text-yellow-300">{getSeason(dayOfYear, selectedObserver === 'northern' ? 'northern' : 'southern')}</span>
            </div>
            
            <div className="mt-4 pt-4 border-t border-slate-700 text-sm text-gray-200">
              {dayOfYear >= 79 && dayOfYear < 172 ? (
                <p><strong>春季:</strong> 太阳直射点向北移动，北半球白天逐渐变长，南半球白天变短。地球的自转和公转带来了四季的交替。</p>
              ) : dayOfYear >= 172 && dayOfYear < 265 ? (
                <p><strong>夏季:</strong> 北半球向太阳倾斜，太阳光直射北半球。<strong>因此北半球（如中国）日照时间最长</strong>，气温最高。此时可以观察到北半球被照亮的部分比黑暗的部分大很多（昼长夜短）。</p>
              ) : dayOfYear >= 265 && dayOfYear < 355 ? (
                <p><strong>秋季:</strong> 太阳直射点向南移动，北半球白天逐渐变短，南半球白天变长。</p>
              ) : (
                <p><strong>冬季:</strong> 北半球背离太阳。<strong>因此北半球日照时间最短</strong>。观察北半球，明亮的部分很短，黑暗的部分很长（昼短夜长）。此时南半球处于炎热的夏季。</p>
              )}
            </div>

            {/* Left corner toggle tab */}
            <button
              onClick={() => setIsLeftPanelCollapsed(!isLeftPanelCollapsed)}
              className="absolute top-0 left-full ml-4 z-30 w-10 h-10 bg-slate-850/95 border border-slate-700 rounded-xl flex items-center justify-center text-blue-300 hover:text-white hover:bg-slate-700 transition-all shadow-lg cursor-pointer"
              title={isLeftPanelCollapsed ? "展开当前状态" : "收起"}
            >
              {isLeftPanelCollapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
            </button>
          </div>

          {/* Right Panel Overlay (Wrapper handles transition, content handles hover-scroll) */}
          <div 
            className={`absolute top-4 right-4 z-20 w-96 max-w-[calc(100vw-32px)] max-h-[calc(100vh-140px)] transition-all duration-300 flex flex-col pointer-events-none overflow-visible
              ${isRightPanelCollapsed ? 'translate-x-[calc(100%+16px)]' : 'translate-x-0'}`}
          >
            {/* Scrollable Container Card */}
            <div className="w-full bg-slate-850/92 backdrop-blur-md p-6 rounded-xl border border-slate-700 shadow-2xl overflow-y-auto flex flex-col gap-6 pointer-events-auto max-h-[calc(100vh-140px)]">
              <div>
                 <h3 className="text-lg font-semibold text-blue-300 mb-4 flex items-center gap-2">
                   <Info size={20} /> 科学原理解释
                 </h3>
                 <p className="text-sm text-gray-300 leading-relaxed bg-slate-700/50 p-3 rounded-lg border border-slate-600">
                   地球围绕太阳公转，并且它自己的自转轴是倾斜的（倾角约为23.5度）。因为这个倾斜，在一年中，太阳光直射地球的位置会发生变化。
                   <br/><br/>
                   当北半球倾向太阳时（夏季），北半球日照时间较长，太阳高度角高，天气炎热。同时南半球背离太阳（冬季），日照短，天气寒冷。
                 </p>
              </div>

              <div className="space-y-6">
                <h3 className="text-lg font-semibold text-white">控制台</h3>
                
                {/* View controls */}
                <div className="flex flex-col gap-2 mb-4">
                  <div className="flex items-center gap-2">
                    <span className="text-gray-300 text-sm mr-2 flex items-center gap-1"><Camera size={16}/> 视角:</span>
                    <button 
                      onClick={() => setCameraView('free')}
                      className={`px-3 py-1.5 rounded-md text-sm transition-colors ${cameraView === 'free' ? 'bg-blue-600 text-white' : 'bg-slate-700 text-gray-300 hover:bg-slate-600'}`}
                    >
                      全局鸟瞰
                    </button>
                    <button 
                      onClick={() => setCameraView('earth')}
                      className={`px-3 py-1.5 rounded-md text-sm transition-colors ${cameraView === 'earth' ? 'bg-blue-600 text-white' : 'bg-slate-700 text-gray-300 hover:bg-slate-600'}`}
                    >
                      跟随地球
                    </button>
                  </div>
                  <div className="flex items-center mt-2">
                    <label className="text-sm text-gray-300 flex items-center gap-2 cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={useStore((state) => state.showOtherPlanets)}
                        onChange={(e) => useStore.getState().setShowOtherPlanets(e.target.checked)}
                        className="w-4 h-4 rounded bg-slate-700 border-slate-600 text-blue-600 focus:ring-blue-600 focus:ring-offset-slate-800"
                      />
                      显示八大行星轨道 (展示太阳系)
                    </label>
                  </div>
                </div>

                {/* Play controls */}
                <div className="flex items-center gap-4">
                  <button 
                    onClick={handlePlayPause}
                    className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg transition-colors font-semibold grow justify-center"
                  >
                    {isPlaying ? <Pause size={20} /> : <Play size={20} />}
                    {isPlaying ? '暂停 (Pause)' : '播放 (Play)'}
                  </button>
                  
                  <button
                    onClick={() => setSpeed(speed === 0.25 ? 0.5 : speed === 0.5 ? 1 : speed === 1 ? 5 : speed === 5 ? 15 : 0.25)}
                    className="flex items-center gap-2 bg-slate-700 hover:bg-slate-600 px-4 py-2 rounded-lg transition-colors"
                    title="调整速度"
                  >
                    <FastForward size={20} className={speed > 1 ? 'text-yellow-400' : 'text-white'} />
                    {speed}x
                  </button>
                </div>

                {/* Time of Year Slider */}
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-gray-300 text-sm">日期 (Date)</span>
                    <div className="flex gap-2 items-center">
                      <button
                        onClick={() => {
                          const now = new Date();
                          const start = new Date(now.getFullYear(), 0, 1);
                          const diff = now.getTime() - start.getTime();
                          const val = Math.floor(diff / (1000 * 60 * 60 * 24));
                          useStore.getState().setDayOfYear(val);
                          useStore.getState().setTotalDays(val);
                          setIsPlaying(false);
                        }}
                        className="px-2 py-1 text-xs bg-slate-700 hover:bg-blue-600 rounded text-gray-100 transition-colors font-medium border border-slate-600 hover:border-blue-500"
                      >
                        回到今天
                      </button>
                      <input 
                        type="date"
                        value={(() => {
                          // Fix year for consistent day conversion without leap year issues
                          const currentYear = new Date().getFullYear();
                          const d = new Date(currentYear, 0, Math.floor(dayOfYear) + 1);
                          return `${currentYear}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                        })()}
                        onChange={(e) => {
                          if (!e.target.value) return;
                          const d = new Date(e.target.value);
                          const start = new Date(d.getFullYear(), 0, 1);
                          const diff = d.getTime() - start.getTime();
                          const val = Math.floor(diff / (1000 * 60 * 60 * 24));
                          useStore.getState().setDayOfYear(val);
                          useStore.getState().setTotalDays(val);
                          setIsPlaying(false);
                        }}
                        className="bg-slate-700 text-white text-sm rounded px-2 py-1 outline-none border border-slate-600"
                      />
                    </div>
                  </div>
                  <input 
                    type="range" 
                    min="0" max="365" step="1"
                    value={dayOfYear}
                    onChange={(e) => {
                      useStore.getState().setDayOfYear(parseFloat(e.target.value));
                      useStore.getState().setTotalDays(parseFloat(e.target.value));
                      setIsPlaying(false);
                    }}
                    className="w-full accent-blue-500"
                  />
                  <div className="flex justify-between text-xs text-gray-500 mt-1">
                    <span>春分</span>
                    <span>夏至</span>
                    <span>秋分</span>
                    <span>冬至</span>
                  </div>
                </div>

                {/* Time of Day Slider */}
                <div>
                  <label className="flex justify-between text-sm mb-2 text-gray-300">
                    <span>一天中的时间 (Time of Day)</span>
                    <span>{Math.floor(timeOfDay)}H</span>
                  </label>
                  <input 
                    type="range" 
                    min="0" max="23.99" step="0.1"
                    value={timeOfDay}
                    onChange={(e) => {
                      setTimeOfDay(parseFloat(e.target.value));
                      setIsPlaying(false);
                    }}
                    className="w-full accent-green-500"
                  />
                </div>
              </div>
            </div>

            {/* Right corner toggle tab */}
            <button
              onClick={() => setIsRightPanelCollapsed(!isRightPanelCollapsed)}
              className="absolute top-0 right-full mr-4 z-30 w-10 h-10 bg-slate-850/95 border border-slate-700 rounded-xl flex items-center justify-center text-blue-300 hover:text-white hover:bg-slate-700 transition-all shadow-lg cursor-pointer pointer-events-auto"
              title={isRightPanelCollapsed ? "展开控制面板与原理解释" : "收起"}
            >
              {isRightPanelCollapsed ? <ChevronLeft size={20} /> : <ChevronRight size={20} />}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}

