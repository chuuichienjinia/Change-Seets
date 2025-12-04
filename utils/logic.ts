import { Student, SeatAssignment, LayoutConfig } from '../types';

export const shuffle = <T>(array: T[]): T[] => {
  const newArr = [...array];
  for (let i = newArr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArr[i], newArr[j]] = [newArr[j], newArr[i]];
  }
  return newArr;
};

export const generateLayout = (config: LayoutConfig): SeatAssignment[] => {
  let totalSeats = config.rows * config.columns;

  // 技術室モード: 8班 × 4席 = 32席固定
  if (config.layoutType === 'tech') {
    totalSeats = 32;
  }

  return Array.from({ length: totalSeats }, (_, i) => ({
    seatIndex: i,
    studentId: null,
    isLeader: false,
    isLocked: false,
    isVoid: false,
  }));
};

// 2つの席の生徒を入れ替える
export const swapSeats = (assignments: SeatAssignment[], indexA: number, indexB: number): SeatAssignment[] => {
  const newAssignments = [...assignments];
  const seatA = newAssignments.find(a => a.seatIndex === indexA);
  const seatB = newAssignments.find(a => a.seatIndex === indexB);

  if (!seatA || !seatB) return assignments;

  // 生徒IDと固定状態、メモなどを入れ替え（席自体の属性であるisVoidは入れ替えないのが一般的だが、
  // ここでは生徒の移動が目的なので studentId と lock状態、leader状態を交換）
  const tempStudentId = seatA.studentId;
  const tempIsLocked = seatA.isLocked;
  const tempIsLeader = seatA.isLeader;

  seatA.studentId = seatB.studentId;
  seatA.isLocked = seatB.isLocked;
  seatA.isLeader = seatB.isLeader;

  seatB.studentId = tempStudentId;
  seatB.isLocked = tempIsLocked;
  seatB.isLeader = tempIsLeader;

  return newAssignments;
};

export const autoAssignSeats = (
  currentAssignments: SeatAssignment[],
  students: Student[],
  layout: LayoutConfig
): SeatAssignment[] => {
  // 1. 固定席と無効席を特定
  const lockedAssignments = currentAssignments.filter(a => a.isLocked && !a.isVoid);
  
  // 固定されている生徒IDリスト
  const lockedStudentIds = new Set(
    lockedAssignments.map(a => a.studentId).filter((id): id is string => id !== null)
  );

  // 2. 配置可能な席のインデックスを取得（固定・無効以外）
  // 技術室などの特殊レイアウトでも seatIndex は 0 から始まる連番なのでロジックは共通
  const availableSeatIndices = currentAssignments
    .filter(a => !a.isLocked && !a.isVoid)
    .map(a => a.seatIndex);

  // 3. 配置すべき生徒リスト（固定されていない生徒）
  let availableStudents = students.filter(s => !lockedStudentIds.has(s.id));
  
  // --- 配慮事項ロジック (簡易版) ---
  const priorityStudents = availableStudents.filter(s => 
    s.notes && (s.notes.includes('視力') || s.notes.includes('前') || s.notes.includes('目が悪い'))
  );
  const normalStudents = availableStudents.filter(s => !priorityStudents.includes(s));

  const newAssignments = currentAssignments.map(a => ({...a}));

  // 利用可能な席を前方からソート
  availableSeatIndices.sort((a, b) => a - b);

  // 配慮が必要な生徒を先に割り当て
  const shuffledPriority = shuffle(priorityStudents);
  const shuffledNormal = shuffle(normalStudents);
  
  const allocationList = [...shuffledPriority, ...shuffledNormal];

  availableSeatIndices.forEach((seatIndex, i) => {
    const targetIndex = newAssignments.findIndex(a => a.seatIndex === seatIndex);
    if (targetIndex !== -1) {
        if (i < allocationList.length) {
            newAssignments[targetIndex].studentId = allocationList[i].id;
        } else {
            newAssignments[targetIndex].studentId = null;
        }
    }
  });

  return newAssignments;
};
