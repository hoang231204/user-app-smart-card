export interface Student {
  id: string;
  code: string;
  name: string;
  dateOfBirth: string;
  email: string;
  phone: string;
  hometown: string;
  permanentAddress: string;
  fatherName: string;
  fatherPhone: string;
  motherName: string;
  motherPhone: string;
  faculty: string;
  major: string;
  className: string;
  photoBase64: string | null;
  status: string;
}

export interface StudentCard {
  id: string;
  number: string;
  status: string;
  issuedAt: string;
  isCurrent: boolean;
  pinBlocked?: boolean;
  pinAttemptsRemaining?: number;
  mustChangePin?: boolean;
  profileSyncStatus?: string;
  lastCounter?: number;
}

export interface Wallet {
  id: string;
  balance: string;
  status: string;
}

export interface Transaction {
  id: string;
  type: 'TOP_UP' | 'PAYMENT' | string;
  amount: string;
  description: string;
  status: string;
  createdAt: string;
}

export interface StudentDashboardData {
  student: Student;
  wallet: Wallet;
  cards: StudentCard[];
  transactions: Transaction[];
  detailsUnlocked: boolean;
}

export interface UnlockedStudentProfile {
  fullName?: string;
  dateOfBirth?: string;
  email?: string;
  phone?: string;
  hometown?: string;
  permanentAddress?: string;
  fatherName?: string;
  fatherPhone?: string;
  motherName?: string;
  motherPhone?: string;
  faculty?: string;
  major?: string;
  className?: string;
  photoBase64?: string | null;
  status?: string;
  [key: string]: unknown;
}

export interface StudentCardProfile {
  studentCode?: string;
  fullName?: string;
  email?: string;
  faculty?: string;
  major?: string;
  className?: string;
  academicYear?: string;
}

export type AttendanceCheckInStatus = 'ON_TIME' | 'LATE' | 'ABSENT' | 'EXCUSED';
export type AttendanceCheckOutStatus =
  | 'CHECKED_OUT'
  | 'LEFT_EARLY'
  | 'NOT_CHECKED_OUT'
  | 'EXCUSED';

export interface StudentAttendanceRecord {
  id: number;
  classroomId: number;
  sessionId: number | null;
  studentCode: string;
  fullName: string;
  className: string | null;
  cardNumber: string | null;
  checkInTime: string | null;
  checkInStatus: AttendanceCheckInStatus;
  lateMinutes: number;
  checkInCounter: number | null;
  checkOutTime: string | null;
  checkOutStatus: AttendanceCheckOutStatus;
  checkOutCounter: number | null;
  completed: boolean;
  classroom: {
    id: number;
    name: string;
    classroomStatus?: 'ACTIVE' | 'LOCKED';
    sessionStatus?: 'ACTIVE' | 'LOCKED';
    totalSessions?: number;
    maxExcusedAbsences?: number;
    usedExcusedAbsences?: number;
    checkInEarlyMinutes?: number;
    lateGraceMinutes?: number;
    checkOutEarlyMinutes?: number;
    checkOutLateMinutes?: number;
    enforceTimeWindow?: boolean;
    room: string;
    date: string;
    startTime: string;
    endTime: string;
    sessionTitle?: string;
  } | null;
}
