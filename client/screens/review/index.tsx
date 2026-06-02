import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { Screen } from '@/components/Screen';
import {
  getCycleGoals,
  getDailyRecords,
  getCurrentCycleInfo,
  getStats,
  getCurrentYear,
} from '@/services/api';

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
  mood: string;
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

export default function ReviewScreen() {
  const currentYear = getCurrentYear();
  const [loading, setLoading] = useState(true);
  const [cycleGoals, setCycleGoals] = useState<CycleGoal[]>([]);
  const [records, setRecords] = useState<DailyRecord[]>([]);
  const [currentCycle, setCurrentCycle] = useState<number>(1);
  const [stats, setStats] = useState<Stats | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [goals, recordsData, cycle, statsData] = await Promise.all([
        getCycleGoals(currentYear),
        getDailyRecords(currentYear),
        getCurrentCycleInfo(currentYear),
        getStats(currentYear),
      ]);
      
      setCycleGoals(goals);
      setRecords(recordsData);
      setCurrentCycle(cycle.cycle);
      setStats(statsData);
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  }, [currentYear]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // 计算每个周期的记录数
  const getRecordsCountByCycle = (cycle: number) => {
    return records.filter(r => r.cycle_number === cycle).length;
  };

  // 获取周期的完成状态
  const getCycleStatus = (cycle: number) => {
    const goal = cycleGoals.find(g => g.cycle_number === cycle);
    const recordCount = getRecordsCountByCycle(cycle);
    
    if (goal?.is_completed) return 'completed';
    if (goal && recordCount > 0) return 'partial';
    if (recordCount > 0) return 'recorded';
    return 'empty';
  };

  const completedCount = cycleGoals.filter(g => g.is_completed).length;
  const recordedCycles = new Set(records.map(r => r.cycle_number)).size;

  // 获取心情分布
  const getMoodDistribution = () => {
    const moodCount: Record<string, number> = {
      happy: 0,
      calm: 0,
      neutral: 0,
      anxious: 0,
      sad: 0,
    };
    
    records.forEach(r => {
      if (moodCount[r.mood] !== undefined) {
        moodCount[r.mood]++;
      }
    });
    
    return moodCount;
  };

  const moodDistribution = getMoodDistribution();
  const totalMoodRecords = records.length;

  if (loading) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#6366F1" />
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View className="px-5 pt-4 pb-2">
          <Text className="text-2xl font-bold text-gray-900 dark:text-white">{currentYear}年度回顾</Text>
          <Text className="text-sm text-gray-500 mt-1">见证你的成长轨迹</Text>
        </View>

        {/* Overall Stats */}
        <View className="px-5 mt-4">
          <View className="bg-white dark:bg-gray-800 rounded-3xl p-5 shadow-sm">
            <Text className="text-base font-semibold text-gray-900 dark:text-white mb-4">年度总览</Text>
            
            <View className="flex-row justify-between">
              <View className="items-center flex-1">
                <View className="w-16 h-16 rounded-full bg-indigo-50 dark:bg-indigo-900/30 items-center justify-center mb-2">
                  <Text className="text-2xl font-bold text-indigo-500">{stats?.records.total || 0}</Text>
                </View>
                <Text className="text-xs text-gray-500">记录总数</Text>
              </View>
              
              <View className="items-center flex-1">
                <View className="w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-900/30 items-center justify-center mb-2">
                  <Text className="text-2xl font-bold text-emerald-500">{completedCount}</Text>
                </View>
                <Text className="text-xs text-gray-500">完成目标</Text>
              </View>
              
              <View className="items-center flex-1">
                <View className="w-16 h-16 rounded-full bg-amber-50 dark:bg-amber-900/30 items-center justify-center mb-2">
                  <Text className="text-2xl font-bold text-amber-500">{recordedCycles}</Text>
                </View>
                <Text className="text-xs text-gray-500">活跃周期</Text>
              </View>
            </View>

            {/* Progress Bar */}
            <View className="mt-5 pt-4 border-t border-gray-100 dark:border-gray-700">
              <View className="flex-row justify-between mb-2">
                <Text className="text-sm text-gray-600 dark:text-gray-400">目标完成进度</Text>
                <Text className="text-sm font-medium text-indigo-500">
                  {completedCount}/36 ({stats?.cycleGoals.rate || 0}%)
                </Text>
              </View>
              <View className="h-3 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                <View 
                  className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 rounded-full"
                  style={{ width: `${(completedCount / 36) * 100}%` }}
                />
              </View>
            </View>
          </View>
        </View>

        {/* Mood Distribution */}
        <View className="px-5 mt-4">
          <View className="bg-white dark:bg-gray-800 rounded-3xl p-5 shadow-sm">
            <Text className="text-base font-semibold text-gray-900 dark:text-white mb-4">心情分布</Text>
            
            <View className="flex-row justify-between mb-4">
              {[
                { key: 'happy', color: '#10B981', label: '开心' },
                { key: 'calm', color: '#6366F1', label: '平静' },
                { key: 'neutral', color: '#6B7280', label: '一般' },
                { key: 'anxious', color: '#F59E0B', label: '焦虑' },
                { key: 'sad', color: '#EF4444', label: '难过' },
              ].map((mood) => {
                const count = moodDistribution[mood.key as keyof typeof moodDistribution] || 0;
                const percentage = totalMoodRecords > 0 ? Math.round((count / totalMoodRecords) * 100) : 0;
                
                return (
                  <View key={mood.key} className="items-center flex-1">
                    <View 
                      className="w-12 h-12 rounded-full items-center justify-center mb-1"
                      style={{ backgroundColor: mood.color + '20' }}
                    >
                      <Text style={{ color: mood.color }} className="text-lg font-bold">{mood.label[0]}</Text>
                    </View>
                    <Text className="text-xs font-medium text-gray-700 dark:text-gray-300">{percentage}%</Text>
                    <Text className="text-xs text-gray-400">{mood.label}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        </View>

        {/* Cycle Grid */}
        <View className="px-5 mt-4 mb-6">
          <Text className="text-base font-semibold text-gray-900 dark:text-white mb-3">周期完成情况</Text>
          
          <View className="bg-white dark:bg-gray-800 rounded-3xl p-4 shadow-sm">
            <View className="flex-row flex-wrap justify-between">
              {Array.from({ length: 36 }, (_, i) => i + 1).map((cycle) => {
                const status = getCycleStatus(cycle);
                const isCurrent = cycle === currentCycle;
                
                const getStatusColor = () => {
                  if (status === 'completed') return 'bg-emerald-500';
                  if (status === 'partial') return 'bg-indigo-500';
                  if (status === 'recorded') return 'bg-amber-500';
                  return 'bg-gray-200 dark:bg-gray-700';
                };
                
                return (
                  <View 
                    key={cycle} 
                    className={`w-7 h-7 rounded-full ${getStatusColor()} ${
                      isCurrent ? 'ring-2 ring-indigo-500 ring-offset-2 dark:ring-offset-gray-800' : ''
                    } items-center justify-center mb-2`}
                  >
                    <Text className={`text-xs font-medium ${
                      status === 'empty' ? 'text-gray-400' : 'text-white'
                    }`}>
                      {cycle}
                    </Text>
                  </View>
                );
              })}
            </View>
            
            {/* Legend */}
            <View className="flex-row justify-center mt-4 pt-4 border-t border-gray-100 dark:border-gray-700">
              <View className="flex-row items-center mr-4">
                <View className="w-3 h-3 rounded-full bg-emerald-500 mr-1" />
                <Text className="text-xs text-gray-500">已完成</Text>
              </View>
              <View className="flex-row items-center mr-4">
                <View className="w-3 h-3 rounded-full bg-indigo-500 mr-1" />
                <Text className="text-xs text-gray-500">进行中</Text>
              </View>
              <View className="flex-row items-center mr-4">
                <View className="w-3 h-3 rounded-full bg-amber-500 mr-1" />
                <Text className="text-xs text-gray-500">有记录</Text>
              </View>
              <View className="flex-row items-center">
                <View className="w-3 h-3 rounded-full bg-gray-200 dark:bg-gray-700 mr-1" />
                <Text className="text-xs text-gray-500">未开始</Text>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}
