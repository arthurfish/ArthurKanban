import { useMemo } from 'react';
import ReactECharts from 'echarts-for-react';
import { Box, Typography, Paper } from '@mui/material';
import { useTasksContext } from '../context/TasksContext.tsx';
import type { Task, TaskStatus, TaskPriority } from '../types.ts';

function startOfDay(ts: number): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function StatisticsView() {
  const { tasks } = useTasksContext();
  const list = tasks as Task[];

  // 1. Task status proportion - pie chart
  const statusOption = useMemo(() => {
    const counts: Record<TaskStatus, number> = {
      pending: 0,
      in_progress: 0,
      completed: 0,
    };
    list.forEach((t) => {
      counts[t.status] = (counts[t.status] ?? 0) + 1;
    });
    return {
      tooltip: { trigger: 'item' },
      legend: { bottom: 0 },
      series: [
        {
          name: '任务状态',
          type: 'pie',
          radius: ['40%', '70%'],
          avoidLabelOverlap: false,
          itemStyle: { borderRadius: 8, borderColor: '#fff', borderWidth: 2 },
          label: { show: true, formatter: '{b}: {c} ({d}%)' },
          data: [
            { value: counts.pending, name: 'Pending', itemStyle: { color: '#6366f1' } },
            { value: counts.in_progress, name: 'In Progress', itemStyle: { color: '#f59e0b' } },
            { value: counts.completed, name: 'Completed', itemStyle: { color: '#22c55e' } },
          ],
        },
      ],
    };
  }, [list]);

  // 2. Task priority distribution - bar chart
  const priorityOption = useMemo(() => {
    const counts: Record<TaskPriority, number> = { low: 0, medium: 0, high: 0 };
    list.forEach((t) => {
      counts[t.priority] = (counts[t.priority] ?? 0) + 1;
    });
    return {
      tooltip: { trigger: 'axis' },
      xAxis: { type: 'category', data: ['High', 'Medium', 'Low'] },
      yAxis: { type: 'value', name: '任务数量' },
      series: [
        {
          name: '优先级',
          type: 'bar',
          data: [
            { value: counts.high, itemStyle: { color: '#ef4444' } },
            { value: counts.medium, itemStyle: { color: '#f59e0b' } },
            { value: counts.low, itemStyle: { color: '#22c55e' } },
          ],
        },
      ],
    };
  }, [list]);

  // 3. Task creation trend - line chart (daily created count)
  const trendOption = useMemo(() => {
    const byDay = new Map<number, number>();
    list.forEach((t) => {
      const day = startOfDay(t.created_at);
      byDay.set(day, (byDay.get(day) ?? 0) + 1);
    });
    const days = Array.from(byDay.keys()).sort((a, b) => a - b);
    const labels = days.map((d) => new Date(d).toLocaleDateString());
    const values = days.map((d) => byDay.get(d) ?? 0);
    return {
      tooltip: { trigger: 'axis' },
      xAxis: { type: 'category', data: labels, boundaryGap: false },
      yAxis: { type: 'value', name: '创建数量', minInterval: 1 },
      series: [
        {
          name: '每日新建',
          type: 'line',
          data: values,
          smooth: true,
          areaStyle: {},
          itemStyle: { color: '#6366f1' },
        },
      ],
    };
  }, [list]);

  if (list.length === 0) {
    return (
      <Box className="h-full flex items-center justify-center text-slate-400">
        <Typography variant="h6">暂无数据用于统计</Typography>
      </Box>
    );
  }

  return (
    <Box className="h-full overflow-auto p-4 flex flex-col gap-4">
      <Paper className="p-4" elevation={2}>
        <Typography variant="subtitle1" className="font-bold mb-2">
          任务状态占比
        </Typography>
        <ReactECharts option={statusOption} style={{ height: 300, width: '100%' }} />
      </Paper>
      <Paper className="p-4" elevation={2}>
        <Typography variant="subtitle1" className="font-bold mb-2">
          任务优先级分布
        </Typography>
        <ReactECharts option={priorityOption} style={{ height: 300, width: '100%' }} />
      </Paper>
      <Paper className="p-4" elevation={2}>
        <Typography variant="subtitle1" className="font-bold mb-2">
          任务创建趋势
        </Typography>
        <ReactECharts option={trendOption} style={{ height: 300, width: '100%' }} />
      </Paper>
    </Box>
  );
}
