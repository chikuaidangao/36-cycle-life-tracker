import express from "express";
import cors from "cors";
import * as db from './db';

const app = express();
const port = process.env.PORT || 9091;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Health check
app.get('/api/v1/health', (req, res) => {
  console.log('Health check success');
  res.status(200).json({ status: 'ok' });
});

// ============ 年度目标 API ============

// 获取年度目标
app.get('/api/v1/yearly-goal/:year', async (req, res) => {
  try {
    const year = parseInt(req.params.year);
    const goal = await db.getYearlyGoal(year);
    res.json(goal);
  } catch (error) {
    console.error('Error getting yearly goal:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// 创建/更新年度目标
app.post('/api/v1/yearly-goal', async (req, res) => {
  try {
    const { year, goal_content } = req.body;
    if (!year || !goal_content) {
      return res.status(400).json({ error: 'year and goal_content are required' });
    }
    const goal = await db.createOrUpdateYearlyGoal(year, goal_content);
    res.json(goal);
  } catch (error) {
    console.error('Error creating yearly goal:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ============ 周期目标 API ============

// 获取所有周期目标
app.get('/api/v1/cycle-goals/:year', async (req, res) => {
  try {
    const year = parseInt(req.params.year);
    const goals = await db.getCycleGoals(year);
    res.json(goals);
  } catch (error) {
    console.error('Error getting cycle goals:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// 获取单个周期目标
app.get('/api/v1/cycle-goal/:year/:cycle', async (req, res) => {
  try {
    const year = parseInt(req.params.year);
    const cycle = parseInt(req.params.cycle);
    const goal = await db.getCycleGoal(year, cycle);
    res.json(goal);
  } catch (error) {
    console.error('Error getting cycle goal:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// 创建/更新周期目标
app.post('/api/v1/cycle-goal', async (req, res) => {
  try {
    const { year, cycle_number, goal_content, is_completed } = req.body;
    if (!year || !cycle_number || !goal_content) {
      return res.status(400).json({ error: 'year, cycle_number and goal_content are required' });
    }
    const goal = await db.createOrUpdateCycleGoal(year, cycle_number, goal_content, is_completed);
    res.json(goal);
  } catch (error) {
    console.error('Error creating cycle goal:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// 切换周期目标完成状态
app.put('/api/v1/cycle-goal/toggle/:year/:cycle', async (req, res) => {
  try {
    const year = parseInt(req.params.year);
    const cycle = parseInt(req.params.cycle);
    const goal = await db.toggleCycleGoalComplete(year, cycle);
    res.json(goal);
  } catch (error) {
    console.error('Error toggling cycle goal:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ============ 每日记录 API ============

// 获取每日记录列表
app.get('/api/v1/daily-records/:year', async (req, res) => {
  try {
    const year = parseInt(req.params.year);
    const cycle = req.query.cycle ? parseInt(req.query.cycle as string) : undefined;
    const records = await db.getDailyRecords(year, cycle);
    res.json(records);
  } catch (error) {
    console.error('Error getting daily records:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// 获取指定日期的记录
app.get('/api/v1/daily-record/:date', async (req, res) => {
  try {
    const date = req.params.date;
    const record = await db.getDailyRecordByDate(date);
    res.json(record);
  } catch (error) {
    console.error('Error getting daily record:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// 创建/更新每日记录
app.post('/api/v1/daily-record', async (req, res) => {
  try {
    const { year, record_date, content, mood } = req.body;
    if (!year || !record_date || !content) {
      return res.status(400).json({ error: 'year, record_date and content are required' });
    }
    const record = await db.createOrUpdateDailyRecord(year, record_date, content, mood || 'neutral');
    res.json(record);
  } catch (error) {
    console.error('Error creating daily record:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ============ 统计 API ============

// 获取统计数据
app.get('/api/v1/stats/:year', async (req, res) => {
  try {
    const year = parseInt(req.params.year);
    const stats = await db.getStats(year);
    res.json(stats);
  } catch (error) {
    console.error('Error getting stats:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// 获取当前周期信息
app.get('/api/v1/current-cycle/:year', async (req, res) => {
  try {
    const year = parseInt(req.params.year);
    const currentCycle = db.getCurrentCycle(year);
    const dateRange = db.getCycleDateRange(year, currentCycle);
    res.json({
      cycle: currentCycle,
      ...dateRange
    });
  } catch (error) {
    console.error('Error getting current cycle:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.listen(port, () => {
  console.log(`Server listening at http://localhost:${port}/`);
});
