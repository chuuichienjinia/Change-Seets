import { Student, SeatAssignment, LayoutConfig } from '../types';

// 配列をシャッフル（フィッシャー–イェーツ）
export const shuffle = <T>(array: T[]): T[] => {
  const newArr = [...array];
  for (let i = newArr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArr[i], newArr[j]] = [newArr[j], newArr[i]];
  }
  return newArr;
};

// 新しいレイアウト生成
export const generateLayout = (config: LayoutConfig): SeatAssignment[] => {
  const totalSeats = config.rows * config.columns;
  return Array.from({ length: totalSeats }, (_, i) => ({
    seatIndex: i,
    studentId: null,
    isLeader: false,
    isLocked: false,
    isVoid: false,
  }));
};

// 席替え実行ロジック
export const autoAssignSeats = (
  currentAssignments: SeatAssignment[],
  students: Student[],
  layout: LayoutConfig
): SeatAssignment[] => {
  // 1. 固定席と無効席を特定
  const lockedAssignments = currentAssignments.filter(a => a.isLocked && !a.isVoid);
  const voidAssignments = currentAssignments.filter(a => a.isVoid);
  
  // 固定されている生徒IDリスト
  const lockedStudentIds = new Set(
    lockedAssignments.map(a => a.studentId).filter((id): id is string => id !== null)
  );

  // 2. 配置可能な席のインデックスを取得（固定・無効以外）
  const availableSeatIndices = currentAssignments
    .filter(a => !a.isLocked && !a.isVoid)
    .map(a => a.seatIndex);

  // 3. 配置すべき生徒リスト（固定されていない生徒）
  let availableStudents = students.filter(s => !lockedStudentIds.has(s.id));
  
  // --- 配慮事項ロジック (簡易版) ---
  // "視力" "前" などのメモがある生徒を優先的に前方の空き席に割り当てる
  const priorityStudents = availableStudents.filter(s => 
    s.notes && (s.notes.includes('視力') || s.notes.includes('前') || s.notes.includes('目が悪い'))
  );
  const normalStudents = availableStudents.filter(s => !priorityStudents.includes(s));

  // 結果の初期化（元の配列をコピー）
  const newAssignments = [...currentAssignments];

  // 利用可能な席を前方からソート（視力配慮のため）
  // ※教室前方 = seatIndexが小さい（blackboardPosによるがデフォルトtop想定）
  // 実際には blackboardPos に応じてインデックスの優先順位を変えるべきだが、今回は単純な昇順
  availableSeatIndices.sort((a, b) => a - b);

  // 配慮が必要な生徒を先に割り当て
  const shuffledPriority = shuffle(priorityStudents);
  const shuffledNormal = shuffle(normalStudents);
  
  // 全体の配置リスト
  const allocationList = [...shuffledPriority, ...shuffledNormal];

  // 4. 割り当て実行
  availableSeatIndices.forEach((seatIndex, i) => {
    if (i < allocationList.length) {
      // 割り当てる
      const targetIndex = newAssignments.findIndex(a => a.seatIndex === seatIndex);
      if (targetIndex !== -1) {
        newAssignments[targetIndex] = {
          ...newAssignments[targetIndex],
          studentId: allocationList[i].id
        };
      }
    } else {
      // 生徒数より席が多い場合、空席にする
      const targetIndex = newAssignments.findIndex(a => a.seatIndex === seatIndex);
      if (targetIndex !== -1) {
        newAssignments[targetIndex] = {
          ...newAssignments[targetIndex],
          studentId: null
        };
      }
    }
  });

  return newAssignments;
};