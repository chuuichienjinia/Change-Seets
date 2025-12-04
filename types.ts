export enum Gender {
  Male = 'MALE',
  Female = 'FEMALE',
  Other = 'OTHER'
}

export interface Student {
  id: string;
  number: number;
  name: string;
  gender: Gender;
  notes?: string;
}

export interface ClassGroup {
  id: string;
  name: string;
  grade: number;
  classNumber: number;
  students: Student[];
  updatedAt: number;
}

export interface SeatAssignment {
  seatIndex: number;
  studentId: string | null;
  isLeader: boolean;
  isLocked: boolean;
  isVoid?: boolean;
}

export interface LayoutConfig {
  rows: number;
  columns: number;
  blackboardPos: 'top' | 'bottom' | 'left' | 'right';
  layoutType: 'grid' | 'science' | 'tech';
}

export interface SeatingPlan {
  id: string;
  classId: string;
  name: string;
  layout: LayoutConfig;
  assignments: SeatAssignment[];
  createdAt: number;
}

export interface UserProfile {
  name: string;
  schoolType: 'elementary' | 'junior' | 'high' | 'other';
  schoolName: string;
  isConfigured: boolean;
}
