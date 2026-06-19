import React from 'react';
import {
  ComposedChart,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceArea,
  ReferenceLine
} from 'recharts';

export default function RatingChart({ contests, predictionData }) {
  if (!contests || contests.length === 0) {
    return (
      <div className="card p-6 text-center">
        <p className="text-[#64748b]">No rating history found. Has this user participated in any rated contests?</p>
      </div>
    );
  }

  const hasPrediction = predictionData && predictionData.length > 0;

  // Merge historical and forecast data
  let chartData = contests.map(c => ({
    date: c.date,
    newRating: c.newRating,
    rank: c.rank,
    contestName: c.contestName,
    delta: c.delta,
    isForecast: false
  }));

  if (hasPrediction) {
    const lastContest = contests[contests.length - 1];
    const lastRating = lastContest?.newRating || 0;
    
    // Set predictedRating and range on the last historical point to connect the lines
    const lastIdx = chartData.length - 1;
    if (lastIdx >= 0) {
      chartData[lastIdx].predictedRating = lastRating;
      chartData[lastIdx].range = [lastRating, lastRating];
    }
    
    predictionData.forEach(p => {
      chartData.push({
        date: `+${p.contestsAhead}`,
        predictedRating: p.predictedRating,
        delta: p.predictedDelta,
        range: [p.lowerBound, p.upperBound],
        isForecast: true,
        contestsAhead: p.contestsAhead
      });
    });
  }

  // Calculate chart boundaries
  const allRatings = [
    ...contests.map(c => c.newRating),
    ...(hasPrediction ? predictionData.flatMap(p => [p.lowerBound, p.upperBound]) : [])
  ];
  const minRating = Math.max(0, Math.min(...allRatings) - 150);
  const maxRating = Math.max(...allRatings) + 150;

  // Custom Tooltip component
  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      
      if (data.isForecast) {
        const [low, high] = data.range || [0, 0];
        return (
          <div className="bg-[#0d1424] border border-[#1e2d45] p-4 rounded-xl" style={{ boxShadow: '0 0 20px rgba(6,182,212,0.2)' }}>
            <p className="text-[#06b6d4] text-[12px] font-bold uppercase tracking-wider mb-1">Forecast</p>
            <p className="text-white text-[14px] font-bold leading-tight mb-2">Contest +{data.contestsAhead}</p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[13px]">
              <span className="text-[#64748b]">Predicted:</span>
              <span className="text-[#06b6d4] font-mono font-bold text-right">{data.predictedRating}</span>
              <span className="text-[#64748b]">Change:</span>
              <span className={`font-mono font-bold text-right ${data.delta >= 0 ? 'text-[#10b981]' : 'text-[#ef4444]'}`}>
                {data.delta >= 0 ? `+${data.delta}` : data.delta}
              </span>
              <span className="text-[#64748b]">Range (80%):</span>
              <span className="text-white font-mono text-right">{low}–{high}</span>
            </div>
          </div>
        );
      }

      const isPositive = data.delta >= 0;
      return (
        <div className="bg-[#0d1424] border border-[#1e2d45] p-4 rounded-xl" style={{ boxShadow: '0 0 20px rgba(16,185,129,0.2)' }}>
          <p className="text-[#64748b] text-[12px] font-medium mb-1">{data.date}</p>
          <p className="text-white text-[14px] font-bold leading-tight mb-2 max-w-[200px] truncate">{data.contestName}</p>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[13px]">
            <span className="text-[#64748b]">Rank:</span>
            <span className="text-white font-mono font-semibold text-right">{data.rank}</span>
            <span className="text-[#64748b]">Rating:</span>
            <span className="text-white font-mono font-bold text-right">{data.newRating}</span>
            <span className="text-[#64748b]">Change:</span>
            <span className={`font-mono font-bold text-right ${isPositive ? 'text-[#10b981]' : 'text-[#ef4444]'}`}>
              {isPositive ? `+${data.delta}` : data.delta}
            </span>
          </div>
        </div>
      );
    }
    return null;
  };

  // Rank boundaries
  const bands = [
    { y1: 0, y2: 1200, fill: '#808080', name: 'Newbie' },
    { y1: 1200, y2: 1400, fill: '#008000', name: 'Pupil' },
    { y1: 1400, y2: 1600, fill: '#03a89e', name: 'Specialist' },
    { y1: 1600, y2: 1900, fill: '#0000ff', name: 'Expert' },
    { y1: 1900, y2: 2100, fill: '#aa00aa', name: 'Candidate Master' },
    { y1: 2100, y2: 2400, fill: '#ff8c00', name: 'Master' },
    { y1: 2400, y2: 3000, fill: '#ff0000', name: 'Grandmaster' },
    { y1: 3000, y2: 4500, fill: '#ff0000', name: 'Legendary GM' }
  ];

  return (
    <div className="card p-6">
      <div className="flex items-center justify-between gap-4 mb-6 flex-wrap">
        <div>
          <h2 className="text-[22px] font-semibold text-[#f1f5f9]">Rating Journey</h2>
          <p className="text-[14px] text-[#64748b]">Contest performance over time</p>
        </div>
        
        {hasPrediction && (
          <div className="flex items-center gap-4 text-[12px] font-semibold tracking-wide">
            <div className="flex items-center gap-2 text-[#94a3b8]">
              <span className="w-4 h-0.5 bg-[#10b981] rounded"></span>
              <span>Historical</span>
            </div>
            <div className="flex items-center gap-2 text-[#94a3b8]">
              <span className="w-4 h-0.5 bg-[#06b6d4] border-t-2 border-dashed border-[#06b6d4] rounded"></span>
              <span>Predicted</span>
            </div>
          </div>
        )}
      </div>

      <div className="w-full h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1a2535" />
            <XAxis 
              dataKey="date" 
              stroke="#475569" 
              fontSize={11}
              tickLine={false}
              axisLine={false}
            />
            <YAxis 
              domain={[minRating, maxRating]} 
              stroke="#475569" 
              fontSize={11}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ stroke: '#243450', strokeWidth: 1, strokeDasharray: '4 4' }} />
            
            {/* Draw Rank Bands */}
            {bands.map((band, idx) => (
              <ReferenceArea
                key={idx}
                y1={band.y1}
                y2={band.y2}
                fill={band.fill}
                fillOpacity={0.03}
                strokeWidth={0}
              />
            ))}

            {/* Render the vertical divider line "Now" */}
            {hasPrediction && (
              <ReferenceLine
                x={contests[contests.length - 1]?.date}
                stroke="#243450"
                strokeDasharray="4 4"
                label={{ 
                  value: 'Now', 
                  fill: '#64748b', 
                  position: 'top', 
                  fontSize: 11,
                  fontWeight: '600'
                }}
              />
            )}

            {/* Shaded Area for Prediction Bounds */}
            {hasPrediction && (
              <Area
                type="monotone"
                dataKey="range"
                fill="#06b6d4"
                fillOpacity={0.08}
                stroke="none"
                connectNulls
              />
            )}

            {/* Historical Rating Line */}
            <Line
              type="monotone"
              dataKey="newRating"
              stroke="#10b981"
              strokeWidth={2}
              dot={{ r: 4, stroke: '#0d1424', strokeWidth: 1, fill: '#10b981' }}
              activeDot={{ r: 6, stroke: '#10b981', strokeWidth: 2, fill: '#0a0f1a', style: { filter: 'drop-shadow(0 0 8px rgba(16,185,129,0.6))' } }}
              animationDuration={800}
              connectNulls
            />

            {/* Predicted Rating Line */}
            {hasPrediction && (
              <Line
                type="monotone"
                dataKey="predictedRating"
                stroke="#06b6d4"
                strokeWidth={2}
                strokeDasharray="6 3"
                dot={{ r: 3, stroke: '#0d1424', strokeWidth: 1, fill: '#06b6d4' }}
                activeDot={{ r: 5, stroke: '#06b6d4', strokeWidth: 2, fill: '#0a0f1a' }}
                animationDuration={800}
                connectNulls
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
