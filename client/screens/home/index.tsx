import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { Screen } from '@/components/Screen';
import {
  getCurrentCycleInfo,
  getYearlyGoal,
  saveYearlyGoal,
  getCycleGoal,
  saveCycleGoal,
  getStats,
  getCurrentYear,
  getDaysUntilCycleEnd,
  getTodayString,
  formatDate,
} from '@/services/api';

interface CycleInfo {
  cycle: number;
  start: string;
  end: string;
}

interface YearlyGoal {
  id?: number;
  year: number;
  goal_content: string;
}

interface CycleGoal {
  cycle_number: number;
  goal_content: string;
  is_completed: boolean;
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

export default function HomeScreen() {
  const currentYear = getCurrentYear();
  const [loading, setLoading] = useState(true);
  const [cycleInfo, setCycleInfo] = useState<CycleInfo | null>(null);
  const [yearlyGoal, setYearlyGoal] = useState<YearlyGoal | null>(null);
  const [currentCycleGoal, setCurrentCycleGoal] = useState<CycleGoal | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [daysLeft, setDaysLeft] = useState(0);
  
  // Modal states
  const [yearlyGoalModalVisible, setYearlyGoalModalVisible] = useState(false);
  const [cycleGoalModalVisible, setCycleGoalModalVisible] = useState(false);
  const [yearlyGoalInput, setYearlyGoalInput] = useState('');
  const [cycleGoalInput, setCycleGoalInput] = useState('');

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [cycle, yearly, cycleGoal, statsData] = await Promise.all([
        getCurrentCycleInfo(currentYear),
        getYearlyGoal(currentYear),
        getCycleGoal(currentYear, 0),
        getStats(currentYear),
      ]);
      
      setCycleInfo(cycle);
      setYearlyGoal(yearly);
      setStats(statsData);
      setDaysLeft(getDaysUntilCycleEnd(cycle.cycle, currentYear));
      
      // 获取当前周期的目标
      const currentGoal = await getCycleGoal(currentYear, cycle.cycle);
      setCurrentCycleGoal(currentGoal);
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  }, [currentYear]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSaveYearlyGoal = async () => {
    if (!yearlyGoalInput.trim()) return;
    try {
      await saveYearlyGoal(currentYear, yearlyGoalInput.trim());
      setYearlyGoalModalVisible(false);
      setYearlyGoalInput('');
      fetchData();
    } catch (error) {
      console.error('Failed to save yearly goal:', error);
    }
  };

  const handleSaveCycleGoal = async () => {
    if (!cycleGoalInput.trim() || !cycleInfo) return;
    try {
      await saveCycleGoal(currentYear, cycleInfo.cycle, cycleGoalInput.trim());
      setCycleGoalModalVisible(false);
      setCycleGoalInput('');
      fetchData();
    } catch (error) {
      console.error('Failed to save cycle goal:', error);
    }
  };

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
          <Text className="text-2xl font-bold text-gray-900 dark:text-white">{currentYear}年</Text>
          <Text className="text-sm text-gray-500 mt-1">记录生活，实现目标</Text>
        </View>

        {/* Current Cycle Card */}
        <View className="px-5 mt-4">
          <View className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-lg shadow-indigo-500/10">
            <View className="flex-row items-center justify-between">
              <View>
                <Text className="text-5xl font-bold text-indigo-500">{cycleInfo?.cycle || 1}</Text>
                <Text className="text-base text-gray-600 dark:text-gray-400 mt-1">当前周期</Text>
              </View>
              <View className="items-end">
                <Text className="text-3xl font-bold text-amber-500">{daysLeft}</Text>
                <Text className="text-sm text-gray-500">天后结束</Text>
              </View>
            </View>
            <View className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-700">
              <Text className="text-xs text-gray-400">
                {cycleInfo?.start} ~ {cycleInfo?.end}
              </Text>
            </View>
          </View>
        </View>

