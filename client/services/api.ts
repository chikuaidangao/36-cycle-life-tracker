const API_BASE = process.env.EXPO_PUBLIC_BACKEND_BASE_URL || 'http://localhost:9091';

interface CycleInfo {
  cycle: number;
  start: string;
  end: string;
}

interface YearlyGoal {
  id: number;
  year: number;
  goal_content: string;
}

interface CycleGoal {
  id: number;
  year: number;
  cycle_number: number;
  goal_content: string;
  is_completed: boolean;
  completed_at: string | null;
}

interface DailyRecord {
  id: number;
  year: number;
  cycle_number: number;
  record_date: string;
  content: string;
  mood: 'happy' | 'calm' | 'sad' | 'anxious' | 'neutral';
}

interface Stats {
  cycleGoals: {
    total: number;
    completed: number;
    rate: number;
  };
  records: {
    total: number;
    cyclesWithRecords: number;
  };
  currentCycle: number;
  currentCycleRecordCount: number;
}

// 获取当前周期信息
export async function getCurrentCycleInfo(year: number): Promise<CycleInfo> {
  const response = await fetch(`${API_BASE}/api/v1/current-cycle/${year}`);
  if (!response.ok) throw new Error('Failed to fetch current cycle');
  return response.json();
}

// 年度目标API
export async function getYearlyGoal(year: number): Promise<YearlyGoal | null> {
  const response = await fetch(`${API_BASE}/api/v1/yearly-goal/${year}`);
  if (!response.ok) throw new Error('Failed to fetch yearly goal');
  return response.json();
}

export async function saveYearlyGoal(year: number, goalContent: string): Promise<YearlyGoal> {
  const response = await fetch(`${API_BASE}/api/v1/yearly-goal`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ year, goal_content: goalContent }),
  });
  if (!response.ok) throw new Error('Failed to save yearly goal');
  return response.json();
}

// 周期目标API
export async function getCycleGoals(year: number): Promise<CycleGoal[]> {
  const response = await fetch(`${API_BASE}/api/v1/cycle-goals/${year}`);
  if (!response.ok) throw new Error('Failed to fetch cycle goals');
  return response.json();
}

export async function getCycleGoal(year: number, cycle: number): Promise<CycleGoal | null> {
  const response = await fetch(`${API_BASE}/api/v1/cycle-goal/${year}/${cycle}`);
  if (!response.ok) throw new Error('Failed to fetch cycle goal');
  return response.json();
}

export async function saveCycleGoal(
  year: number,
  cycleNumber: number,
  goalContent: string,
  isCompleted?: boolean
): Promise<CycleGoal> {
  const response = await fetch(`${API_BASE}/api/v1/cycle-goal`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ year, cycle_number: cycleNumber, goal_content: goalContent, is_completed: isCompleted }),
  });
  if (!response.ok) throw new Error('Failed to save cycle goal');
  return response.json();
}

export async function toggleCycleGoal(year: number, cycle: number): Promise<CycleGoal> {
  const response = await fetch(`${API_BASE}/api/v1/cycle-goal/toggle/${year}/${cycle}`, {
    method: 'PUT',
  });
  if (!response.ok) throw new Error('Failed to toggle cycle goal');
  return response.json();
}

// 每日记录API
export async function getDailyRecords(year: number, cycle?: number): Promise<DailyRecord[]> {
  let url = `${API_BASE}/api/v1/daily-records/${year}`;
  if (cycle) url += `?cycle=${cycle}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error('Failed to fetch daily records');
  return response.json();
}

export async function getDailyRecord(date: string): Promise<DailyRecord | null> {
  const response = await fetch(`${API_BASE}/api/v1/daily-record/${date}`);
  if (!response.ok) throw new Error('Failed to fetch daily record');
  return response.json();
}

export async function saveDailyRecord(
  year: number,
  recordDate: string,
  content: string,
  mood: string
): Promise<DailyRecord> {
  const response = await fetch(`${API_BASE}/api/v1/daily-record`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ year, record_date: recordDate, content, mood }),
  });
  if (!response.ok) throw new Error('Failed to save daily record');
  return response.json();
}

// 统计API
export async function getStats(year: number): Promise<Stats> {
  const response = await fetch(`${API_BASE}/api/v1/stats/${year}`);
  if (!response.ok) throw new Error('Failed to fetch stats');
  return response.json();
}

// 工具函数
export function getCurrentYear(): number {
  return new Date().getFullYear();
}

export function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayString(): string {
  return formatDate(new Date());
}

export function getDaysUntilCycleEnd(currentCycle: number, year: number): number {
  const now = new Date();
  const startOfYear = new Date(year, 0, 1);
  const dayOfYear = Math.floor((now.getTime() - startOfYear.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  const cycleEndDay = currentCycle * 10;
  return Math.max(0, cycleEndDay - dayOfYear);
}

export const MOOD_OPTIONS = [
  { value: 'happy', label: '开心', color: '#10B981' },
  { value: 'calm', label: '平静', color: '#6366F1' },
  { value: 'neutral', label: '一般', color: '#6B7280' },
  { value: 'anxious', label: '焦虑', color: '#F59E0B' },
  { value: 'sad', label: '难过', color: '#EF4444' },
];
