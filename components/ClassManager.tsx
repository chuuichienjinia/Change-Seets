import React, { useState, useEffect } from 'react';
import { ClassGroup, Student, Gender } from '../types';
import { Users, Plus, Trash2, Edit2, ChevronRight, Save, X, User, ArrowRight, ArrowLeft } from 'lucide-react';

interface Props {
  classes: ClassGroup[];
  userProfile: any;
  onSelectClass: (cls: ClassGroup) => void;
  onCreateClass: (cls: ClassGroup) => void;
  onUpdateClass: (cls: ClassGroup) => void;
  onDeleteClass: (id: string) => void;
}

export const ClassManager: React.FC<Props> = ({ 
  classes, userProfile, onSelectClass, onCreateClass, onUpdateClass, onDeleteClass 
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editStep, setEditStep] = useState<1 | 2>(1); // 1: Info, 2: Students
  const [editingClass, setEditingClass] = useState<ClassGroup | null>(null);
  
  // Student Edit State
  const [inputMode, setInputMode] = useState<'bulk' | 'single'>('single');
  const [bulkInput, setBulkInput] = useState('');
  const [singleInput, setSingleInput] = useState<{number: string, name: string, gender: Gender, notes: string}>({
    number: '', name: '', gender: Gender.Male, notes: ''
  });
  const [tempStudents, setTempStudents] = useState<Student[]>([]);

  const handleCreateNew = () => {
    const newClass: ClassGroup = {
      id: crypto.randomUUID(),
      name: '',
      grade: 1,
      classNumber: 1,
      students: [],
      updatedAt: Date.now()
    };
    setEditingClass(newClass);
    setTempStudents([]);
    setBulkInput('');
    setEditStep(1);
    setIsEditing(true);
  };

  const handleEdit = (cls: ClassGroup) => {
    setEditingClass({ ...cls });
    setTempStudents([...cls.students]);
    // Generate initial bulk text just in case
    setBulkInput(cls.students.map(s => `${s.number} ${s.name} ${s.gender === Gender.Female ? '(女)' : ''} ${s.notes ? `#${s.notes}` : ''}`).join('\n'));
    setEditStep(1);
    setIsEditing(true);
  };

  // 一括入力パース
  const parseBulkInput = (text: string): Student[] => {
    return text.split('\n').filter(line => line.trim()).map((line, index) => {
      const parts = line.trim().split(/\s+/);
      const number = parseInt(parts[0]) || (index + 1);
      
      let gender = Gender.Male;
      if (line.includes('(女)') || line.includes('F') || line.includes('Woman')) gender = Gender.Female;
      else if (line.includes('(他)') || line.includes('Other')) gender = Gender.Other;

      const noteMatch = line.match(/#(.+)$/);
      const notes = noteMatch ? noteMatch[1].trim() : undefined;

      let name = line
        .replace(/^\d+\s*/, '')
        .replace(/\(.\)/g, '')
        .replace(/#.+$/, '')
        .trim();

      if (!name) name = `生徒${number}`;

      return {
        id: crypto.randomUUID(),
        number,
        name,
        gender,
        notes
      };
    });
  };

  const handleAddSingleStudent = () => {
    if (!singleInput.name) return;
    const newStudent: Student = {
      id: crypto.randomUUID(),
      number: parseInt(singleInput.number) || (tempStudents.length + 1),
      name: singleInput.name,
      gender: singleInput.gender,
      notes: singleInput.notes || undefined
    };
    setTempStudents(prev => [...prev, newStudent].sort((a, b) => a.number - b.number));
    setSingleInput({ number: String(tempStudents.length + 2), name: '', gender: Gender.Male, notes: '' });
  };

  const handleDeleteStudent = (id: string) => {
    setTempStudents(prev => prev.filter(s => s.id !== id));
  };

  const handleBulkUpdate = () => {
    const students = parseBulkInput(bulkInput);
    setTempStudents(students);
    setInputMode('single'); // Switch to view
  };

  const handleSaveClass = () => {
    if (!editingClass || !editingClass.name) return;
    
    const updatedClass = {
      ...editingClass,
      students: tempStudents,
      updatedAt: Date.now()
    };

    if (classes.find(c => c.id === updatedClass.id)) {
      onUpdateClass(updatedClass);
    } else {
      onCreateClass(updatedClass);
    }
    setIsEditing(false);
  };

  // Helper for gender colors
  const getGenderColorClass = (gender: Gender) => {
    switch (gender) {
      case Gender.Female: return 'bg-pink-100 text-pink-600';
      case Gender.Other: return 'bg-gray-100 text-gray-600';
      default: return 'bg-blue-100 text-blue-600';
    }
  };

  // Render Modal
  if (isEditing && editingClass) {
    return (
      <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <div className="bg-white w-full max-w-5xl h-[85vh] rounded-2xl shadow-2xl flex flex-col animate-pop-in overflow-hidden">
          
          {/* Modal Header */}
          <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
            <div>
              <h2 className="text-xl font-bold text-slate-800">
                {editStep === 1 ? 'クラス基本情報' : '生徒名簿の編集'}
              </h2>
              <p className="text-xs text-slate-500">ステップ {editStep} / 2</p>
            </div>
            <button onClick={() => setIsEditing(false)} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
              <X className="w-5 h-5 text-slate-500" />
            </button>
          </div>

          {/* Modal Content */}
          <div className="flex-1 overflow-hidden">
            
            {/* STEP 1: CLASS INFO */}
            {editStep === 1 && (
              <div className="p-8 max-w-xl mx-auto flex flex-col gap-6 animate-slide-up">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">クラス名 <span className="text-red-500">*</span></label>
                  <input 
                    value={editingClass.name}
                    onChange={e => setEditingClass({...editingClass, name: e.target.value})}
                    placeholder="例: 1年A組"
                    className="w-full p-3 border-2 border-slate-200 rounded-xl font-bold focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 outline-none"
                    autoFocus
                  />
                </div>
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">学年</label>
                    <input 
                      type="number" min="1"
                      value={editingClass.grade}
                      onChange={e => setEditingClass({...editingClass, grade: Number(e.target.value)})}
                      className="w-full p-3 border-2 border-slate-200 rounded-xl outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">組</label>
                    <input 
                      type="number" min="1"
                      value={editingClass.classNumber}
                      onChange={e => setEditingClass({...editingClass, classNumber: Number(e.target.value)})}
                      className="w-full p-3 border-2 border-slate-200 rounded-xl outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: STUDENTS */}
            {editStep === 2 && (
              <div className="h-full flex flex-col md:flex-row divide-y md:divide-y-0 md:divide-x divide-slate-100">
                {/* Left: Input Area */}
                <div className="w-full md:w-1/2 p-6 flex flex-col bg-slate-50/30">
                  <div className="flex gap-2 mb-4 p-1 bg-slate-100 rounded-lg self-start">
                    <button 
                      onClick={() => setInputMode('single')}
                      className={`px-3 py-1.5 text-sm font-bold rounded-md transition-all ${inputMode === 'single' ? 'bg-white shadow text-indigo-600' : 'text-slate-500 hover:text-slate-700'}`}
                    >
                      個別入力
                    </button>
                    <button 
                      onClick={() => setInputMode('bulk')}
                      className={`px-3 py-1.5 text-sm font-bold rounded-md transition-all ${inputMode === 'bulk' ? 'bg-white shadow text-indigo-600' : 'text-slate-500 hover:text-slate-700'}`}
                    >
                      一括テキスト入力
                    </button>
                  </div>

                  {inputMode === 'single' ? (
                    <div className="space-y-4 animate-pop-in">
                      <div className="grid grid-cols-4 gap-3">
                        <div className="col-span-1">
                          <label className="text-xs font-bold text-slate-500">番号</label>
                          <input 
                            type="number"
                            value={singleInput.number}
                            onChange={e => setSingleInput({...singleInput, number: e.target.value})}
                            className="w-full p-2 border border-slate-200 rounded-lg"
                          />
                        </div>
                        <div className="col-span-3">
                           <label className="text-xs font-bold text-slate-500">氏名</label>
                          <input 
                            value={singleInput.name}
                            onChange={e => setSingleInput({...singleInput, name: e.target.value})}
                            placeholder="山田 太郎"
                            className="w-full p-2 border border-slate-200 rounded-lg"
                            onKeyDown={e => e.key === 'Enter' && handleAddSingleStudent()}
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-xs font-bold text-slate-500">性別</label>
                          <select 
                            value={singleInput.gender}
                            onChange={e => setSingleInput({...singleInput, gender: e.target.value as Gender})}
                            className="w-full p-2 border border-slate-200 rounded-lg"
                          >
                            <option value={Gender.Male}>男性</option>
                            <option value={Gender.Female}>女性</option>
                            <option value={Gender.Other}>その他</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-xs font-bold text-slate-500">メモ（任意）</label>
                          <input 
                            value={singleInput.notes}
                            onChange={e => setSingleInput({...singleInput, notes: e.target.value})}
                            placeholder="視力悪い, etc."
                            className="w-full p-2 border border-slate-200 rounded-lg"
                            onKeyDown={e => e.key === 'Enter' && handleAddSingleStudent()}
                          />
                        </div>
                      </div>
                      <button 
                        onClick={handleAddSingleStudent}
                        disabled={!singleInput.name}
                        className="w-full py-2 bg-indigo-600 text-white font-bold rounded-lg hover:bg-indigo-700 disabled:opacity-50"
                      >
                        追加する
                      </button>
                    </div>
                  ) : (
                    <div className="flex-1 flex flex-col animate-pop-in">
                      <p className="text-xs text-slate-500 mb-2">「番号 名前 (女) #メモ」の形式で入力してください。</p>
                      <textarea
                        value={bulkInput}
                        onChange={e => setBulkInput(e.target.value)}
                        placeholder={`1 山田太郎\n2 佐藤花子 (女)\n3 鈴木一郎 #視力悪い`}
                        className="flex-1 w-full p-3 border border-slate-200 rounded-lg font-mono text-sm leading-relaxed resize-none focus:ring-2 focus:ring-indigo-100 outline-none"
                      />
                      <button 
                        onClick={handleBulkUpdate}
                        className="mt-3 w-full py-2 bg-slate-800 text-white font-bold rounded-lg hover:bg-slate-900"
                      >
                        リストに反映
                      </button>
                    </div>
                  )}
                </div>

                {/* Right: List View */}
                <div className="w-full md:w-1/2 p-0 flex flex-col bg-white">
                  <div className="p-4 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
                    <span className="font-bold text-slate-700">生徒リスト ({tempStudents.length}名)</span>
                    <button 
                      onClick={() => setTempStudents([])}
                      className="text-xs text-red-500 hover:text-red-600 underline"
                    >
                      全てクリア
                    </button>
                  </div>
                  <div className="flex-1 overflow-y-auto p-4 space-y-2">
                    {tempStudents.length === 0 ? (
                      <div className="text-center py-20 text-slate-400">
                        <Users className="w-12 h-12 mx-auto mb-2 opacity-30" />
                        <p className="text-sm">生徒がまだ登録されていません</p>
                      </div>
                    ) : (
                      tempStudents.map((s) => (
                        <div key={s.id} className="flex items-center gap-3 p-3 rounded-lg border border-slate-100 hover:border-indigo-100 hover:shadow-sm transition-all bg-white group">
                          <span className={`w-8 h-8 flex items-center justify-center rounded-full font-bold text-sm ${getGenderColorClass(s.gender)}`}>
                            {s.number}
                          </span>
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-800">{s.name}</span>
                              {s.gender === Gender.Female && <span className="px-1.5 py-0.5 bg-pink-100 text-pink-600 text-[10px] rounded font-bold">女</span>}
                              {s.gender === Gender.Other && <span className="px-1.5 py-0.5 bg-gray-100 text-gray-600 text-[10px] rounded font-bold">他</span>}
                            </div>
                            {s.notes && <p className="text-xs text-slate-500 mt-0.5">#{s.notes}</p>}
                          </div>
                          <button 
                            onClick={() => handleDeleteStudent(s.id)}
                            className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded transition-colors opacity-0 group-hover:opacity-100"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="p-4 border-t border-slate-100 flex justify-between bg-white">
             {editStep === 2 ? (
               <button 
                onClick={() => setEditStep(1)}
                className="px-6 py-2 text-slate-500 font-bold hover:bg-slate-50 rounded-lg flex items-center gap-2"
               >
                 <ArrowLeft className="w-4 h-4" />
                 戻る
               </button>
             ) : (
               <div /> 
             )}

             {editStep === 1 ? (
               <button 
                onClick={() => { if(editingClass?.name) setEditStep(2); }}
                disabled={!editingClass?.name}
                className="px-6 py-3 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 disabled:opacity-50 flex items-center gap-2"
               >
                 次へ: 生徒登録
                 <ArrowRight className="w-4 h-4" />
               </button>
             ) : (
               <button 
                onClick={handleSaveClass}
                className="px-8 py-3 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all flex items-center gap-2"
               >
                 <Save className="w-5 h-5" />
                 保存して完了
               </button>
             )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-6">
      <header className="flex flex-col md:flex-row md:justify-between md:items-end mb-10 gap-4">
        <div>
          <h1 className="text-4xl font-black text-slate-800 tracking-tight flex items-center gap-3">
             <span className="bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600">
               Change Seats X
             </span>
             <span className="text-sm font-bold text-slate-400 px-2 py-1 bg-slate-100 rounded-md">Ver 2.1</span>
          </h1>
          <p className="text-slate-500 font-medium mt-2 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            {userProfile?.schoolName} {userProfile?.name}先生のクラス管理ボード
          </p>
        </div>
        <button 
          onClick={handleCreateNew}
          className="bg-slate-900 text-white px-6 py-3 rounded-xl font-bold shadow-xl shadow-slate-200 hover:bg-slate-800 hover:-translate-y-1 transition-all flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          新規クラス作成
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {classes.map(cls => (
          <div key={cls.id} className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 hover:shadow-xl hover:border-indigo-100 transition-all group relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-bl-full -mr-10 -mt-10 transition-transform group-hover:scale-110" />
            
            <div className="relative flex justify-between items-start mb-4">
              <div className="w-14 h-14 bg-white border-2 border-slate-100 text-slate-700 rounded-2xl flex flex-col items-center justify-center font-black shadow-sm group-hover:border-indigo-200 group-hover:text-indigo-600 transition-colors">
                <span className="text-xs text-slate-400 font-medium leading-none mb-0.5">Grade</span>
                <span className="text-xl leading-none">{cls.grade}-{cls.classNumber}</span>
              </div>
              <div className="flex gap-1">
                <button 
                  onClick={(e) => { e.stopPropagation(); handleEdit(cls); }}
                  className="p-2 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-indigo-600 transition-colors"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button 
                  onClick={(e) => { 
                    e.stopPropagation();
                    if(confirm('本当に削除しますか？')) onDeleteClass(cls.id); 
                  }}
                  className="p-2 hover:bg-red-50 rounded-lg text-slate-400 hover:text-red-500 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
            
            <h3 className="relative text-2xl font-bold text-slate-800 mb-2 truncate">{cls.name}</h3>
            <p className="relative text-slate-500 text-sm mb-6 flex items-center gap-1.5 font-medium">
              <User className="w-4 h-4" />
              生徒数: {cls.students.length}名
            </p>

            <button 
              onClick={() => onSelectClass(cls)}
              className="relative w-full py-3.5 bg-slate-50 text-slate-700 font-bold rounded-xl hover:bg-indigo-600 hover:text-white transition-all flex items-center justify-center gap-2 group-hover:shadow-md overflow-hidden"
            >
              <span className="relative z-10 flex items-center gap-2">
                席替えを始める
                <ChevronRight className="w-4 h-4" />
              </span>
            </button>
          </div>
        ))}

        {classes.length === 0 && (
          <div onClick={handleCreateNew} className="col-span-full py-24 text-center text-slate-400 border-2 border-dashed border-slate-200 rounded-3xl cursor-pointer hover:border-indigo-300 hover:bg-indigo-50/30 transition-all">
            <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
               <Plus className="w-8 h-8 text-slate-400" />
            </div>
            <p className="font-bold text-lg">クラスがまだありません</p>
            <p className="text-sm mt-2">ここをクリックして最初のクラスを作成しましょう</p>
          </div>
        )}
      </div>
    </div>
  );
};