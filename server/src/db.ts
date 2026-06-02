import { getSupabaseClient } from './storage/database/supabase-client';

const client = getSupabaseClient();

// 计算当前周期的辅助函数
export function getCurrentCycle(year: number): number {
  const now = new Date();
  const startOfYear = new Date(year, 0, 1);
  const dayOfYear = Math.floor((now.getTime() - startOfYear.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  return Math.min(Math.ceil(dayOfYear / 10), 36);
}

export function getCycleDateRange(year: number, cycle: number): { start: string; end: string } {
  const startDay = (cycle - 1) * 10 + 1;
  const endDay = cycle === 36 ? 365 : cycle * 10;
  const startDate = new Date(year, 0, startDay);
  const endDate = new Date(year, 0, endDay);
  
  const formatDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  
  return { start: formatDate(startDate), end: formatDate(endDate) };
}

export function dateToCycle(date: Date): number {
  const startOfYear = new Date(date.getFullYear(), 0, 1);
  const dayOfYear = Math.floor((date.getTime() - startOfYear.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  return Math.min(Math.ceil(dayOfYear / 10), 36);
}

// 年度目标API
export async function getYearlyGoal(year: number) {
  const { data, error } = await client.from('yearly_goals').select('*').eq('year', year).maybeSingle();
  if (error) throw new Error(`查询失败: ${error.message}`);
  return data ? {
    id: data.id,
    year: data.year,
    goal_content: data.goal_content,
  } : null;
}

export async function createOrUpdateYearlyGoal(year: number, goalContent: string) {
  const { data, error } = await client.from('yearly_goals').upsert(
    { year, goal_content: goalContent },
    { onConflict: 'year' }
  ).select().single();
  if (error) throw new Error(`Upsert失败: ${error.message}`);
  return {
    id: data.id,
    year: data.year,
    goal_content: data.goal_content,
  };
}

// 周期目标API
export async function getCycleGoals(year: number) {
  const { data, error } = await client.from('cycle_goals').select('*').eq('year', year).order('cycle_number');
  if (error) throw new Error(`查询失败: ${error.message}`);
  return data.map(d => ({
    id: d.id,
    year: d.year,
    cycle_number: d.cycle_number,
    goal_content: d.goal_content,
    is_completed: d.is_completed || false,
    completed_at: d.completed_at,
  }));
}

export async function getCycleGoal(year: number, cycleNumber: number) {
  const { data, error } = await client.from('cycle_goals').select('*').eq('year', year).eq('cycle_number', cycleNumber).maybeSingle();
  if (error) throw new Error(`查询失败: ${error.message}`);
  if (!data) return null;
  return {
    id: data.id,
    year: data.year,
    cycle_number: data.cycle_number,
    goal_content: data.goal_content,
    is_completed: data.is_completed || false,
    completed_at: data.completed_at,
  };
}

export async function createOrUpdateCycleGoal(
  year: number,
  cycleNumber: number,
  goalContent: string,
  isCompleted?: boolean
) {
  const { data, error } = await client.from('cycle_goals').upsert(
    { year, cycle_number: cycleNumber, goal_content: goalContent, is_completed: isCompleted || false },
    { onConflict: 'year,cycle_number' }
  ).select().single();
  if (error) throw new Error(`Upsert失败: ${error.message}`);
  return {
    id: data.id,
    year: data.year,
    cycle_number: data.cycle_number,
    goal_content: data.goal_content,
    is_completed: data.is_completed || false,
    completed_at: data.completed_at,
  };
}

export async function toggleCycleGoalComplete(year: number, cycleNumber: number) {
  const existing = await getCycleGoal(year, cycleNumber);
  if (!existing) return null;
  
  const newCompleted = !existing.is_completed;
  const { data, error } = await client.from('cycle_goals').update(
    { is_completed: newCompleted, completed_at: newCompleted ? new Date().toISOString() : null }
  ).eq('year', year).eq('cycle_number', cycleNumber).select().single();
  if (error) throw new Error(`更新失败: ${error.message}`);
  return {
    id: data.id,
    year: data.year,
    cycle_number: data.cycle_number,
    goal_content: data.goal_content,
    is_completed: data.is_completed || false,
    completed_at: data.completed_at,
  };
}

// 每日记录API
export async function getDailyRecords(year: number, cycleNumber?: number) {
  let query = client.from('daily_records').select('*').eq('year', year);
  if (cycleNumber) {
    query = query.eq('cycle_number', cycleNumber);
  }
  const { data, error } = await query.order('record_date', { ascending: false });
  if (error) throw new Error(`查询失败: ${error.message}`);
  return data.map(d => ({
    id: d.id,
    year: d.year,
    cycle_number: d.cycle_number,
    record_date: d.record_date,
    content: d.content,
    mood: d.mood || 'neutral',
  }));
}

export async function getDailyRecordByDate(date: string) {
  const { data, error } = await client.from('daily_records').select('*').eq('record_date', date).maybeSingle();
  if (error) throw new Error(`查询失败: ${error.message}`);
  if (!data) return null;
  return {
    id: data.id,
    year: data.year,
    cycle_number: data.cycle_number,
    record_date: data.record_date,
    content: data.content,
    mood: data.mood || 'neutral',
  };
}

export async function createOrUpdateDailyRecord(
  year: number,
  recordDate: string,
  content: string,
  mood: string
) {
  const cycleNum = dateToCycle(new Date(recordDate));
  const { data, error } = await client.from('daily_records').upsert(
    { year, cycle_number: cycleNum, record_date: recordDate, content, mood },
    { onConflict: 'record_date' }
  ).select().single();
  if (error) throw new Error(`Upsert失败: ${error.message}`);
  return {
    id: data.id,
    year: data.year,
    cycle_number: data.cycle_number,
    record_date: data.record_date,
    content: data.content,
    mood: data.mood || 'neutral',
  };
}

// 统计API
export async function getStats(year: number) {
  // 获取周期目标统计
  const { data: cycleGoals, error: cycleError } = await client.from('cycle_goals').select('is_completed').eq('year', year);
  if (cycleError) throw new Error(`查询失败: ${cycleError.message}`);
  
  const totalGoals = cycleGoals.length;
  const completedGoals = cycleGoals.filter(g => g.is_completed).length;
  
  // 获取记录统计
  const { count: totalRecords, error: recordsError } = await client.from('daily_records').select('*', { count: 'exact', head: true }).eq('year', year);
  if (recordsError) throw new Error(`查询失败: ${recordsError.message}`);
  
  const { data: records, error: recordsDataError } = await client.from('daily_records').select('cycle_number').eq('year', year);
  if (recordsDataError) throw new Error(`查询失败: ${recordsDataError.message}`);
  
  const cyclesWithRecords = new Set(records.map(r => r.cycle_number)).size;
  
  const currentCycle = getCurrentCycle(year);
  
  // 获取当前周期的记录数
  const { count: currentCycleRecordCount, error: currentCycleError } = await client.from('daily_records').select('*', { count: 'exact', head: true }).eq('year', year).eq('cycle_number', currentCycle);
  if (currentCycleError) throw new Error(`查询失败: ${currentCycleError.message}`);
  
  return {
    cycleGoals: {
      total: totalGoals,
      completed: completedGoals,
      rate: totalGoals > 0 ? Math.round((completedGoals / totalGoals) * 100) : 0
    },
    records: {
      total: totalRecords || 0,
      cyclesWithRecords
    },
    currentCycle,
    currentCycleRecordCount: currentCycleRecordCount || 0
  };
}
