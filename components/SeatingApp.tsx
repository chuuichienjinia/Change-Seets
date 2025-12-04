import React, { useState, useEffect, useRef } from 'react';
import { ClassGroup, SeatingPlan, LayoutConfig, SeatAssignment, Student, Gender } from '../types';
import { ArrowLeft, Settings, RefreshCw, Save, Lock, Ban, User, Download, History, RotateCcw, Monitor, FlaskConical, LayoutGrid, CheckCircle } from 'lucide-react';
import { generateLayout, autoAssignSeats, swapSeats } from '../utils/logic';

interface Props {
  currentClass: ClassGroup;
  onBack: () => void;
  onSave: (plan: SeatingPlan) => void;
  history: SeatingPlan[];
  onDeleteHistory: (id: string) => void;
}

export const SeatingApp: React.FC<Props> = ({ 
  currentClass, onBack, onSave, history, onDeleteHistory 
}) => {
  // --- State ---
  const [layoutConfig, setLayoutConfig] = useState<LayoutConfig>({
    rows: 6,
    columns: 6,
    blackboardPos: 'top',
    layoutType: 'grid'
  });

  const [assignments, setAssignments] = useState<SeatAssignment[]>([]);
  const [isShuffling, setIsShuffling] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  
  // Selection for operations
  const [selectedSeatIndex, setSelectedSeatIndex] = useState<number | null>(null);
  const [swapSourceIndex, setSwapSourceIndex] = useState<number | null>(null);

  // Canvas Ref for capture
  const seatingAreaRef = useRef<HTMLDivElement>(null);

  // --- Initialization ---
  useEffect(() => {
    // Generate initial layout
    const initialAssignments = generateLayout(layoutConfig);
    setAssignments(initialAssignments);
  }, [layoutConfig.rows, layoutConfig.columns, layoutConfig.layoutType]);

  // --- Actions ---
  
  // くじ引きリレー (Shuffle)
  const handleLotteryRelay = () => {
    if (isShuffling) return;
    setIsShuffling(true);
    setSelectedSeatIndex(null);
    setSwapSourceIndex(null);

    // Animation Loop
    let counter = 0;
    const maxIterations = 25; 
    const interval = setInterval(() => {
      setAssignments(prev => autoAssignSeats(prev, currentClass.students, layoutConfig));
      counter++;
      if (counter >= maxIterations) {
        clearInterval(interval);
        finalizeShuffle();
      }
    }, 80); 
  };

  const finalizeShuffle = () => {
    const finalAssignments = autoAssignSeats(assignments, currentClass.students, layoutConfig);
    setAssignments(finalAssignments);
    setIsShuffling(false);
  };

  // PNG Download
  const handleDownloadImage = async () => {
    if (!seatingAreaRef.current || !window.html2canvas) return;
    try {
      // Temporarily hide UI elements (selection borders etc) if needed
      setSelectedSeatIndex(null);
      
      const canvas = await window.html2canvas(seatingAreaRef.current, {
        scale: 2, // High resolution
        backgroundColor: '#f8fafc',
        logging: false,
        useCORS: true,
      });
      
      const link = document.createElement('a');
      link.download = `${currentClass.name}_席次表_${new Date().toLocaleDateString()}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (err) {
      console.error('Download failed', err);
      alert('画像の保存に失敗しました');
    }
  };

  const handleSavePlan = () => {
    const plan: SeatingPlan = {
      id: crypto.randomUUID(),
      classId: currentClass.id,
      name: `${new Date().toLocaleDateString()} ${new Date().getHours()}:${new Date().getMinutes()}`,
      layout: { ...layoutConfig },
      assignments: [...assignments],
      createdAt: Date.now()
    };
    onSave(plan);
    alert('履歴に保存しました');
  };

  const loadHistory = (plan: SeatingPlan) => {
    if (confirm('現在の席配置は上書きされます。よろしいですか？')) {
      setLayoutConfig(plan.layout);
      setAssignments(plan.assignments);
      setShowHistory(false);
    }
  };

  // Seat Operations
  const handleSeatClick = (e: React.MouseEvent, index: number) => {
    e.stopPropagation(); // Prevent background click
    
    // Swap Logic
    if (swapSourceIndex !== null) {
      if (swapSourceIndex === index) {
        setSwapSourceIndex(null); // Cancel
      } else {
        // Execute Swap
        setAssignments(prev => swapSeats(prev, swapSourceIndex, index));
        setSwapSourceIndex(null);
        setSelectedSeatIndex(null);
      }
      return;
    }

    // Normal Selection
    setSelectedSeatIndex(selectedSeatIndex === index ? null : index);
  };

  const handleBackgroundClick = () => {
    if (selectedSeatIndex !== null) setSelectedSeatIndex(null);
    if (swapSourceIndex !== null) setSwapSourceIndex(null);
  };

  const toggleSeatLock = (index: number) => {
    setAssignments(prev => prev.map(a => 
      a.seatIndex === index ? { ...a, isLocked: !a.isLocked } : a
    ));
  };

  const toggleSeatVoid = (index: number) => {
    setAssignments(prev => prev.map(a => 
      a.seatIndex === index ? { ...a, isVoid: !a.isVoid, studentId: null, isLocked: false } : a
    ));
  };

  const toggleLeader = (index: number) => {
    setAssignments(prev => prev.map(a => 
      a.seatIndex === index ? { ...a, isLeader: !a.isLeader } : a
    ));
  };

  const startSwap = (index: number) => {
    setSwapSourceIndex(index);
    setSelectedSeatIndex(null);
  };

  const getStudent = (id: string | null) => currentClass.students.find(s => s.id === id);

  // --- Render Logic for Layouts ---
  const renderSeatingGrid = () => {
    // For Tech Room: 8 groups of 4 seats (4 horizontal groups x 2 vertical groups)
    if (layoutConfig.layoutType === 'tech') {
        // We have 32 seats flat in assignments.
        const groups = [];
        for (let g = 0; g < 8; g++) {
            const groupSeats = assignments.slice(g * 4, (g + 1) * 4);
            groups.push({ id: g, seats: groupSeats });
        }

        return (
            <div className="grid grid-cols-4 gap-12 p-4" style={{ width: 'fit-content' }}>
                {groups.map((group) => (
                    <div key={group.id} className="bg-slate-200/50 p-3 rounded-2xl border border-slate-300 relative">
                        <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-slate-500 text-white text-[10px] px-2 rounded-full font-bold">
                            班 {group.id + 1}
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            {group.seats.map(seat => renderSeat(seat, "w-24 h-16"))}
                        </div>
                    </div>
                ))}
            </div>
        );
    }

    // Standard Grid
    return (
        <div 
          className="grid gap-3 p-4 transition-all duration-300"
          style={{
            gridTemplateColumns: `repeat(${layoutConfig.columns}, minmax(100px, 1fr))`,
            width: 'fit-content'
          }}
        >
          {assignments.map(seat => renderSeat(seat, "w-28 h-20"))}
        </div>
    );
  };

  const renderSeat = (seat: SeatAssignment, sizeClasses: string) => {
    const student = getStudent(seat.studentId);
    const isSelected = selectedSeatIndex === seat.seatIndex;
    const isSwapSource = swapSourceIndex === seat.seatIndex;
    const isSwapTarget = swapSourceIndex !== null && !isSwapSource;

    return (
        <div 
          key={seat.seatIndex}
          onClick={(e) => handleSeatClick(e, seat.seatIndex)}
          className={`
            relative ${sizeClasses} rounded-xl shadow-sm border-2 transition-all duration-200 cursor-pointer group select-none
            ${seat.isVoid 
                ? 'bg-slate-100 border-dashed border-slate-300' 
                : 'bg-white hover:shadow-md hover:-translate-y-1'
            }
            ${seat.isLocked ? 'border-amber-400 ring-2 ring-amber-100' : ''}
            ${isSelected ? 'ring-4 ring-indigo-400 border-indigo-600 z-10 scale-105' : ''}
            ${isSwapSource ? 'bg-indigo-50 border-indigo-500 ring-4 ring-indigo-200 scale-95 opacity-80' : ''}
            ${isSwapTarget && !seat.isVoid ? 'hover:bg-indigo-50 hover:border-indigo-400' : ''}
            ${isShuffling ? 'animate-rumble' : ''}
          `}
        >
          {/* Seat Controls (Popup) */}
          {!isShuffling && isSelected && (
            <div className="absolute -top-12 left-1/2 -translate-x-1/2 bg-slate-800 text-white p-1.5 rounded-xl flex gap-1 z-50 shadow-xl animate-pop-in">
              <button onClick={(e) => { e.stopPropagation(); startSwap(seat.seatIndex); }} className="p-2 rounded-lg hover:bg-slate-700" title="入れ替え">
                <RotateCcw className="w-4 h-4" />
              </button>
              <button onClick={(e) => { e.stopPropagation(); toggleSeatLock(seat.seatIndex); }} className={`p-2 rounded-lg hover:bg-slate-700 ${seat.isLocked ? 'text-amber-400' : ''}`} title="固定">
                <Lock className="w-4 h-4" />
              </button>
              <button onClick={(e) => { e.stopPropagation(); toggleLeader(seat.seatIndex); }} className={`p-2 rounded-lg hover:bg-slate-700 ${seat.isLeader ? 'text-green-400' : ''}`} title="班長">
                <CheckCircle className="w-4 h-4" />
              </button>
              <button onClick={(e) => { e.stopPropagation(); toggleSeatVoid(seat.seatIndex); }} className={`p-2 rounded-lg hover:bg-slate-700 ${seat.isVoid ? 'text-red-400' : ''}`} title="使用不可">
                <Ban className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Void State (Big X) */}
          {seat.isVoid && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <Ban className="w-12 h-12 text-slate-300/50" />
              </div>
          )}

          {/* Seat Content */}
          {!seat.isVoid && (
            <div className="h-full flex flex-col items-center justify-center p-1 text-center relative overflow-hidden">
              {student ? (
                <>
                  <div className={`
                    absolute top-1 left-1 px-1.5 py-0.5 rounded text-[10px] font-bold flex items-center gap-1
                    ${student.gender === Gender.Female ? 'bg-pink-100 text-pink-600' : ''}
                    ${student.gender === Gender.Male ? 'bg-blue-100 text-blue-600' : ''}
                    ${student.gender === Gender.Other ? 'bg-gray-100 text-gray-600' : ''}
                  `}>
                    <User className="w-3 h-3" />
                    {student.number}
                  </div>

                  {seat.isLeader && (
                    <div className="absolute top-1 right-1 text-green-600">
                        <CheckCircle className="w-4 h-4 fill-green-100" />
                    </div>
                  )}
                  
                  <div className="font-bold text-slate-800 leading-tight line-clamp-2 text-sm mt-3 px-1">
                    {student.name}
                  </div>
                  
                  {student.notes && (
                    <div className="absolute bottom-1 left-1 w-2 h-2 bg-indigo-500 rounded-full" title={student.notes} />
                  )}
                </>
              ) : (
                <span className="text-slate-300 text-2xl font-black opacity-20">{seat.seatIndex + 1}</span>
              )}
              
              {seat.isLocked && (
                <div className="absolute bottom-1 right-1 text-amber-500">
                  <Lock className="w-3 h-3 fill-amber-100" />
                </div>
              )}
            </div>
          )}
        </div>
    );
  };

  // Get current date string in Japanese format
  const todayStr = new Date().toLocaleDateString('ja-JP', { year: 'numeric', month: 'long', day: 'numeric' });

  return (
    <div className="h-screen flex flex-col bg-slate-50 relative" onClick={handleBackgroundClick}>
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-6 py-3 flex items-center justify-between shadow-sm z-20">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-500">
            <ArrowLeft className="w-6 h-6" />
          </button>
          <div>
            <h1 className="text-xl font-black text-slate-800 tracking-tight flex items-center gap-2">
              Change Seats X
              <span className="text-xs font-bold px-2 py-0.5 bg-slate-100 text-slate-500 rounded-md">{currentClass.name}</span>
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* History Toggle */}
          <button 
             onClick={(e) => { e.stopPropagation(); setShowHistory(!showHistory); }}
             className={`p-2.5 rounded-xl border-2 transition-all flex items-center gap-2 font-bold ${showHistory ? 'bg-orange-50 border-orange-200 text-orange-700' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}
          >
             <History className="w-5 h-5" />
          </button>

          {/* Download */}
          <button 
             onClick={handleDownloadImage}
             className="p-2.5 bg-white border-2 border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50 transition-all flex items-center gap-2"
             title="画像として保存"
          >
             <Download className="w-5 h-5" />
          </button>

          {/* Settings Toggle */}
          <button 
            onClick={(e) => { e.stopPropagation(); setShowSettings(!showSettings); }}
            className={`p-2.5 rounded-xl border-2 transition-all flex items-center gap-2 font-bold ${showSettings ? 'bg-indigo-50 border-indigo-200 text-indigo-700' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}
          >
            <Settings className="w-5 h-5" />
            設定
          </button>
          
          <div className="w-px h-8 bg-slate-200 mx-1" />

          {/* Save Plan */}
          <button 
            onClick={handleSavePlan}
            className="p-2.5 bg-indigo-50 border-2 border-indigo-100 text-indigo-600 font-bold rounded-xl hover:bg-indigo-100 transition-all flex items-center gap-2"
          >
            <Save className="w-5 h-5" />
            保存
          </button>

          {/* Lottery Relay Button */}
          <button 
            onClick={handleLotteryRelay}
            disabled={isShuffling}
            className={`
              px-5 py-2.5 rounded-xl font-bold text-white shadow-lg flex items-center gap-2 transition-all transform ml-2
              ${isShuffling 
                ? 'bg-slate-400 cursor-wait scale-95' 
                : 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 hover:-translate-y-0.5 shadow-indigo-200'
              }
            `}
          >
            <RefreshCw className={`w-5 h-5 ${isShuffling ? 'animate-spin' : ''}`} />
            {isShuffling ? 'リレー中...' : 'くじ引きリレー'}
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden relative">
        
        {/* Left Side: Settings Panel */}
        <div 
          onClick={(e) => e.stopPropagation()}
          className={`
            absolute top-0 left-0 bottom-0 z-30
            w-80 bg-white border-r border-slate-200 p-6 overflow-y-auto transition-all duration-300 shadow-2xl
            ${showSettings ? 'translate-x-0' : '-translate-x-full opacity-0'}
        `}>
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-slate-800 text-lg">設定 & レイアウト</h3>
            <button onClick={() => setShowSettings(false)} className="p-1 hover:bg-slate-100 rounded-full"><ArrowLeft className="w-5 h-5 text-slate-400"/></button>
          </div>

          {/* Layout Type Selection */}
          <div className="space-y-4 mb-8">
             <label className="block text-xs font-bold text-slate-500 uppercase">教室モード</label>
             <div className="grid grid-cols-1 gap-2">
                <button 
                    onClick={() => setLayoutConfig({...layoutConfig, layoutType: 'grid'})}
                    className={`p-3 rounded-xl border-2 flex items-center gap-3 text-left transition-all ${layoutConfig.layoutType === 'grid' ? 'border-indigo-500 bg-indigo-50 text-indigo-700 font-bold' : 'border-slate-200 hover:border-indigo-300'}`}
                >
                    <LayoutGrid className="w-5 h-5" />
                    <div>
                        <div className="text-sm">通常教室 (グリッド)</div>
                        <div className="text-[10px] opacity-70">自由な行×列の設定が可能</div>
                    </div>
                </button>
                <button 
                    onClick={() => setLayoutConfig({...layoutConfig, layoutType: 'tech'})}
                    className={`p-3 rounded-xl border-2 flex items-center gap-3 text-left transition-all ${layoutConfig.layoutType === 'tech' ? 'border-indigo-500 bg-indigo-50 text-indigo-700 font-bold' : 'border-slate-200 hover:border-indigo-300'}`}
                >
                    <Monitor className="w-5 h-5" />
                    <div>
                        <div className="text-sm">技術室・PC室</div>
                        <div className="text-[10px] opacity-70">4人班×8グループ (32席)</div>
                    </div>
                </button>
                {/* Science mode removed as requested */}
             </div>
          </div>

          {layoutConfig.layoutType === 'grid' && (
            <div className="space-y-4 animate-slide-up">
                <label className="block text-xs font-bold text-slate-500 uppercase">グリッドサイズ</label>
                <div className="flex gap-4">
                    <div className="flex-1">
                    <label className="block text-[10px] font-bold text-slate-400 mb-1">横 (列)</label>
                    <input 
                        type="number" min="1" max="12"
                        value={layoutConfig.columns}
                        onChange={e => setLayoutConfig({...layoutConfig, columns: parseInt(e.target.value) || 1})}
                        className="w-full p-2 border border-slate-300 rounded-lg text-center font-bold"
                    />
                    </div>
                    <div className="flex-1">
                    <label className="block text-[10px] font-bold text-slate-400 mb-1">縦 (行)</label>
                    <input 
                        type="number" min="1" max="12"
                        value={layoutConfig.rows}
                        onChange={e => setLayoutConfig({...layoutConfig, rows: parseInt(e.target.value) || 1})}
                        className="w-full p-2 border border-slate-300 rounded-lg text-center font-bold"
                    />
                    </div>
                </div>
            </div>
          )}

          <hr className="my-6 border-slate-100" />
          
          <div className="space-y-2">
            <h3 className="font-bold text-slate-700 mb-2">未配置の生徒</h3>
            <div className="max-h-48 overflow-y-auto space-y-1">
              {currentClass.students
                .filter(s => !assignments.some(a => a.studentId === s.id))
                .map(s => (
                  <div key={s.id} className="text-xs p-2 bg-slate-50 rounded border border-slate-100 text-slate-600 flex items-center gap-2">
                     <span className={`w-1.5 h-1.5 rounded-full ${s.gender === Gender.Female ? 'bg-pink-400' : 'bg-blue-400'}`} />
                     {s.name}
                  </div>
                ))}
            </div>
          </div>
        </div>

        {/* Right Side: History Panel */}
        <div 
          onClick={(e) => e.stopPropagation()}
          className={`
            absolute top-0 right-0 bottom-0 z-30
            w-80 bg-slate-50 border-l border-slate-200 p-6 overflow-y-auto transition-all duration-300 shadow-2xl
            ${showHistory ? 'translate-x-0' : 'translate-x-full opacity-0'}
        `}>
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-slate-800 text-lg flex items-center gap-2">
                <History className="w-5 h-5 text-orange-500"/>
                履歴
            </h3>
            <button onClick={() => setShowHistory(false)} className="p-1 hover:bg-slate-200 rounded-full"><ArrowLeft className="w-5 h-5 text-slate-400 rotate-180"/></button>
          </div>

          <div className="space-y-4">
              {history.length === 0 ? (
                  <p className="text-sm text-slate-400 text-center py-10">履歴がありません</p>
              ) : (
                  history.map(plan => (
                      <div key={plan.id} className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 hover:border-orange-300 transition-all group">
                          <h4 className="font-bold text-slate-700 text-sm mb-1">{plan.name}</h4>
                          <div className="flex items-center gap-2 text-[10px] text-slate-400 mb-3">
                              <span className="bg-slate-100 px-1.5 py-0.5 rounded">{plan.layout.layoutType}</span>
                              <span>{new Date(plan.createdAt).toLocaleString()}</span>
                          </div>
                          <div className="flex gap-2">
                              <button 
                                onClick={() => loadHistory(plan)}
                                className="flex-1 py-1.5 bg-orange-50 text-orange-600 text-xs font-bold rounded hover:bg-orange-100 transition-colors"
                              >
                                  復元する
                              </button>
                              <button 
                                onClick={() => { if(confirm('削除しますか？')) onDeleteHistory(plan.id); }}
                                className="px-3 py-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded transition-colors"
                              >
                                  削除
                              </button>
                          </div>
                      </div>
                  ))
              )}
          </div>
        </div>

        {/* Main Stage */}
        <div className="flex-1 overflow-auto p-8 bg-slate-100/50 flex flex-col items-center relative">
          
          {/* CAPTURE AREA WRAPPER: Now includes Date, Blackboard and Grid */}
          <div ref={seatingAreaRef} className="bg-slate-50 p-8 rounded-3xl flex flex-col items-center w-fit min-w-[300px]">
            
             {/* Header for Capture (Class Name & Date) */}
             <div className="mb-6 text-center w-full border-b-2 border-slate-300 pb-2 flex justify-between items-end">
                <h2 className="text-2xl font-black text-slate-800 tracking-tight">{currentClass.name} 席次表</h2>
                <div className="text-right">
                    <p className="text-xs text-slate-500 font-bold">作成日・更新日</p>
                    <p className="text-sm font-bold text-slate-700">{todayStr}</p>
                </div>
             </div>

             {/* Japanese Blackboard */}
             <div className="w-full max-w-lg h-12 bg-[#064e3b] rounded-sm mb-10 shadow-sm border-4 border-[#78350f] flex items-center justify-center relative">
                <div className="absolute bottom-0 w-full h-1 bg-white/10" />
                <span className="text-white font-serif font-bold tracking-[0.5em] text-lg opacity-90">黒 板</span>
             </div>

             {/* Grid */}
             <div className="p-4 bg-white/50 rounded-xl border border-slate-200">
                {renderSeatingGrid()}
             </div>
          </div>

          {/* Swap Instruction Overlay */}
          {swapSourceIndex !== null && (
             <div className="fixed bottom-10 left-1/2 -translate-x-1/2 bg-indigo-900/90 text-white px-6 py-3 rounded-full shadow-2xl backdrop-blur flex items-center gap-3 animate-slide-up z-40">
                <RotateCcw className="w-5 h-5 animate-spin-slow" />
                <span className="font-bold text-sm">入れ替え先の席を選択してください</span>
                <button onClick={() => setSwapSourceIndex(null)} className="ml-2 bg-white/20 hover:bg-white/30 px-2 py-0.5 rounded text-xs">キャンセル</button>
             </div>
          )}
        </div>
      </div>
    </div>
  );
};