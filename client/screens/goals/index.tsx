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
  getYearlyGoal,
  saveYearlyGoal,
  getCycleGoals,
  saveCycleGoal,
  toggleCycleGoal,
  getCurrentCycleInfo,
  getCurrentYear,
} from '@/services/api';

interface YearlyGoal {
  id?: number;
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

interface CycleInfo {
  cycle: number;
  start: string;
  end: string;
}

export default function GoalsScreen() {
  const currentYear = getCurrentYear();
  const [loading, setLoading] = useState(true);
  const [yearlyGoal, setYearlyGoal] = useState<YearlyGoal | null>(null);
  const [cycleGoals, setCycleGoals] = useState<CycleGoal[]>([]);
  const [currentCycle, setCurrentCycle] = useState<CycleInfo | null>(null);
  
  // Modal states
  const [yearlyModalVisible, setYearlyModalVisible] = useState(false);
  const [cycleModalVisible, setCycleModalVisible] = useState(false);
  const [yearlyInput, setYearlyInput] = useState('');
  const [cycleInput, setCycleInput] = useState('');
  const [editingCycle, setEditingCycle] = useState<number | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [yearly, cycles, cycle] = await Promise.all([
        getYearlyGoal(currentYear),
        getCycleGoals(currentYear),
        getCurrentCycleInfo(currentYear),
      ]);
      
      setYearlyGoal(yearly);
      setCycleGoals(cycles);
      setCurrentCycle(cycle);
    } catch (error) {
      console.error('Failed to fetch goals:', error);
    } finally {
      setLoading(false);
    }
  }, [currentYear]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSaveYearlyGoal = async () => {
    if (!yearlyInput.trim()) return;
    try {
      await saveYearlyGoal(currentYear, yearlyInput.trim());
      setYearlyModalVisible(false);
      setYearlyInput('');
      fetchData();
    } catch (error) {
      console.error('Failed to save yearly goal:', error);
    }
  };

  const handleSaveCycleGoal = async () => {
    if (!cycleInput.trim()) return;
    try {
      await saveCycleGoal(currentYear, editingCycle || currentCycle?.cycle || 1, cycleInput.trim());
      setCycleModalVisible(false);
      setCycleInput('');
      setEditingCycle(null);
      fetchData();
    } catch (error) {
      console.error('Failed to save cycle goal:', error);
    }
  };

  const handleToggleGoal = async (cycle: number) => {
    try {
      await toggleCycleGoal(currentYear, cycle);
      fetchData();
    } catch (error) {
      console.error('Failed to toggle goal:', error);
    }
  };

  const openCycleModal = (cycle?: number) => {
    const targetCycle = cycle || currentCycle?.cycle || 1;
    setEditingCycle(targetCycle);
    const existingGoal = cycleGoals.find(g => g.cycle_number === targetCycle);
    setCycleInput(existingGoal?.goal_content || '');
    setCycleModalVisible(true);
  };

  const completedCount = cycleGoals.filter(g => g.is_completed).length;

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
          <Text className="text-2xl font-bold text-gray-900 dark:text-white">目标管理</Text>
          <Text className="text-sm text-gray-500 mt-1">
            {completedCount}/36 周期目标已完成
          </Text>
        </View>

        {/* Yearly Goal Card */}
        <View className="px-5 mt-4">
          <TouchableOpacity
            onPress={() => {
              setYearlyInput(yearlyGoal?.goal_content || '');
              setYearlyModalVisible(true);
            }}
            className="bg-gradient-to-br from-indigo-500 to-violet-500 rounded-3xl p-5 shadow-lg"
          >
            <View className="flex-row items-center justify-between mb-2">
              <Text className="text-white/80 text-sm font-medium">年度目标</Text>
              <View className="w-8 h-8 bg-white/20 rounded-full items-center justify-center">
                <Text className="text-white">✎</Text>
              </View>
            </View>
            {yearlyGoal?.goal_content ? (
              <Text className="text-white text-lg font-semibold leading-relaxed">
                {yearlyGoal.goal_content}
              </Text>
            ) : (
              <Text className="text-white/70">点击设置年度目标</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Current Cycle Section */}
        <View className="px-5 mt-6">
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-base font-semibold text-gray-900 dark:text-white">当前周期</Text>
            <TouchableOpacity onPress={() => openCycleModal()}>
              <Text className="text-indigo-500 text-sm font-medium">
                {currentCycle?.cycle || 1}周期 →
              </Text>
            </TouchableOpacity>
          </View>
          
          <View className="bg-white dark:bg-gray-800 rounded-2xl p-4">
            <View className="flex-row items-center justify-between">
              <View className="flex-1">
                <Text className="text-sm text-gray-500 mb-1">
                  第{currentCycle?.cycle || 1}周期 · {currentCycle?.start} ~ {currentCycle?.end}
                </Text>
                {cycleGoals.find(g => g.cycle_number === currentCycle?.cycle)?.goal_content ? (
                  <Text className="text-gray-700 dark:text-gray-300">
                    {cycleGoals.find(g => g.cycle_number === currentCycle?.cycle)?.goal_content}
                  </Text>
                ) : (
                  <Text className="text-gray-400">点击设置周期目标</Text>
                )}
              </View>
              <TouchableOpacity
                onPress={() => handleToggleGoal(currentCycle?.cycle || 1)}
                className={`w-8 h-8 rounded-full border-2 ml-4 items-center justify-center ${
                  cycleGoals.find(g => g.cycle_number === currentCycle?.cycle)?.is_completed
                    ? 'bg-emerald-500 border-emerald-500'
                    : 'border-gray-300 dark:border-gray-600'
                }`}
              >
                {cycleGoals.find(g => g.cycle_number === currentCycle?.cycle)?.is_completed && (
                  <Text className="text-white text-sm">✓</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* All Cycles Section */}
        <View className="px-5 mt-6 mb-6">
          <Text className="text-base font-semibold text-gray-900 dark:text-white mb-3">所有周期目标</Text>
          
          {Array.from({ length: 36 }, (_, i) => i + 1).map((cycle) => {
            const goal = cycleGoals.find(g => g.cycle_number === cycle);
            const isCurrentCycle = cycle === currentCycle?.cycle;
            
            return (
              <TouchableOpacity
                key={cycle}
                onPress={() => openCycleModal(cycle)}
                className={`bg-white dark:bg-gray-800 rounded-2xl p-4 mb-2 ${
                  isCurrentCycle ? 'border-2 border-indigo-500' : ''
                }`}
              >
                <View className="flex-row items-center">
                  <TouchableOpacity
                    onPress={(e) => {
                      e.stopPropagation();
                      if (goal) handleToggleGoal(cycle);
                    }}
                    className={`w-6 h-6 rounded-full border-2 mr-3 items-center justify-center ${
                      goal?.is_completed
                        ? 'bg-emerald-500 border-emerald-500'
                        : 'border-gray-300 dark:border-gray-600'
                    }`}
                  >
                    {goal?.is_completed && (
                      <Text className="text-white text-xs">✓</Text>
                    )}
                  </TouchableOpacity>
                  <View className="flex-1">
                    <Text className={`text-sm ${isCurrentCycle ? 'text-indigo-500 font-medium' : 'text-gray-500'}`}>
                      第{cycle}周期
                    </Text>
                    <Text className={`text-sm mt-0.5 ${goal?.is_completed ? 'text-gray-400 line-through' : 'text-gray-700 dark:text-gray-300'}`}>
                      {goal?.goal_content || '未设置目标'}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      {/* Yearly Goal Modal */}
      <Modal visible={yearlyModalVisible} transparent animationType="slide">
        <TouchableOpacity 
          className="flex-1 bg-black/50" 
          activeOpacity={1} 
          onPress={() => setYearlyModalVisible(false)}
        >
          <View className="absolute bottom-0 left-0 right-0 bg-white dark:bg-gray-800 rounded-t-3xl p-6">
            <Text className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              {currentYear}年年度目标
            </Text>
            <TextInput
              value={yearlyInput}
              onChangeText={setYearlyInput}
              placeholder="写下你今年的愿望..."
              placeholderTextColor="#9CA3AF"
              multiline
              numberOfLines={4}
              className="bg-gray-50 dark:bg-gray-700 rounded-2xl p-4 text-gray-900 dark:text-white h-32 text-base"
            />
            <View className="flex-row mt-4 gap-3">
              <TouchableOpacity
                onPress={() => setYearlyModalVisible(false)}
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
      <Modal visible={cycleModalVisible} transparent animationType="slide">
        <TouchableOpacity 
          className="flex-1 bg-black/50" 
          activeOpacity={1} 
          onPress={() => setCycleModalVisible(false)}
        >
          <View className="absolute bottom-0 left-0 right-0 bg-white dark:bg-gray-800 rounded-t-3xl p-6">
            <Text className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              第{editingCycle}周期目标
            </Text>
            <TextInput
              value={cycleInput}
              onChangeText={setCycleInput}
              placeholder="这10天你想完成什么？"
              placeholderTextColor="#9CA3AF"
              multiline
              numberOfLines={3}
              className="bg-gray-50 dark:bg-gray-700 rounded-2xl p-4 text-gray-900 dark:text-white h-24 text-base"
            />
            <View className="flex-row mt-4 gap-3">
              <TouchableOpacity
                onPress={() => setCycleModalVisible(false)}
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
