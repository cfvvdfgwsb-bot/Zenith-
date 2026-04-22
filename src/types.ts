import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export type ShiftType = 'morning' | 'afternoon' | 'night' | 'split';

export interface ShiftConfig {
  type: ShiftType;
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
  color: string;
}

export interface UserShift {
  id: string;
  date: string; // ISO date string
  type: ShiftType;
  startTime: string;
  endTime: string;
}

export interface Task {
  id: string;
  title: string;
  duration: number | null; // minutes, null for undefined
  isCompleted: boolean;
  date?: string; // Assigned date
  startTime?: string; // HH:mm if time-blocked
}

export interface Habit {
  id: string;
  name: string;
  completedDates: string[]; // List of ISO date strings
  streak: number;
}

export interface FinancialRecord {
  id: string;
  amount: number;
  type: 'income' | 'expense';
  category: string;
  date: string;
  isRecurring?: boolean;
  frequency?: 'daily' | 'weekly' | 'monthly' | 'yearly';
}

export interface Goal {
  id: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  unit: string; // e.g. "%", "pags", "km"
  icon?: string;
}

export interface NoFatRecord {
  lastRelapseDate: string; // ISO date string
  relapses: { date: string; note: string }[];
}

export interface AppState {
  shiftConfigs: ShiftConfig[];
  userShifts: UserShift[];
  tasks: Task[];
  habits: Habit[];
  finances: FinancialRecord[];
  goals: Goal[];
  nofat: NoFatRecord;
  budgets: { [category: string]: number };
  settings: {
    hourlyRate: number;
    monthlySavingsGoal: number;
    notificationsEnabled: boolean;
    notifyTasks: boolean;
    notifyHabits: boolean;
    notifyFinances: boolean;
  };
}

export const INITIAL_STATE: AppState = {
  shiftConfigs: [
    { type: 'morning', startTime: '08:00', endTime: '16:00', color: '#60a5fa' },
    { type: 'afternoon', startTime: '16:00', endTime: '00:00', color: '#fb923c' },
    { type: 'night', startTime: '00:00', endTime: '08:00', color: '#818cf8' },
    { type: 'split', startTime: '08:00', endTime: '18:00', color: '#2dd4bf' },
  ],
  userShifts: [],
  tasks: [],
  habits: [],
  finances: [],
  goals: [],
  nofat: {
    lastRelapseDate: new Date().toISOString(),
    relapses: [],
  },
  budgets: {},
  settings: {
    hourlyRate: 15,
    monthlySavingsGoal: 500,
    notificationsEnabled: true,
    notifyTasks: true,
    notifyHabits: true,
    notifyFinances: true,
  },
};
