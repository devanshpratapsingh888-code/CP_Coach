import { createCanvas } from 'canvas';

// Helper to convert hex to RGB object
function hexToRgb(hex) {
  const shorthandRegex = /^#?([a-f\d])([a-f\d])([a-f\d])$/i;
  const fullHex = hex.replace(shorthandRegex, (m, r, g, b) => r + r + g + g + b + b);
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(fullHex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : { r: 128, g: 128, b: 128 };
}

// Helper to color-code rating ranks based on standard Codeforces ranks
function getRankColor(rating) {
  const r = Number(rating) || 0;
  if (r === 0) return '#94a3b8'; // unrated -> grey
  if (r < 1200) return '#808080'; // newbie -> grey
  if (r < 1400) return '#10b981'; // pupil -> green
  if (r < 1600) return '#03a89e'; // specialist -> cyan
  if (r < 1900) return '#3b82f6'; // expert -> blue
  if (r < 2200) return '#aa00aa'; // candidate master -> purple
  if (r < 2400) return '#ff8c00'; // master -> orange
  return '#ff0000'; // grandmaster -> red
}

// Rounded rectangle helper
function drawRoundRect(ctx, x, y, w, h, r, fill, stroke, strokeWidth = 1) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = strokeWidth;
    ctx.stroke();
  }
}

/**
 * Generate a visual 900x500 PNG stat card styled exactly like the Performance Dashboard
 * @param {string} handle - Codeforces handle
 * @param {object} stats - aggregated profile stats
 * @returns {Promise<Buffer>} PNG buffer
 */
