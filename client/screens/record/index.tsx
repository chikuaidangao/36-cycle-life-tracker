import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
  ScrollView,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import { Screen } from '@/components/Screen';
import {
  getDailyRecords,
  saveDailyRecord,
  getCurrentCycleInfo,
  getCurrentYear,
  getTodayString,
  formatDate,
  MOOD_OPTIONS,
} from '@/services/api';

interface DailyRecord {
  id: number;
  year: number;
  cycle_number: number;
  record_date: string;
  content: string;
  mood: string;
}

interface CycleInfo {
  cycle: number;
  start: string;
  end: string;
}

export default function RecordScreen() {
  const currentYear = getCurrentYear();
  const [loading, setLoading] = useState(true);
  const [records, setRecords] = useState<DailyRecord[]>([]);
  const [currentCycle, setCurrentCycle] = useState<CycleInfo | null>(null);
  
  // Modal states
  const [modalVisible, setModalVisible] = useState(false);
  const [contentInput, setContentInput] = useState('');
  const [selectedMood, setSelectedMood] = useState('neutral');
  const [editingRecord, setEditingRecord] = useState<DailyRecord | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [cycle, recordsData] = await Promise.all([
        getCurrentCycleInfo(currentYear),
        getDailyRecords(currentYear),
      ]);
      
      setCurrentCycle(cycle);
      setRecords(recordsData);
    } catch (error) {
      console.error('Failed to fetch records:', error);
    } finally {
      setLoading(false);
    }
  }, [currentYear]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSaveRecord = async () => {
    if (!contentInput.trim()) return;
    try {
      const today = getTodayString();
      await saveDailyRecord(currentYear, today, contentInput.trim(), selectedMood);
      setModalVisible(false);
      setContentInput('');
      setSelectedMood('neutral');
      setEditingRecord(null);
      fetchData();
    } catch (error) {
      console.error('Failed to save record:', error);
    }
  };

  const handleEditRecord = (record: DailyRecord) => {
    setEditingRecord(record);
    setContentInput(record.content);
    setSelectedMood(record.mood);
    setModalVisible(true);
  };

  const getMoodInfo = (moodValue: string) => {
    return MOOD_OPTIONS.find(m => m.value === moodValue) || MOOD_OPTIONS[4];
  };

  const renderRecord = ({ item }: { item: DailyRecord }) => {
    const mood = getMoodInfo(item.mood);
    const date = new Date(item.record_date);
    const isToday = item.record_date === getTodayString();
    
    return (
      <TouchableOpacity 
        className="bg-white dark:bg-gray-800 rounded-2xl p-4 mb-3 shadow-sm"
        onPress={() => handleEditRecord(item)}
      >
        <View className="flex-row items-center justify-between mb-2">
          <View className="flex-row items-center">
            <View 
              className="w-10 h-10 rounded-full items-center justify-center mr-3"
              style={{ backgroundColor: mood.color + '20' }}
            >
              <Text style={{ color: mood.color }} className="text-lg font-bold">{mood.label[0]}</Text>
            </View>
            <View>
              <Text className="text-sm font-medium text-gray-900 dark:text-white">
                {isToday ? '今天' : `${date.getMonth() + 1}月${date.getDate()}日`}
              </Text>
              <Text className="text-xs text-gray-500">
                第{item.cycle_number}周期
              </Text>
            </View>
          </View>
          <Text className="text-xs text-gray-400">{mood.label}</Text>
        </View>
        <Text className="text-gray-700 dark:text-gray-300 leading-relaxed pl-13">
          {item.content}
        </Text>
      </TouchableOpacity>
    );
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
      {/* Header */}
      <View className="px-5 pt-4 pb-2">
        <Text className="text-2xl font-bold text-gray-900 dark:text-white">每日记录</Text>
        <Text className="text-sm text-gray-500 mt-1">
          第{currentCycle?.cycle || 1}周期 · {currentCycle?.start} ~ {currentCycle?.end}
        </Text>
      </View>

      {/* Records List */}
      <FlatList
        data={records}
        renderItem={renderRecord}
        keyExtractor={(item) => item.id.toString()}
        contentContainerClassName="px-5 py-4"
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View className="items-center py-16">
            <Text className="text-gray-400 text-base">还没有记录</Text>
            <Text className="text-gray-400 text-sm mt-1">点击下方按钮开始记录</Text>
          </View>
        }
      />

      {/* Floating Action Button */}
      <TouchableOpacity
        onPress={() => {
          setEditingRecord(null);
          setContentInput('');
          setSelectedMood('neutral');
          setModalVisible(true);
        }}
        className="absolute bottom-6 right-6 w-14 h-14 bg-indigo-500 rounded-full items-center justify-center shadow-lg shadow-indigo-500/40"
      >
        <Text className="text-white text-2xl">+</Text>
      </TouchableOpacity>

      {/* Add/Edit Record Modal */}
      <Modal visible={modalVisible} transparent animationType="slide">
        <View className="flex-1 bg-black/50 justify-end">
          <View className="bg-white dark:bg-gray-800 rounded-t-3xl p-6">
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-lg font-semibold text-gray-900 dark:text-white">
                {editingRecord ? '编辑记录' : '新记录'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Text className="text-gray-400 text-xl">✕</Text>
              </TouchableOpacity>
            </View>

            {/* Date Display */}
            <View className="bg-gray-50 dark:bg-gray-700 rounded-xl p-3 mb-4">
              <Text className="text-sm text-gray-500">
                {getTodayString()}
              </Text>
            </View>

            {/* Mood Selector */}
            <Text className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">今天的心情</Text>
            <View className="flex-row justify-between mb-4">
              {MOOD_OPTIONS.map((mood) => (
                <TouchableOpacity
                  key={mood.value}
                  onPress={() => setSelectedMood(mood.value)}
                  className={`items-center p-2 rounded-2xl ${
                    selectedMood === mood.value ? 'bg-gray-100 dark:bg-gray-600' : ''
                  }`}
                >
                  <View 
                    className="w-12 h-12 rounded-full items-center justify-center mb-1"
                    style={{ backgroundColor: mood.color + '20' }}
                  >
                    <Text style={{ color: mood.color }} className="text-lg font-bold">{mood.label[0]}</Text>
                  </View>
                  <Text className="text-xs text-gray-600 dark:text-gray-400">{mood.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Content Input */}
            <TextInput
              value={contentInput}
              onChangeText={setContentInput}
              placeholder="今天发生了什么？"
              placeholderTextColor="#9CA3AF"
              multiline
              numberOfLines={4}
              className="bg-gray-50 dark:bg-gray-700 rounded-2xl p-4 text-gray-900 dark:text-white h-32 text-base"
            />

            {/* Save Button */}
            <TouchableOpacity
              onPress={handleSaveRecord}
              className="mt-4 py-4 rounded-2xl bg-indigo-500"
            >
              <Text className="text-center text-white font-semibold text-base">保存记录</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}
