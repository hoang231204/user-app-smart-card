export interface Student {
  id: string;
  code: string;
  name: string;
  email: string;
  faculty: string;
  major: string;
  className: string;
  status: string;
}

export interface StudentCard {
  id: string;
  number: string;
  status: string;
  issuedAt: string;
  isCurrent: boolean;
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
}

export interface UnlockedStudentProfile {
  fullName?: string;
  email?: string;
  faculty?: string;
  major?: string;
  className?: string;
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
