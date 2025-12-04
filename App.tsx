import React, { useState, useEffect } from 'react';
import { ClassManager } from './components/ClassManager';
import { SeatingApp } from './components/SeatingApp';
import { ClassGroup, SeatingPlan, UserProfile } from './types';
import { GraduationCap, School, BookOpen } from 'lucide-react';

// Declare html2canvas on window for TypeScript
declare global {
  interface Window {
    html2canvas: any;
  }
}

export default function App() {
  const [classes, setClasses] = useState<ClassGroup[]>([]);
  const [currentClass, setCurrentClass] = useState<ClassGroup | null>(null);
  const [activeTab, setActiveTab] = useState<'classes' | 'seating'>('classes');
  
  // History State
  const [history, setHistory] = useState<SeatingPlan[]>([]);
  
  // User Profile State
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [setupForm, setSetupForm] = useState({
      name: '',
      schoolType: 'junior',
      schoolName: ''
  });

  // Load from LocalStorage
  useEffect(() => {
    try {
      const savedClasses = localStorage.getItem('change_seats_x_classes');
      if (savedClasses) {
        setClasses(JSON.parse(savedClasses));
      }

      const savedProfile = localStorage.getItem('change_seats_x_profile');
      if (savedProfile) {
        setUserProfile(JSON.parse(savedProfile));
      } else {
        // Init empty profile to trigger setup
        setUserProfile({ name: '', schoolType: 'junior', schoolName: '', isConfigured: false });
      }

      const savedHistory = localStorage.getItem('change_seats_x_history');
      if (savedHistory) {
          setHistory(JSON.parse(savedHistory));
      }
    } catch (e) {
      console.error("Failed to load data", e);
    }
  }, []);

  // Save Classes
  useEffect(() => {
    if (classes.length > 0 || localStorage.getItem('change_seats_x_classes')) {
        localStorage.setItem('change_seats_x_classes', JSON.stringify(classes));
    }
  }, [classes]);

  // Save Profile
  useEffect(() => {
    if (userProfile && userProfile.isConfigured) {
        localStorage.setItem('change_seats_x_profile', JSON.stringify(userProfile));
    }
  }, [userProfile]);

  // Save History
  useEffect(() => {
      if (history.length > 0 || localStorage.getItem('change_seats_x_history')) {
          localStorage.setItem('change_seats_x_history', JSON.stringify(history));
      }
  }, [history]);

  const handleUpdateClass = (updatedClass: ClassGroup) => {
    // Force a new array reference for React to detect change deeply
    setClasses(prev => prev.map(c => c.id === updatedClass.id ? { ...updatedClass } : c));
    
    // Also update currentClass if it's the one being edited
    if (currentClass?.id === updatedClass.id) {
        setCurrentClass({ ...updatedClass });
    }
  };

  const handleCreateClass = (newClass: ClassGroup) => {
      setClasses(prev => [...prev, newClass]);
  };

  const handleDeleteClass = (id: string) => {
      setClasses(prev => prev.filter(c => c.id !== id));
      if (currentClass?.id === id) {
          setCurrentClass(null);
          setActiveTab('classes');
      }
  };

  const handleSelectClass = (cls: ClassGroup) => {
      setCurrentClass(cls);
      setActiveTab('seating');
  };

  const handleSaveSeatingPlan = (plan: SeatingPlan) => {
      setHistory(prev => [plan, ...prev]);
  };

  const handleDeleteSeatingPlan = (planId: string) => {
      setHistory(prev => prev.filter(h => h.id !== planId));
  };

  const handleCompleteSetup = () => {
      if (!setupForm.name || !setupForm.schoolName) return;
      setUserProfile({
          name: setupForm.name,
          schoolType: setupForm.schoolType as any,
          schoolName: setupForm.schoolName,
          isConfigured: true
      });
  };

  // --- RENDER: SETUP SCREEN ---
  if (!userProfile || !userProfile.isConfigured) {
      return (
          <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
              <div className="bg-white max-w-lg w-full rounded-3xl shadow-2xl p-8 md:p-12 animate-pop-in">
                  <div className="text-center mb-10">
                      <div className="w-20 h-20 bg-indigo-600 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-indigo-200 rotate-3">
                        <GraduationCap className="w-10 h-10 text-white" />
                      </div>
                      <h1 className="text-3xl font-black text-slate-800 tracking-tight mb-2">Change Seats X</h1>
                      <p className="text-slate-500 font-medium">ようこそ！セットアップを始めましょう</p>
                  </div>

                  <div className="space-y-6">
                      <div>
                          <label className="block text-sm font-bold text-slate-700 mb-2">先生のお名前</label>
                          <input 
                            type="text" 
                            value={setupForm.name}
                            onChange={e => setSetupForm({...setupForm, name: e.target.value})}
                            placeholder="例: 山田"
                            className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-xl focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 transition-all outline-none font-bold"
                          />
                      </div>

                      <div>
                          <label className="block text-sm font-bold text-slate-700 mb-2">学校の種類</label>
                          <div className="grid grid-cols-3 gap-3">
                              {[
                                  { id: 'elementary', label: '小学校', icon: BookOpen },
                                  { id: 'junior', label: '中学校', icon: School },
                                  { id: 'high', label: '高校', icon: GraduationCap }
                              ].map((type) => (
                                  <button
                                    key={type.id}
                                    onClick={() => setSetupForm({...setupForm, schoolType: type.id as any})}
                                    className={`p-3 rounded-xl border-2 flex flex-col items-center gap-2 transition-all ${
                                        setupForm.schoolType === type.id 
                                        ? 'border-indigo-500 bg-indigo-50 text-indigo-700 font-bold shadow-md' 
                                        : 'border-slate-100 text-slate-500 hover:bg-slate-50'
                                    }`}
                                  >
                                      <type.icon className="w-5 h-5" />
                                      <span className="text-xs">{type.label}</span>
                                  </button>
                              ))}
                          </div>
                      </div>

                      <div>
                          <label className="block text-sm font-bold text-slate-700 mb-2">学校名</label>
                          <input 
                            type="text" 
                            value={setupForm.schoolName}
                            onChange={e => setSetupForm({...setupForm, schoolName: e.target.value})}
                            placeholder="例: ○○第一中学校"
                            className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-xl focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 transition-all outline-none font-bold"
                          />
                      </div>

                      <button 
                        onClick={handleCompleteSetup}
                        disabled={!setupForm.name || !setupForm.schoolName}
                        className="w-full py-4 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 font-bold shadow-xl shadow-indigo-200 hover:-translate-y-1 transition-all disabled:opacity-50 disabled:cursor-not-allowed mt-4"
                      >
                        はじめる
                      </button>
                  </div>
              </div>
          </div>
      );
  }

  // --- RENDER: MAIN APP ---
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans overflow-hidden">
      {/* Container for Classes View with transition */}
      <div 
        className={`absolute inset-0 transition-all duration-300 ease-out transform ${
            activeTab === 'classes' 
            ? 'opacity-100 translate-x-0 overflow-y-auto' 
            : 'opacity-0 -translate-x-10 pointer-events-none'
        }`}
      >
        <ClassManager 
            classes={classes}
            userProfile={userProfile}
            onSelectClass={handleSelectClass}
            onCreateClass={handleCreateClass}
            onUpdateClass={handleUpdateClass}
            onDeleteClass={handleDeleteClass}
        />
      </div>

      {/* Container for Seating View with transition */}
      <div 
        className={`absolute inset-0 transition-all duration-300 ease-out transform ${
            activeTab === 'seating' 
            ? 'opacity-100 translate-x-0 z-10' 
            : 'opacity-0 translate-x-10 pointer-events-none'
        }`}
      >
        {currentClass && (
            <SeatingApp 
                currentClass={currentClass}
                onBack={() => setActiveTab('classes')}
                onSave={handleSaveSeatingPlan}
                history={history.filter(h => h.classId === currentClass.id)}
                onDeleteHistory={handleDeleteSeatingPlan}
            />
        )}
      </div>
    </div>
  );
}