export async function generateShareCard(handle, stats) {
  const canvas = createCanvas(900, 500);
  const ctx = canvas.getContext('2d');

  const safeStats = {
    currentRating: stats?.currentRating || 0,
    maxRating: stats?.maxRating || 0,
    rank: stats?.rank || 'unrated',
    totalSolved: stats?.totalSolved || 0,
    contestCount: stats?.contestCount || 0,
    streak: stats?.streak || 0,
    weakTags: stats?.weakTags || [],
    strongTags: stats?.strongTags || [],
    ratingHistory: stats?.ratingHistory || []
  };

  const rankColor = getRankColor(safeStats.currentRating);
  const rgb = hexToRgb(rankColor);

  // 1. Fill Solid Dark Background
  ctx.fillStyle = '#0e121a';
  ctx.fillRect(0, 0, 900, 500);

  // Outer subtle boundary frame
  drawRoundRect(ctx, 5, 5, 890, 490, 16, null, '#1e2633', 1);

  // 2. Global Top Header
  // Logo icon
  ctx.fillStyle = '#10b981';
  ctx.beginPath();
  ctx.arc(38, 30, 6, 0, 2 * Math.PI);
  ctx.fill();
  ctx.strokeStyle = '#0e121a';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Outer circle ring
  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(38, 30, 9, 0, 2 * Math.PI);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 13px "Segoe UI", "Inter", sans-serif';
  ctx.fillText('PERFORMANCE DASHBOARD', 58, 35);

  // User badge at top right
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 11px "Segoe UI", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(handle.toUpperCase(), 825, 29);
  ctx.fillStyle = rankColor;
  ctx.font = 'bold 9.5px "Segoe UI", sans-serif';
  ctx.fillText(safeStats.rank.toUpperCase(), 825, 41);
  ctx.textAlign = 'left'; // restore

  // Top right avatar placeholder
  ctx.fillStyle = '#1e2633';
  ctx.beginPath();
  ctx.arc(848, 33, 14, 0, 2 * Math.PI);
  ctx.fill();
  ctx.fillStyle = rankColor;
  ctx.font = 'bold 10px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(handle.slice(0, 2).toUpperCase(), 848, 37);
  ctx.textAlign = 'left';

  // --- PANEL 1: PROFILE CARD (Top Left, x: 30, y: 65, w: 340, h: 260) ---
  const p1X = 30;
  const p1Y = 65;
  const p1W = 340;
  const p1H = 260;

  drawRoundRect(ctx, p1X, p1Y, p1W, p1H, 12, '#121722', '#1b2230', 1);

  // Handle Name
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 32px "Segoe UI", "Inter", sans-serif';
  ctx.fillText(handle, p1X + 25, p1Y + 50);

  // Star Circle Icon next to handle
  ctx.fillStyle = '#10b981';
  ctx.beginPath();
  ctx.arc(p1X + p1W - 45, p1Y + 38, 16, 0, 2 * Math.PI);
  ctx.fill();
  // Draw small star shape inside
  ctx.fillStyle = '#0e121a';
  ctx.font = 'bold 14px "Segoe UI"';
  ctx.textAlign = 'center';
  ctx.fillText('★', p1X + p1W - 45, p1Y + 43);
  ctx.textAlign = 'left';

  // Rank badge
  ctx.font = 'bold 9.5px "Segoe UI", sans-serif';
  const labelW = ctx.measureText(safeStats.rank.toUpperCase()).width;
  drawRoundRect(ctx, p1X + 25, p1Y + 62, labelW + 16, 18, 4, '#1b2230');
  ctx.fillStyle = rankColor;
  ctx.fillText(safeStats.rank.toUpperCase(), p1X + 33, p1Y + 74);

  // Rating and Peak side-by-side
  ctx.fillStyle = '#64748b';
  ctx.font = 'bold 10px "Segoe UI", sans-serif';
  ctx.fillText('RATING', p1X + 25, p1Y + 115);
  ctx.fillText('PEAK', p1X + 135, p1Y + 115);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px "Segoe UI", sans-serif';
  ctx.fillText(safeStats.currentRating.toString(), p1X + 25, p1Y + 148);
  ctx.fillText(safeStats.maxRating.toString(), p1X + 135, p1Y + 148);

  // 3 Stats progress boxes
  const drawProgressBox = (x, value, label, isLast = false) => {
    drawRoundRect(ctx, x, p1Y + 175, 85, 60, 8, '#181e2b', '#222b3d', 1);

    // Value
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(value, x + 42.5, p1Y + 203);

    // Label
    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 9px "Segoe UI", sans-serif';
    ctx.fillText(label.toUpperCase(), x + 42.5, p1Y + 221);

    // Progress Bar
    ctx.strokeStyle = '#1e2633';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(x + 15, p1Y + 228);
    ctx.lineTo(x + 85 - 15, p1Y + 228);
    ctx.stroke();

    ctx.strokeStyle = isLast ? '#f87171' : '#10b981'; // last is red streak, others are green
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(x + 15, p1Y + 228);
    ctx.lineTo(x + 15 + (85 - 30) * 0.65, p1Y + 228); // mock progress 65%
    ctx.stroke();

    ctx.textAlign = 'left';
  };

  drawProgressBox(p1X + 25, safeStats.totalSolved.toString(), 'Solved');
  drawProgressBox(p1X + 125, safeStats.contestCount.toString(), 'Contests');
  drawProgressBox(p1X + 225, safeStats.streak.toString(), 'Streak', true);


  // --- PANEL 2: RATING PROGRESSION (Top Right, x: 390, y: 65, w: 480, h: 260) ---
  const p2X = 390;
  const p2Y = 65;
  const p2W = 480;
  const p2H = 260;

  drawRoundRect(ctx, p2X, p2Y, p2W, p2H, 12, '#121722', '#1b2230', 1);

  // Label
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px "Segoe UI", sans-serif';
  ctx.fillText('RATING PROGRESSION', p2X + 25, p2Y + 32);

  ctx.fillStyle = '#64748b';
  ctx.font = '500 9.5px "Segoe UI", sans-serif';
  ctx.fillText('Session tracking active • Real-time sync', p2X + 25, p2Y + 46);

  // Tabs on the right
  ctx.fillStyle = '#181e2b';
  drawRoundRect(ctx, p2X + p2W - 120, p2Y + 20, 95, 24, 6, '#181e2b');
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 9px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('1M', p2X + p2W - 105, p2Y + 35);
  ctx.fillStyle = '#64748b';
  ctx.fillText('6M', p2X + p2W - 73, p2Y + 35);
  ctx.fillText('ALL', p2X + p2W - 43, p2Y + 35);
  ctx.textAlign = 'left';

  // Live Performance monitor label at bottom left
  ctx.fillStyle = '#10b981';
  ctx.beginPath();
  ctx.arc(p2X + 28, p2Y + p2H - 25, 3.5, 0, 2 * Math.PI);
  ctx.fill();
  ctx.fillStyle = '#64748b';
  ctx.font = 'bold 9px "Segoe UI", sans-serif';
  ctx.fillText('LIVE PERFORMANCE MONITOR', p2X + 38, p2Y + p2H - 22);

  // Sparkline Chart Draw logic
  const chartX = p2X + 25;
  const chartY = p2Y + 65;
  const chartW = p2W - 50;
  const chartH = 135;

  const points = safeStats.ratingHistory.slice(-15);
  const ratingsArray = points.map(pt => pt.newRating || pt.rating || 0).filter(r => r > 0);

  if (ratingsArray.length > 0) {
    let minR = Math.min(...ratingsArray, 800);
    let maxR = Math.max(...ratingsArray, 1500);
    if (minR === maxR) {
      minR -= 200;
      maxR += 200;
    }
    const span = maxR - minR;
    const yPad = span * 0.15;
    const rangeMin = minR - yPad;
    const rangeMax = maxR + yPad;

    const getCoords = (idx, ratingVal) => {
      const cx = chartX + (idx / Math.max(1, points.length - 1)) * chartW;
      const cy = chartY + chartH - ((ratingVal - rangeMin) / (rangeMax - rangeMin)) * chartH;
      return { x: cx, y: cy };
    };

    // Draw Grid Lines (1200, 1400, 1600)
    const gridT = [1200, 1400, 1600];
    gridT.forEach(t => {
      if (t >= rangeMin && t <= rangeMax) {
        const ty = chartY + chartH - ((t - rangeMin) / (rangeMax - rangeMin)) * chartH;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.025)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(chartX, ty);
        ctx.lineTo(chartX + chartW, ty);
        ctx.stroke();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.font = '8px monospace';
        ctx.fillText(t.toString(), chartX + chartW - 24, ty - 3);
      }
    });

    const mappedPoints = points.map((pt, i) => {
      const val = pt.newRating || pt.rating || 0;
      return getCoords(i, val);
    });

    // Draw Gradient Area under sparkline
    ctx.beginPath();
    ctx.moveTo(mappedPoints[0].x, mappedPoints[0].y);
    for (let i = 1; i < mappedPoints.length; i++) {
      ctx.lineTo(mappedPoints[i].x, mappedPoints[i].y);
    }
    ctx.lineTo(chartX + chartW, chartY + chartH);
    ctx.lineTo(chartX, chartY + chartH);
    ctx.closePath();

    const chartGrad = ctx.createLinearGradient(0, chartY, 0, chartY + chartH);
    chartGrad.addColorStop(0, 'rgba(16, 185, 129, 0.12)');
    chartGrad.addColorStop(1, 'rgba(16, 185, 129, 0)');
    ctx.fillStyle = chartGrad;
    ctx.fill();

    // Draw main glow sparkline
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(mappedPoints[0].x, mappedPoints[0].y);
    for (let i = 1; i < mappedPoints.length; i++) {
      ctx.lineTo(mappedPoints[i].x, mappedPoints[i].y);
    }
    ctx.stroke();

    // Draw history tiny dots
    mappedPoints.slice(0, -1).forEach(p => {
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2, 0, 2 * Math.PI);
      ctx.fill();
    });

    // Draw last glowing dot
    const lastP = mappedPoints[mappedPoints.length - 1];
    ctx.fillStyle = '#10b981';
    ctx.shadowColor = '#10b981';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(lastP.x, lastP.y, 5, 0, 2 * Math.PI);
    ctx.fill();
    ctx.shadowBlur = 0; // reset
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(lastP.x, lastP.y, 5, 0, 2 * Math.PI);
    ctx.stroke();
  }

  // Next Rating display on bottom right
  let nextRatingChange = "+42";
  if (ratingsArray.length >= 2) {
    const lastChange = ratingsArray[ratingsArray.length - 1] - ratingsArray[ratingsArray.length - 2];
    if (lastChange > 0) nextRatingChange = `+${Math.round(lastChange * 0.8)}`;
    else nextRatingChange = `+15`;
  }

  ctx.fillStyle = '#64748b';
  ctx.font = 'bold 8.5px "Segoe UI", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('ESTIMATED NEXT RATING', p2X + p2W - 25, p2Y + p2H - 30);
  ctx.fillStyle = '#10b981';
  ctx.font = 'bold 15px "Segoe UI", sans-serif';
  ctx.fillText(`${nextRatingChange} ▲`, p2X + p2W - 25, p2Y + p2H - 12);
  ctx.textAlign = 'left'; // restore


  // --- PANEL 3: WEAK TOPICS (Bottom Left, x: 30, y: 345, w: 300, h: 125) ---
  const p3X = 30;
  const p3Y = 345;
  const p3W = 300;
  const p3H = 125;

  drawRoundRect(ctx, p3X, p3Y, p3W, p3H, 12, '#121722', '#1b2230', 1);

  // Label Icon & Title
  // Draw mini chart icon (red)
  ctx.strokeStyle = '#f87171';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(p3X + 25, p3Y + 28);
  ctx.lineTo(p3X + 31, p3Y + 34);
  ctx.lineTo(p3X + 37, p3Y + 26);
  ctx.lineTo(p3X + 43, p3Y + 32);
  ctx.stroke();
  
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px "Segoe UI", sans-serif';
  ctx.fillText('WEAK TOPICS', p3X + 53, p3Y + 31);

  // Tag Pill
  let firstWeakName = 'GREEDY';
  if (safeStats.weakTags.length > 0) {
    firstWeakName = typeof safeStats.weakTags[0] === 'string' 
      ? safeStats.weakTags[0] 
      : (safeStats.weakTags[0].tag || 'GREEDY');
  }
  ctx.font = 'bold 10px "Segoe UI", sans-serif';
  const tagTextWidth = ctx.measureText(firstWeakName.toUpperCase()).width;
  drawRoundRect(ctx, p3X + 25, p3Y + 45, tagTextWidth + 20, 22, 5, 'rgba(239, 68, 68, 0.1)', 'rgba(239, 68, 68, 0.25)', 1);
  ctx.fillStyle = '#f87171';
  ctx.fillText(firstWeakName.toUpperCase(), p3X + 35, p3Y + 59);

  // AI Recommendation Quote Box
  let aiRec = "Focus on Exchange Argument proofs for your next 5 greedy sessions.";
  if (safeStats.weakTags.length > 0) {
    const firstWeak = firstWeakName.toLowerCase();
    if (firstWeak.includes('greedy')) {
      aiRec = "Focus on Exchange Argument proofs for your next 5 greedy sessions.";
    } else if (firstWeak.includes('dp') || firstWeak.includes('dynamic')) {
      aiRec = "Master state definition and transition relations on 1D/2D grids.";
    } else if (firstWeak.includes('graph')) {
      aiRec = "Practice graph traversals (BFS/DFS) and cycle detection.";
    } else if (firstWeak.includes('math')) {
      aiRec = "Revisit modular arithmetic, GCD properties, and prime sieves.";
    } else {
      aiRec = `Dedicate study time to ${firstWeak} tutorials and basic patterns.`;
    }
  }

  // Label AI Recommendation
  ctx.fillStyle = '#64748b';
  ctx.font = 'bold 8px "Segoe UI", sans-serif';
  ctx.fillText('AI RECOMMENDATION', p3X + 25, p3Y + 84);

  // Quote container
  drawRoundRect(ctx, p3X + 25, p3Y + 90, p3W - 50, 26, 4, '#181e2b');
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'italic 8.5px "Segoe UI", sans-serif';
  ctx.fillText(`"${aiRec}"`, p3X + 33, p3Y + 106);


  // --- PANEL 4: STRENGTHS (Bottom Right, x: 350, y: 345, w: 520, h: 125) ---
  const p4X = 350;
  const p4Y = 345;
  const p4W = 520;
  const p4H = 125;

  drawRoundRect(ctx, p4X, p4Y, p4W, p4H, 12, '#121722', '#1b2230', 1);

  // Lightning Icon & Label
  ctx.fillStyle = '#10b981';
  ctx.font = 'bold 12px "Segoe UI"';
  ctx.fillText('⚡', p4X + 22, p4Y + 31);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px "Segoe UI", sans-serif';
  ctx.fillText('STRENGTHS', p4X + 40, p4Y + 30);

  // 3 Horizontal Strengths Bars side-by-side
  const defaultStrengths = [
    { tag: 'implementation', solveRate: 85 },
    { tag: 'math', solveRate: 72 },
    { tag: 'brute force', solveRate: 91 }
  ];

  const actualStrengths = safeStats.strongTags.slice(0, 3).map((tagObj, i) => {
    const tagName = typeof tagObj === 'string' ? tagObj : (tagObj.tag || '');
    const rate = typeof tagObj === 'object' ? (tagObj.solveRate || defaultStrengths[i]?.solveRate || 75) : (defaultStrengths[i]?.solveRate || 75);
    return { tag: tagName, solveRate: rate };
  });

  // Ensure we have 3 items
  while (actualStrengths.length < 3) {
    actualStrengths.push(defaultStrengths[actualStrengths.length] || { tag: 'sorting', solveRate: 70 });
  }

  const barW = 145;
  const drawStrengthBar = (x, tag, rate) => {
    ctx.fillStyle = '#a1a1aa';
    ctx.font = 'bold 9px "Segoe UI", sans-serif';
    ctx.fillText(tag.toUpperCase(), x, p4Y + 54);

    ctx.fillStyle = '#10b981';
    ctx.textAlign = 'right';
    ctx.fillText(`${rate}%`, x + barW, p4Y + 54);
    ctx.textAlign = 'left';

    // Progress Bar Track
    drawRoundRect(ctx, x, p4Y + 60, barW, 4, 2, '#181e2b');
    // Filled Progress Bar
    drawRoundRect(ctx, x, p4Y + 60, barW * (rate / 100), 4, 2, '#10b981');
  };

  drawStrengthBar(p4X + 22, actualStrengths[0].tag, actualStrengths[0].solveRate);
  drawStrengthBar(p4X + 187, actualStrengths[1].tag, actualStrengths[1].solveRate);
  drawStrengthBar(p4X + 352, actualStrengths[2].tag, actualStrengths[2].solveRate);

  // Sub panel metrics at bottom: Avg Time & Accuracy
  // Box 1: Avg Time
  drawRoundRect(ctx, p4X + 22, p4Y + 80, 220, 32, 6, '#181e2b');
  // Clock Icon (Green)
  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(p4X + 38, p4Y + 96, 6, 0, 2 * Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(p4X + 38, p4Y + 92);
  ctx.lineTo(p4X + 38, p4Y + 96);
  ctx.lineTo(p4X + 42, p4Y + 96);
  ctx.stroke();

  ctx.fillStyle = '#64748b';
  ctx.font = 'bold 8px "Segoe UI", sans-serif';
  ctx.fillText('AVG TIME', p4X + 54, p4Y + 93);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px monospace';
  ctx.fillText('14m 22s', p4X + 54, p4Y + 105);

  // Box 2: Accuracy
  drawRoundRect(ctx, p4X + 262, p4Y + 80, 220, 32, 6, '#181e2b');
  // Check Circle Icon (Red/Pink)
  ctx.strokeStyle = '#f87171';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(p4X + 278, p4Y + 96, 6, 0, 2 * Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(p4X + 275, p4Y + 96);
  ctx.lineTo(p4X + 277, p4Y + 98);
  ctx.lineTo(p4X + 281, p4Y + 93);
  ctx.stroke();

  ctx.fillStyle = '#64748b';
  ctx.font = 'bold 8px "Segoe UI", sans-serif';
  ctx.fillText('ACCURACY', p4X + 294, p4Y + 93);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px monospace';
  ctx.fillText('68.4%', p4X + 294, p4Y + 105);

  return canvas.toBuffer('image/png');
}
