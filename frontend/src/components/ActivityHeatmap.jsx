import React, { useMemo } from 'react';
import { Calendar } from 'lucide-react';

export default function ActivityHeatmap({ activityMap }) {
  const { daysList, monthLabels } = useMemo(() => {
    const now = new Date();
    const startDate = new Date();
    startDate.setDate(now.getDate() - 364); // Last 365 days

    // Go back to the Sunday of the week that includes startDate
    const startSunday = new Date(startDate);
    startSunday.setDate(startDate.getDate() - startDate.getDay());

    const days = [];
    const months = [];
    let prevMonth = -1;

    let tempDate = new Date(startSunday);
    // Render 53 weeks of 7 days = 371 days
    for (let i = 0; i < 371; i++) {
      const dateStr = tempDate.toISOString().split('T')[0];
      const isInRange = tempDate >= startDate && tempDate <= now;
      const count = isInRange ? (activityMap[dateStr] || 0) : 0;
      
      const dayOfWeek = tempDate.getDay();
      const weekIndex = Math.floor(i / 7);

      days.push({
        dateStr,
        count,
        dayOfWeek,
        weekIndex,
        isInRange
      });

      // Track month labels at the start of a week if month changes
      if (dayOfWeek === 0) {
        const currentMonth = tempDate.getMonth();
        if (currentMonth !== prevMonth) {
          const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
          // Only add if we aren't clashing too close to the end
          months.push({
            text: monthNames[currentMonth],
            weekIndex
          });
          prevMonth = currentMonth;
        }
      }

      tempDate.setDate(tempDate.getDate() + 1);
    }

    return { daysList: days, monthLabels: months };
  }, [activityMap]);

  // Determine heatmap color cell using the new Pro Training Ground emerald theme
  const getCellFill = (count) => {
    if (count === 0) return '#111827'; // Empty cell (dark slate)
    if (count <= 2) return '#065f46';  // Very dark emerald
    if (count <= 5) return '#059669';  // Dark emerald
    if (count <= 9) return '#10b981';  // Emerald
    return '#34d399';                  // Bright emerald
  };

  const totalActivity = useMemo(() => {
    return Object.values(activityMap || {}).reduce((a, b) => a + b, 0);
  }, [activityMap]);

  return (
    <div className="bg-[#0d1424] border border-[#1e2d45] rounded-[20px] p-6 transition-colors hover:border-[#243450]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div>
          <h3 className="text-[16px] font-bold text-white flex items-center gap-2 mb-1">
            <Calendar className="w-5 h-5 text-[#10b981]" />
            <span>Submission Activity Heatmap</span>
          </h3>
          <p className="text-[12px] text-[#64748b]">Submissions grid over the past 365 days</p>
        </div>
        <div className="bg-[#111827] border border-[#1e2d45] rounded-lg px-4 py-2 text-[12px] text-[#94a3b8]">
          Total: <span className="font-mono font-bold text-white ml-1">{totalActivity} submissions</span>
        </div>
      </div>

      {/* Heatmap Grid Container */}
      <div className="overflow-x-auto pb-4 no-scrollbar">
        <div className="min-w-[700px] w-full flex justify-center">
          <svg viewBox="0 0 720 120" className="w-full text-[10px] select-none font-mono">
            {/* Month labels */}
            {monthLabels.map((m, idx) => (
              <text 
                key={idx} 
                x={m.weekIndex * 13 + 30} 
                y={15} 
                fill="#64748b"
                className="font-bold text-[11px]"
              >
                {m.text}
              </text>
            ))}

            {/* Day of week labels on the left */}
            <text x={5} y={38} fill="#64748b" className="font-bold text-[10px]">Mon</text>
            <text x={5} y={64} fill="#64748b" className="font-bold text-[10px]">Wed</text>
            <text x={5} y={90} fill="#64748b" className="font-bold text-[10px]">Fri</text>

            {/* Heatmap cells */}
            {daysList.map((day, idx) => {
              const cellSize = 10;
              const gap = 3;
              const xOffset = 30; // space for day labels
              const yOffset = 25; // space for month labels

              const x = day.weekIndex * (cellSize + gap) + xOffset;
              const y = day.dayOfWeek * (cellSize + gap) + yOffset;

              return (
                <g key={idx}>
                  <rect
                    x={x}
                    y={y}
                    width={cellSize}
                    height={cellSize}
                    fill={day.isInRange ? getCellFill(day.count) : 'transparent'}
                    rx={2}
                    className={`transition-colors duration-200 ${day.isInRange && day.count > 0 ? 'hover:stroke-[#10b981] hover:stroke-2 cursor-pointer' : ''}`}
                  />
                  {day.isInRange && (
                    <title>
                      {`${day.count} submission${day.count !== 1 ? 's' : ''} on ${new Date(day.dateStr).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                      })}`}
                    </title>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Color legend scale */}
      <div className="flex items-center justify-end gap-2 mt-2 text-[11px] font-bold text-[#64748b] uppercase tracking-wider">
        <span>Less</span>
        <span className="w-3.5 h-3.5 rounded-[3px] bg-[#111827] border border-[#1e2d45]"></span>
        <span className="w-3.5 h-3.5 rounded-[3px] bg-[#065f46]"></span>
        <span className="w-3.5 h-3.5 rounded-[3px] bg-[#059669]"></span>
        <span className="w-3.5 h-3.5 rounded-[3px] bg-[#10b981]"></span>
        <span className="w-3.5 h-3.5 rounded-[3px] bg-[#34d399]"></span>
        <span className="ml-1">More</span>
      </div>
    </div>
  );
}
