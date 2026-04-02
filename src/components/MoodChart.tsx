import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell
} from 'recharts';
import { MoodHistoryEntry } from '../types';

interface MoodChartProps {
  data: MoodHistoryEntry[];
}

export default function MoodChart({ data }: MoodChartProps) {
  if (data.length === 0) {
    return (
      <div className="w-full h-64 bg-white/50 backdrop-blur-sm rounded-2xl p-8 border border-white/20 shadow-sm flex flex-col items-center justify-center gap-2">
        <h3 className="text-sm font-medium text-slate-600">心靈振動頻寬</h3>
        <p className="text-xs text-slate-400 italic">累積更多紀錄後將顯示心情趨勢</p>
      </div>
    );
  }

  // 1. Process data for the 30-day Line Chart
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const lineChartData = [...data]
    .filter(entry => {
      const dateStr = (entry.created_at || '').replace(' ', 'T') + 'Z';
      const dateObj = new Date(dateStr);
      return !isNaN(dateObj.getTime()) && dateObj >= thirtyDaysAgo;
    })
    .reverse()
    .map(entry => {
      const dateStr = (entry.created_at || '').replace(' ', 'T') + 'Z';
      const dateObj = new Date(dateStr);
      return {
        date: dateObj.toLocaleDateString('zh-TW', { month: 'short', day: 'numeric' }),
        vibration: entry.mood_score,
        mood: entry.mood_type
      };
    });

  // 2. Process data for the Monthly Range Bar Chart
  const monthlyDataMap: Record<string, { month: string, min: number, max: number }> = {};
  
  [...data].forEach(entry => {
    const dateStr = (entry.created_at || '').replace(' ', 'T') + 'Z';
    const dateObj = new Date(dateStr);
    if (isNaN(dateObj.getTime())) return;

    const monthKey = dateObj.toLocaleDateString('zh-TW', { year: 'numeric', month: 'long' });
    
    if (!monthlyDataMap[monthKey]) {
      monthlyDataMap[monthKey] = {
        month: monthKey,
        min: entry.mood_score,
        max: entry.mood_score
      };
    } else {
      monthlyDataMap[monthKey].min = Math.min(monthlyDataMap[monthKey].min, entry.mood_score);
      monthlyDataMap[monthKey].max = Math.max(monthlyDataMap[monthKey].max, entry.mood_score);
    }
  });

  const barChartData = Object.values(monthlyDataMap).reverse();

  return (
    <div className="space-y-6">
      {/* 30-Day Line Chart */}
      <div className="w-full h-64 bg-white/50 backdrop-blur-sm rounded-2xl p-4 border border-white/20 shadow-sm">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-sm font-medium text-slate-600">近 30 日心靈振動頻寬</h3>
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">趨勢圖</span>
        </div>
        <div className="w-full h-[180px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={lineChartData} margin={{ left: -20, right: 10 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis 
                dataKey="date" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fontSize: 10, fill: '#64748b' }}
              />
              <YAxis 
                ticks={[50, 100, 200, 310, 400, 500, 600]}
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }}
                domain={[40, 650]}
              />
              <Tooltip 
                contentStyle={{ 
                  borderRadius: '12px', 
                  border: 'none', 
                  boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                  fontSize: '12px'
                }}
                formatter={(value: number, name: string, props: any) => [value, `振動頻率 (${props.payload.mood})`]}
              />
              <Line 
                type="monotone" 
                dataKey="vibration" 
                stroke="#8B5CF6" 
                strokeWidth={3} 
                dot={{ r: 4, fill: '#8B5CF6', strokeWidth: 2, stroke: '#fff' }}
                activeDot={{ r: 6, strokeWidth: 0 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Monthly Range Bar Chart */}
      <div className="w-full h-64 bg-white/50 backdrop-blur-sm rounded-2xl p-4 border border-white/20 shadow-sm">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-sm font-medium text-slate-600">每月情緒波動區間</h3>
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">高低點</span>
        </div>
        <div className="w-full h-[180px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={barChartData} margin={{ left: -20, right: 10 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis 
                dataKey="month" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fontSize: 10, fill: '#64748b' }}
              />
              <YAxis 
                ticks={[50, 100, 200, 310, 400, 500, 600]}
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }}
                domain={[40, 650]}
              />
              <Tooltip 
                contentStyle={{ 
                  borderRadius: '12px', 
                  border: 'none', 
                  boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                  fontSize: '12px'
                }}
                formatter={(value: any, name: string) => [value, name === 'max' ? '最高頻率' : '最低頻率']}
              />
              <Bar dataKey="max" fill="#10B981" radius={[4, 4, 0, 0]} barSize={20} />
              <Bar dataKey="min" fill="#3B82F6" radius={[4, 4, 0, 0]} barSize={20} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