        {/* Yearly Goal Card */}
        <View className="px-5 mt-4">
          <View className="bg-white dark:bg-gray-800 rounded-3xl p-5 shadow-lg shadow-indigo-500/10">
            <View className="flex-row items-center justify-between mb-3">
              <Text className="text-base font-semibold text-gray-900 dark:text-white">年度目标</Text>
              <TouchableOpacity
                onPress={() => {
                  setYearlyGoalInput(yearlyGoal?.goal_content || '');
                  setYearlyGoalModalVisible(true);
                }}
                className="w-8 h-8 bg-indigo-50 dark:bg-indigo-900/30 rounded-full items-center justify-center"
              >
                <Text className="text-indigo-500 text-lg">✎</Text>
              </TouchableOpacity>
            </View>
            {yearlyGoal?.goal_content ? (
              <Text className="text-gray-700 dark:text-gray-300 leading-relaxed">
                {yearlyGoal.goal_content}
              </Text>
            ) : (
              <TouchableOpacity
                onPress={() => setYearlyGoalModalVisible(true)}
                className="border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-2xl p-4 items-center"
              >
                <Text className="text-gray-400">点击设置年度目标</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Current Cycle Goal Card */}
        <View className="px-5 mt-4">
          <View className="bg-white dark:bg-gray-800 rounded-3xl p-5 shadow-lg shadow-indigo-500/10">
            <View className="flex-row items-center justify-between mb-3">
              <Text className="text-base font-semibold text-gray-900 dark:text-white">
                第{cycleInfo?.cycle}周期目标
              </Text>
              <TouchableOpacity
                onPress={() => {
                  setCycleGoalInput(currentCycleGoal?.goal_content || '');
                  setCycleGoalModalVisible(true);
                }}
                className="w-8 h-8 bg-indigo-50 dark:bg-indigo-900/30 rounded-full items-center justify-center"
              >
                <Text className="text-indigo-500 text-lg">✎</Text>
              </TouchableOpacity>
            </View>
            {currentCycleGoal?.goal_content ? (
              <View className="flex-row items-start">
                <View className={`w-5 h-5 rounded-full border-2 mr-3 mt-0.5 items-center justify-center ${
                  currentCycleGoal.is_completed 
                    ? 'bg-emerald-500 border-emerald-500' 
                    : 'border-gray-300 dark:border-gray-600'
                }`}>
                  {currentCycleGoal.is_completed && (
                    <Text className="text-white text-xs">✓</Text>
                  )}
                </View>
                <Text className={`flex-1 leading-relaxed ${
                  currentCycleGoal.is_completed 
                    ? 'text-gray-400 line-through' 
                    : 'text-gray-700 dark:text-gray-300'
                }`}>
                  {currentCycleGoal.goal_content}
                </Text>
              </View>
            ) : (
              <TouchableOpacity
                onPress={() => setCycleGoalModalVisible(true)}
                className="border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-2xl p-4 items-center"
              >
                <Text className="text-gray-400">点击设置周期目标</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Stats Card */}
        <View className="px-5 mt-4 mb-6">
          <View className="bg-white dark:bg-gray-800 rounded-3xl p-5 shadow-lg shadow-indigo-500/10">
            <Text className="text-base font-semibold text-gray-900 dark:text-white mb-4">数据概览</Text>
            <View className="flex-row justify-between">
              <View className="items-center flex-1">
                <Text className="text-2xl font-bold text-indigo-500">{stats?.records.total || 0}</Text>
                <Text className="text-xs text-gray-500 mt-1">记录总数</Text>
              </View>
              <View className="items-center flex-1">
                <Text className="text-2xl font-bold text-emerald-500">{stats?.cycleGoals.completed || 0}</Text>
                <Text className="text-xs text-gray-500 mt-1">已完成目标</Text>
              </View>
              <View className="items-center flex-1">
                <Text className="text-2xl font-bold text-amber-500">{stats?.cycleGoals.rate || 0}%</Text>
                <Text className="text-xs text-gray-500 mt-1">目标完成率</Text>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Yearly Goal Modal */}
      <Modal visible={yearlyGoalModalVisible} transparent animationType="slide">
        <TouchableOpacity 
          className="flex-1 bg-black/50" 
          activeOpacity={1} 
          onPress={() => setYearlyGoalModalVisible(false)}
        >
          <View className="absolute bottom-0 left-0 right-0 bg-white dark:bg-gray-800 rounded-t-3xl p-6">
            <Text className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              {yearlyGoal ? '编辑年度目标' : '设置年度目标'}
            </Text>
            <TextInput
              value={yearlyGoalInput}
              onChangeText={setYearlyGoalInput}
              placeholder="写下你今年的愿望..."
              placeholderTextColor="#9CA3AF"
              multiline
              numberOfLines={4}
              className="bg-gray-50 dark:bg-gray-700 rounded-2xl p-4 text-gray-900 dark:text-white h-32 text-base"
            />
            <View className="flex-row mt-4 gap-3">
              <TouchableOpacity
                onPress={() => setYearlyGoalModalVisible(false)}
                className="flex-1 py-3 rounded-2xl bg-gray-100 dark:bg-gray-700"
              >
                <Text className="text-center text-gray-600 dark:text-gray-300 font-medium">取消</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleSaveYearlyGoal}
                className="flex-1 py-3 rounded-2xl bg-indigo-500"
              >
                <Text className="text-center text-white font-medium">保存</Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Cycle Goal Modal */}
      <Modal visible={cycleGoalModalVisible} transparent animationType="slide">
        <TouchableOpacity 
          className="flex-1 bg-black/50" 
          activeOpacity={1} 
          onPress={() => setCycleGoalModalVisible(false)}
        >
          <View className="absolute bottom-0 left-0 right-0 bg-white dark:bg-gray-800 rounded-t-3xl p-6">
            <Text className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              第{cycleInfo?.cycle}周期目标
            </Text>
            <TextInput
              value={cycleGoalInput}
              onChangeText={setCycleGoalInput}
              placeholder="这10天你想完成什么？"
              placeholderTextColor="#9CA3AF"
              multiline
              numberOfLines={3}
              className="bg-gray-50 dark:bg-gray-700 rounded-2xl p-4 text-gray-900 dark:text-white h-24 text-base"
            />
            <View className="flex-row mt-4 gap-3">
              <TouchableOpacity
                onPress={() => setCycleGoalModalVisible(false)}
                className="flex-1 py-3 rounded-2xl bg-gray-100 dark:bg-gray-700"
              >
                <Text className="text-center text-gray-600 dark:text-gray-300 font-medium">取消</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleSaveCycleGoal}
                className="flex-1 py-3 rounded-2xl bg-indigo-500"
              >
                <Text className="text-center text-white font-medium">保存</Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
    </Screen>
  );
}
