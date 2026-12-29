'use client'
import React, { useRef, useEffect, useState } from 'react';

interface EEGSample {
  timestamp?: number;
  alpha: number;
  beta: number;
  theta: number;
  delta?: number;
}

interface Props {
  data: EEGSample[];
  sessionDuration: number;
  darkMode?: boolean;
  className?: string;
}

const MeditationAnalysis: React.FC<Props> = ({
  data,
  sessionDuration,
  darkMode = true,
  className = ''
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const calculateMetrics = () => {
    if (!data.length) return {
      avgAlpha: 0,
      avgBeta: 0,
      avgTheta: 0,
      avgDelta: 0,
      deepestTheta: 0,
      consistency: 0,
      flowState: 0,
      statePercentages: {
        Relaxed: 0,
        Focused: 0,
        'Deep Meditation': 0,
        Drowsy: 0
      },
      mostFrequent: 'Relaxed',
      phases: []
    };

    // Calculate averages
    const avgAlpha = data.reduce((sum, s) => sum + s.alpha, 0) / data.length;
    const avgBeta = data.reduce((sum, s) => sum + s.beta, 0) / data.length;
    const avgTheta = data.reduce((sum, s) => sum + s.theta, 0) / data.length;
    const avgDelta = data.reduce((sum, s) => sum + (s.delta ?? 0), 0) / data.length;

    // Consistent state classification logic
    const classifyState = (alpha: number, beta: number, theta: number, delta: number) => {
      const values = { alpha, beta, theta, delta };
      const maxKey = Object.keys(values).reduce((a, b) => values[a as keyof typeof values] > values[b as keyof typeof values] ? a : b);

      switch (maxKey) {
        case 'alpha': return 'Relaxed';
        case 'beta': return 'Focused';
        case 'theta': return 'Deep Meditation';
        case 'delta': return 'Drowsy';
        default: return 'Relaxed';
      }
    };

    // Calculate state percentages for entire session
    const stateCounts = { Relaxed: 0, Focused: 0, 'Deep Meditation': 0, Drowsy: 0 };

    data.forEach(sample => {
      const state = classifyState(sample.alpha, sample.beta, sample.theta, sample.delta ?? 0);
      stateCounts[state]++;
    });

    const totalSamples = data.length;
    const statePercentages = {
      Relaxed: Math.round((stateCounts.Relaxed / totalSamples) * 100),
      Focused: Math.round((stateCounts.Focused / totalSamples) * 100),
      'Meditation': Math.round((stateCounts['Deep Meditation'] / totalSamples) * 100),
      Drowsy: Math.round((stateCounts.Drowsy / totalSamples) * 100)
    };

    // Most frequent state
    const mostFrequent = Object.entries(stateCounts).reduce((a, b) => a[1] > b[1] ? a : b)[0];

    // Create exactly 12 phases
    const phases: Array<{
      phase: string;
      alpha: number;
      theta: number;
      beta: number;
      delta: number;
      stateHeights: { relaxed: number; focused: number; deep: number; drowsy: number };
    }> = [];

    const numPhases = 12;
    const phaseLength = Math.ceil(data.length / numPhases);

    for (let i = 0; i < numPhases; i++) {
      const startIdx = i * phaseLength;
      const endIdx = Math.min(startIdx + phaseLength, data.length);
      const segment = data.slice(startIdx, endIdx);

      if (segment.length === 0) continue;

      const avgA = segment.reduce((sum, s) => sum + s.alpha, 0) / segment.length;
      const avgB = segment.reduce((sum, s) => sum + s.beta, 0) / segment.length;
      const avgT = segment.reduce((sum, s) => sum + s.theta, 0) / segment.length;
      const avgD = segment.reduce((sum, s) => sum + (s.delta ?? 0), 0) / segment.length;

      // Determine dominant phase
      const phaseName = classifyState(avgA, avgB, avgT, avgD).toLowerCase().replace(' ', '');

      // Calculate heights for stacked bars (normalize to 0-1 range)
      const total = avgA + avgB + avgT + avgD;
      const stateHeights = {
        relaxed: total > 0 ? avgA / total : 0,
        focused: total > 0 ? avgB / total : 0,
        deep: total > 0 ? avgT / total : 0,
        drowsy: total > 0 ? avgD / total : 0
      };

      phases.push({
        phase: phaseName,
        alpha: avgA,
        theta: avgT,
        beta: avgB,
        delta: avgD,
        stateHeights
      });
    }

    return {
      avgAlpha,
      avgBeta,
      avgTheta,
      avgDelta,
      statePercentages,
      mostFrequent,
      phases
    };
  };


  const metrics = calculateMetrics();
  const meditationScore = Math.min(100, Math.round((metrics.flowState ?? 0) * 100));

  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });

  // Set up resize observer to handle container size changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resizeObserver = new ResizeObserver(entries => {
      const { width, height } = entries[0].contentRect;
      setCanvasSize({ width, height });
    });

    resizeObserver.observe(canvas.parentElement!);

    return () => resizeObserver.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || !data.length || canvasSize.width === 0) return;

    // Canvas drawing units are device-independent pixels, so every measurement below is
    // derived from the root font size (1rem) to scale with the rest of the UI. Colours are read
    // from the theme tokens so the chart follows light/dark mode.
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const token = (name: string, fallback: string) =>
      getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;

    // Get device pixel ratio for crisp rendering on high-DPI displays
    const dpr = window.devicePixelRatio || 1;

    // Set canvas resolution to match display size
    canvas.width = canvasSize.width * dpr;
    canvas.height = canvasSize.height * dpr;

    // Scale the context to account for the higher resolution
    ctx.scale(dpr, dpr);

    const width = canvasSize.width;
    const height = canvasSize.height;
    const padding = 1.25 * rem;
    const barGap = 0.125 * rem;
    const barWidth = (width - padding * 2) / 12; // Fixed 12 phases
    const maxBarHeight = height - padding * 2;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Background
    ctx.fillStyle = token('--chip', '#1e293b');
    ctx.fillRect(0, 0, width, height);

    const stateColors = {
      relaxed: '#34d399',
      focused: '#f97316',
      deep: '#6366f1',
      drowsy: '#9ca3af'
    };

    metrics.phases.forEach((phase, i) => {
      const x = padding + i * barWidth;
      const baseY = height - padding;

      // Draw stacked bars
      let currentY = baseY;
      const states = ['drowsy', 'deep', 'focused', 'relaxed'] as const;

      states.forEach((state) => {
        const stateHeight = phase.stateHeights[state] * maxBarHeight * 0.8;

        if (stateHeight > barGap) {
          ctx.fillStyle = stateColors[state];
          ctx.beginPath();
          ctx.roundRect(x + barGap, currentY - stateHeight, barWidth - barGap * 2, stateHeight, barGap);
          ctx.fill();

          currentY -= stateHeight;
        }
      });
    });

    // Time labels
    ctx.fillStyle = token('--ink-muted', '#94a3b8');
    ctx.font = `${0.75 * rem}px ${getComputedStyle(canvas).fontFamily}`;
    ctx.textAlign = 'center';

    // Always use the exact duration passed from props
    const actualSessionDurationSeconds = sessionDuration * 60;

    const timePerPhase = actualSessionDurationSeconds / 12;

    for (let i = 0; i <= 12; i += 3) {
      const x = padding + (width - padding * 2) * (i / 12);
      const timeInSeconds = Math.round(timePerPhase * i);

      let timeLabel: string;
      if (timeInSeconds < 60) {
        timeLabel = `${timeInSeconds}s`;
      } else {
        const minutes = Math.floor(timeInSeconds / 60);
        const seconds = timeInSeconds % 60;
        timeLabel = seconds === 0 ? `${minutes}m` : `${minutes}m${seconds}s`;
      }

      ctx.fillText(timeLabel, x, height - 0.35 * rem);
    }
  }, [data, metrics.phases, sessionDuration, canvasSize, darkMode]);


  const getPhaseColor = (phase: string) => {
    switch (phase.toLowerCase()) {
      case 'relaxed': return 'bg-emerald-400';  // closest to mint green (#34d399)
      case 'focused': return 'bg-orange-500';   // close to vibrant orange (#f97316)
      case 'meditation': return 'bg-indigo-500';// close to electric blue (#6366f1)
      case 'drowsy': return 'bg-gray-400';      // close to cool gray (#9ca3af)
      default: return 'bg-slate-500';
    }
  };

  return (
    <div className={`flex h-full min-h-0 w-full flex-col gap-3 ${className}`}>
      {/* Phases canvas: takes whatever height the parent gives it */}
      <div className="flex flex-none items-center justify-between">
        <span className="text-sm font-semibold">Session Phases</span>
        <span className="text-xs text-ink-muted">{metrics.phases.length} phases detected</span>
      </div>
      <div className="relative min-h-0 flex-1">
        <canvas ref={canvasRef} className="absolute inset-0 block h-full w-full rounded-lg" />
      </div>

      {/* Legend */}
      <div className="grid flex-none grid-cols-4 gap-2">
        {Object.keys(metrics.statePercentages).map((state) => (
          <div key={state} className="flex items-center gap-2">
            <div className={`h-3 w-3 rounded-full ${getPhaseColor(state)}`}></div>
            <div className="text-xs text-ink-muted">{state}</div>
          </div>
        ))}
      </div>

      {/* Disclaimer */}
      <p className="flex-none rounded-lg bg-chip p-3 text-xs leading-relaxed text-ink-muted">
        CortEX application is an open-source free to use software designed to work with Neuro PlayGround Lite. It&apos;s is a wellness and research tool, not a medical application and should not be treated like one. There is no Warranty, you may use it on your own risk. You agree to the terms if you use the application.
      </p>
    </div>
  );
};

export default MeditationAnalysis;
