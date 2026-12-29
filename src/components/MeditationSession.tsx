// components/MeditationSession.tsx
"use client";

import { useState, useRef, useEffect } from 'react';
import { Minus, TrendingDown, TrendingUp } from 'lucide-react';
import { exportToPDF, SessionResultsType } from './SessionExport/exportToPDF';
import { DurationSelector } from './DurationSelector';
import type { SessionTrend } from './SessionResultsModal';
import { SessionInfo } from './CardInfo';

export const MeditationSession = ({
    onStartSession,
    connected,
    setShowResults,
    onEndSession,
    sessionData,
    sessionResults,
    setSessionResults,
    darkMode,
    renderSessionResults
}: {
    onStartSession: () => void;
    onEndSession: () => void;
    sessionData: { timestamp: number; alpha: number; beta: number; theta: number; delta: number; symmetry: number; bpm?: number; hrv?: number }[];
    darkMode: boolean;
    connected: boolean;
    setShowResults: React.Dispatch<React.SetStateAction<boolean>>;
    sessionResults?: {
        duration: number;
        averages: {
            alpha: number;
            beta: number;
            theta: number;
            delta: number;
            symmetry: number;
        };
        mentalState: string;
        stateDescription: string;
        focusScore: string;
        symmetry: string;
        data: {
            timestamp: number;
            alpha: number;
            beta: number;
            theta: number;
            delta: number;
            symmetry: number;
        }[];
        dominantBands: Record<string, number>;
        mostFrequent: string;
        convert: (ticks: number) => string;
        avgSymmetry: string;
        formattedDuration: string;
        statePercentages: Record<string, string>;
        goodMeditationPct: string;
        weightedEEGScore: number;
        averageHRV: number;    // ✅ new
        averageBPM: number;    // ✅ new
    } | null;

    setSessionResults: React.Dispatch<React.SetStateAction<{
        duration: number;
        averages: {
            alpha: number;
            beta: number;
            theta: number;
            delta: number;
            symmetry: number;
        };
        mentalState: string;
        stateDescription: string;
        focusScore: string;
        symmetry: string;
        data: {
            timestamp: number;
            alpha: number;
            beta: number;
            theta: number;
            delta: number;
            symmetry: number;
        }[];
        dominantBands: Record<string, number>;
        mostFrequent: string;
        convert: (ticks: number) => string;
        avgSymmetry: string;
        formattedDuration: string;
        statePercentages: Record<string, string>;
        goodMeditationPct: string;
        weightedEEGScore: number;
        averageHRV: number;    // ✅ new
        averageBPM: number;    // ✅ new
    } | null>>;

    renderSessionResults?: (results: {
        dominantBands: Record<string, number>;
        mostFrequent: string;
        convert: (ticks: number) => string;
        avgSymmetry: string;
        duration: string;
        averages: {
            alpha: number;
            beta: number;
            theta: number;
            delta: number;
            symmetry: number;
        };
        focusScore: string;
        statePercentages: Record<string, string>;
        goodMeditationPct: string;
        averageHRV: number;      // ✅ add this
        averageBPM: number;      // ✅ and this
        trends: SessionTrend[];
    }) => React.ReactNode;
}) => {
    const [isMeditating, setIsMeditating] = useState(false);
    const [duration, setDuration] = useState(3);
    const [timeLeft, setTimeLeft] = useState(0);
    const sessionStartTime = useRef<number | null>(null);
    const selectedGoalRef = useRef<string>('meditation');

    // Add this ref at the top with other refs
    const sessionSavedRef = useRef<boolean>(false);

    const startMeditation = () => {
        setIsMeditating(true);
        setTimeLeft(duration * 60);
        sessionStartTime.current = Date.now();
        sessionSavedRef.current = false; // Reset the flag for new session
        onStartSession();
    };

    const stopMeditation = () => {
        // Only allow stopping when timer reaches zero
        if (timeLeft > 0) return;

        setIsMeditating(false);
        const frozenData = sessionData.filter(d => sessionStartTime.current && d.timestamp >= sessionStartTime.current);
        analyzeSession(frozenData);
        onEndSession();
    };

    const analyzeSession = (data: typeof sessionData) => {
        if (!data.length) return;

        // Prevent duplicate analysis
        if (sessionResults) {
            console.log('Session already analyzed, skipping');
            return;
        }

        // Use the 'duration' state variable as the selected duration in minutes
        const selectedDurationMinutes = duration;
        const selectedDurationSeconds = selectedDurationMinutes * 60;
        const sessionDuration = `${selectedDurationMinutes} min`;


        const convert = (ticks: number) => ((ticks * 0.5) / 60).toFixed(2);

        const avgSymmetry = (
            data.reduce((sum, d) => sum + (d.symmetry ?? 0), 0) / data.length
        ).toFixed(3);

        const averages = {
            alpha: data.reduce((sum, d) => sum + d.alpha, 0) / data.length,
            beta: data.reduce((sum, d) => sum + d.beta, 0) / data.length,
            theta: data.reduce((sum, d) => sum + d.theta, 0) / data.length,
            delta: data.reduce((sum, d) => sum + d.delta, 0) / data.length,
            symmetry: data.reduce((sum, d) => sum + d.symmetry, 0) / data.length,
        };

        const totalPower = averages.alpha + averages.beta + averages.theta + averages.delta;
        const safeDiv = (v: number) => (totalPower > 0 ? (v / totalPower) * 100 : 0);

        const statePercentages = {
            Relaxed: safeDiv(averages.alpha).toFixed(1),
            Focused: safeDiv(averages.beta).toFixed(1),
            "Meditation": safeDiv(averages.theta).toFixed(1),
            Drowsy: safeDiv(averages.delta).toFixed(1),
        };

        const goodMeditationPct = totalPower > 0
            ? (((averages.alpha + averages.theta) / totalPower) * 100).toFixed(1)
            : "0.0";

        // Enhanced mental state determination with multiple criteria
        let mentalState = '';
        let stateDescription = '';

        // Calculate percentages for decision making
        const alphaPercent = (averages.alpha / totalPower) * 100;
        const betaPercent = (averages.beta / totalPower) * 100;
        const thetaPercent = (averages.theta / totalPower) * 100;
        const deltaPercent = (averages.delta / totalPower) * 100;

        // More nuanced state determination
        if (deltaPercent > 40) {
            mentalState = 'Drowsy';
            stateDescription = 'Your brain was in a very slow-wave state, indicating deep rest or sleepiness. Consider meditating when more alert.';
        } else if (thetaPercent > 35 && alphaPercent > 25) {
            mentalState = 'Deep Meditation';
            stateDescription = 'You achieved a profound meditative state with strong theta and alpha waves—excellent work.';
        } else if (thetaPercent > 30) {
            mentalState = 'Meditative';
            stateDescription = 'You entered a meditative state with good theta wave activity. This indicates deep focus and inner awareness.';
        } else if (alphaPercent > 35) {
            mentalState = 'Relaxed';
            stateDescription = 'Your mind was in a calm and relaxed state, ideal for stress relief and peaceful meditation.';
        } else if (alphaPercent > 25 && betaPercent < 40) {
            mentalState = 'Relaxed Focus';
            stateDescription = 'You maintained a balanced state of relaxed alertness—perfect for mindful meditation.';
        } else if (betaPercent > 45) {
            mentalState = 'Highly Focused';
            stateDescription = 'Your mind was very active and alert. While this shows engagement, try to gently soften your focus for deeper meditation.';
        } else if (betaPercent > 35) {
            mentalState = 'Focused';
            stateDescription = 'Your mind was in an active, alert state. This is natural for beginners—try directing attention to your breath.';
        } else {
            // Fallback based on dominant wave
            const mostFrequent = Object.entries(averages)
                .filter(([key]) => key !== "symmetry")
                .sort((a, b) => b[1] - a[1])[0][0];

            switch (mostFrequent) {
                case 'alpha':
                    mentalState = 'Relaxed';
                    stateDescription = 'Your mind was in a calm and relaxed state, ideal for meditation.';
                    break;
                case 'beta':
                    mentalState = 'Focused';
                    stateDescription = 'Your mind was active and alert—try to soften your focus for deeper states.';
                    break;
                case 'theta':
                    mentalState = 'Meditative';
                    stateDescription = 'You entered a meditative state—great progress.';
                    break;
                case 'delta':
                    mentalState = 'Drowsy';
                    stateDescription = 'Your brain was in a slow-wave state, indicating deep rest.';
                    break;
                default:
                    mentalState = 'Balanced';
                    stateDescription = 'You maintained a balanced mental state throughout the session.';
            }
        }

        const EEG_WEIGHTS: Record<string, Partial<Record<'alpha' | 'theta' | 'beta' | 'delta', number>>> = {
            meditation: { alpha: 0.4, theta: 0.6 },
            relaxation: { alpha: 0.7, theta: 0.3 },
            focus: { beta: 0.8, alpha: 0.2 },
            sleep: { delta: 1.0 },
        };

        const goal = selectedGoalRef.current;
        const goalWeights = EEG_WEIGHTS[goal] || {};
        const weightedEEGScore = Object.entries(goalWeights).reduce(
            (sum, [band, weight]) => sum + (weight ?? 0) * (averages[band as keyof typeof averages] || 0),
            0
        );
        const focusScore = ((averages.alpha + averages.theta) / (averages.beta + 0.001)).toFixed(2);

        const avg = (arr: number[]) => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;

        const bpmValues = data.map(d => d.bpm).filter(n => n !== undefined && n !== null) as number[];
        const hrvValues = data.map(d => d.hrv).filter(n => n !== undefined && n !== null) as number[];

        const averageHRV = Math.round(avg(hrvValues));
        const averageBPM = Math.round(avg(bpmValues));

        // Get the most frequent state for compatibility
        const mostFrequent = Object.entries(averages)
            .filter(([key]) => key !== "symmetry")
            .sort((a, b) => b[1] - a[1])[0][0];

        setSessionResults({
            duration: selectedDurationSeconds, // Use selected duration in seconds
            averages,
            mentalState,
            stateDescription,
            focusScore,
            symmetry: averages.symmetry > 0 ? 'Left hemisphere dominant' :
                averages.symmetry < 0 ? 'Right hemisphere dominant' : 'Balanced',
            data,
            dominantBands: {
                alpha: Math.round(averages.alpha * 1000),
                beta: Math.round(averages.beta * 1000),
                theta: Math.round(averages.theta * 1000),
                delta: Math.round(averages.delta * 1000),
            },
            mostFrequent,
            convert,
            avgSymmetry,
            formattedDuration: sessionDuration, // This should now show "1 min", "10 min", etc.
            statePercentages,
            goodMeditationPct,
            weightedEEGScore,
            averageHRV,
            averageBPM
        });
    };

    useEffect(() => {
        // Handle automatic session completion when timer reaches zero
        if (isMeditating && timeLeft === 0) {
            stopMeditation(); // Use the same function for consistency
        }
    }, [isMeditating, timeLeft]);

    useEffect(() => {
        // Handle countdown timer
        if (!isMeditating || timeLeft <= 0) return;

        const timer = setInterval(() => {
            setTimeLeft(prev => {
                if (prev <= 1) {
                    clearInterval(timer);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(timer);
    }, [isMeditating, timeLeft]);

    const progressPercentage = isMeditating ? ((duration * 60 - timeLeft) / (duration * 60)) * 100 : 0;


    const downloadSessionResults = (format: 'json' | 'csv' | 'pdf') => {
        if (!sessionResults) return;

        // Prepare common data for all formats
        const sessionDate = new Date().toISOString().split('T')[0];
        const filename = `meditation-session-${sessionDate}`;

        switch (format) {
            case 'json':
                downloadJSON(filename);
                break;
            case 'csv':
                downloadCSV(filename);
                break;
            case 'pdf':
                downloadPDF(filename);
                break;
        }
    };

    const downloadJSON = (filename: string) => {
        const downloadData = {
            sessionDate: new Date().toISOString(),
            duration: sessionResults?.formattedDuration,
            mentalState: sessionResults?.mentalState,
            stateDescription: sessionResults?.stateDescription,
            brainwaveAverages: {
                alpha: sessionResults?.averages.alpha,
                beta: sessionResults?.averages.beta,
                theta: sessionResults?.averages.theta,
                delta: sessionResults?.averages.delta,
                symmetry: sessionResults?.averages.symmetry
            },
            dominantBand: sessionResults?.mostFrequent,
            focusScore: sessionResults?.focusScore,
            statePercentages: sessionResults?.statePercentages,
            goodMeditationPercentage: sessionResults?.goodMeditationPct,
            brainSymmetry: sessionResults?.symmetry
        };

        const dataStr = JSON.stringify(downloadData, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);

        const link = document.createElement('a');
        link.download = `${filename}.json`;
        link.href = url;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const downloadCSV = (filename: string) => {
        // CSV header
        let csvContent = "Metric,Value\n";

        // Add session data rows
        csvContent += `Date,${new Date().toISOString()}\n`;
        csvContent += `Duration,${sessionResults?.formattedDuration}\n`;
        csvContent += `Mental State,${sessionResults?.mentalState}\n`;
        csvContent += `Focus Score,${sessionResults?.focusScore}\n`;
        csvContent += `Dominant Brainwave,${sessionResults?.mostFrequent}\n`;
        csvContent += `Brain Symmetry,${sessionResults?.symmetry}\n\n`;

        // Add brainwave averages
        csvContent += "Brainwave Averages,Value\n";
        csvContent += `Alpha,${sessionResults?.averages.alpha.toFixed(4)}\n`;
        csvContent += `Beta,${sessionResults?.averages.beta.toFixed(4)}\n`;
        csvContent += `Theta,${sessionResults?.averages.theta.toFixed(4)}\n`;
        csvContent += `Delta,${sessionResults?.averages.delta.toFixed(4)}\n\n`;

        // Add state percentages
        csvContent += "Mental State,Percentage\n";
        for (const [state, percentage] of Object.entries(sessionResults?.statePercentages || {})) {
            csvContent += `${state},${percentage}%\n`;
        }

        const dataBlob = new Blob([csvContent], { type: 'text/csv' });
        const url = URL.createObjectURL(dataBlob);

        const link = document.createElement('a');
        link.download = `${filename}.csv`;
        link.href = url;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const downloadPDF = (filename: string) => {
        if (!sessionResults) return;

        // Create a deep copy to prevent any reference issues
        const sessionResultsCopy = JSON.parse(JSON.stringify(sessionResults));
        exportToPDF(filename, sessionResultsCopy);
    };

    // Add this ref to manage data collection interval
    const dataCollectionIntervalRef = useRef<NodeJS.Timeout | null>(null);

    useEffect(() => {
        if (!isMeditating) {
            // Clear any ongoing data collection
            if (dataCollectionIntervalRef.current) {
                clearInterval(dataCollectionIntervalRef.current);
                dataCollectionIntervalRef.current = null;
            }
        }
    }, [isMeditating]);

    // Add this helper function
    const formatPhaseDuration = (durationInSeconds: number) => {
        const minutes = Math.floor(durationInSeconds / 60);
        const seconds = Math.round(durationInSeconds % 60);
        return `${minutes}m${seconds > 0 ? ` ${seconds}s` : ''}`;
    };

    // Modified useEffect to prevent duplicate saves with additional safeguards
    useEffect(() => {
        if (sessionResults && !sessionSavedRef.current) {
            const historyKey = "meditationHistory";
            const previousData = JSON.parse(localStorage.getItem(historyKey) || "[]");

            // Create a unique session ID based on timestamp and session start time
            const sessionId = `session_${sessionStartTime.current}_${Math.round(sessionResults.duration)}`;

            // Check if this exact session already exists
            const existingSession = previousData.find((session: any) =>
                session.sessionId === sessionId ||
                (session.timestamp === Date.now() &&
                    session.formattedDuration === sessionResults.formattedDuration &&
                    session.goodMeditationPct === sessionResults.goodMeditationPct)
            );

            if (existingSession) {
                console.log('Session already saved, skipping duplicate save');
                sessionSavedRef.current = true;
                return;
            }

            sessionSavedRef.current = true; // Mark as saved BEFORE the save operation

            const lightweightEntry = {
                sessionDate: new Date().toISOString().split('T')[0],
                sessionTime: new Date().toLocaleTimeString(),
                sessionId: sessionId,
                timestamp: Date.now(),

                formattedDuration: sessionResults.formattedDuration,
                goodMeditationPct: sessionResults.goodMeditationPct,
                focusScore: sessionResults.focusScore,
                mentalState: sessionResults.mentalState,
                averages: {
                    alpha: sessionResults.averages.alpha,
                    beta: sessionResults.averages.beta,
                    theta: sessionResults.averages.theta,
                    delta: sessionResults.averages.delta,
                    symmetry: sessionResults.averages.symmetry
                },
                averageHRV: sessionResults.averageHRV,
                averageBPM: sessionResults.averageBPM
            };

            const updatedHistory = [...previousData, lightweightEntry].slice(-5);

            try {
                localStorage.setItem(historyKey, JSON.stringify(updatedHistory));
                console.log(`Lightweight session saved! Total sessions: ${updatedHistory.length}`);
                console.log('Storage size:', JSON.stringify(updatedHistory).length, 'characters');
            } catch (e) {
                console.error('Storage failed:', e);
                try {
                    localStorage.setItem(historyKey, JSON.stringify([lightweightEntry]));
                } catch (e2) {
                    console.error('Critical storage failure:', e2);
                }
            }
        }
    }, [sessionResults]);

    // Helper function to get progress trends
    const getProgressTrends = () => {
        const historyKey = "meditationHistory";
        let history: any[] = [];
        try {
            history = JSON.parse(localStorage.getItem(historyKey) || "[]");
        } catch {
            history = [];
        }

        if (history.length < 2) return null;

        const recent = history.slice(-5); // Last 5 sessions
        const previous = history.slice(-10, -5); // Previous 5 sessions

        if (previous.length === 0) return null;

        const calculateAverage = (sessions: any[], key: string) => {
            return sessions.reduce((sum, session) => {
                if (key === 'goodMeditationPct') {
                    return sum + parseFloat(session[key]);
                }
                if (key === 'focusScore') {
                    return sum + parseFloat(session[key]);
                }
                if (key.includes('.')) {
                    const [parent, child] = key.split('.');
                    return sum + session[parent][child];
                }
                return sum + session[key];
            }, 0) / sessions.length;
        };

        const trends = {
            alpha: calculateAverage(recent, 'averages.alpha') - calculateAverage(previous, 'averages.alpha'),
            theta: calculateAverage(recent, 'averages.theta') - calculateAverage(previous, 'averages.theta'),
            beta: calculateAverage(recent, 'averages.beta') - calculateAverage(previous, 'averages.beta'),
            symmetry: calculateAverage(recent, 'averages.symmetry') - calculateAverage(previous, 'averages.symmetry'),
            goodMeditation: calculateAverage(recent, 'goodMeditationPct') - calculateAverage(previous, 'goodMeditationPct'),
            focusScore: calculateAverage(recent, 'focusScore') - calculateAverage(previous, 'focusScore'),
        };

        return trends;
    };

    // Function to get session statistics
    const getSessionStats = () => {
        const historyKey = "meditationHistory";
        let history: any[] = [];
        try {
            history = JSON.parse(localStorage.getItem(historyKey) || "[]");
        } catch {
            history = [];
        }

        const today = new Date().toISOString().split('T')[0];

        const todaySessions = history.filter((session: any) => session.sessionDate === today).length;
        const totalSessions = history.length;

        // Calculate current streak (consecutive days with sessions)
        let streak = 0;
        const uniqueDates = [...new Set(history.map((s: any) => s.sessionDate))].sort().reverse();

        for (let i = 0; i < uniqueDates.length; i++) {
            const date = uniqueDates[i];
            const daysDiff = Math.floor((new Date().getTime() - new Date(date as string).getTime()) / (1000 * 60 * 60 * 24));

            if (daysDiff === i) {
                streak++;
            } else {
                break;
            }
        }

        // Weekly and monthly stats
        const last7Days = history.filter((session: any) => {
            const sessionDate = new Date(session.timestamp);
            const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
            return sessionDate >= weekAgo;
        }).length;

        const last30Days = history.filter((session: any) => {
            const sessionDate = new Date(session.timestamp);
            const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
            return sessionDate >= monthAgo;
        }).length;

        return {
            todaySessions,
            totalSessions,
            streak,
            last7Days,
            last30Days,
            averageSessionsPerWeek: (last30Days / 4.3).toFixed(1)
        };
    };

    // Function to get improvement percentage for display
    const getImprovementText = (value: number, type: 'percentage' | 'score' = 'percentage') => {
        if (Math.abs(value) < 0.1) return { text: "Stable", icon: Minus, color: "text-blue-600 dark:text-blue-400" };

        const isPositive = value > 0;
        const absValue = Math.abs(value);
        const text = type === 'percentage'
            ? `${isPositive ? '+' : '-'}${absValue.toFixed(1)}%`
            : `${isPositive ? '+' : '-'}${absValue.toFixed(2)}`;

        return {
            text,
            icon: isPositive ? TrendingUp : TrendingDown,
            color: isPositive ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"
        };
    };

    const trends = sessionResults ? getProgressTrends() : null;
    const trendItems: SessionTrend[] = trends
        ? ([
            ['Meditation', getImprovementText(trends.goodMeditation)],
            ['Focus', getImprovementText(trends.focusScore, 'score')],
            ['Alpha', getImprovementText(trends.alpha * 100)],
            ['Theta', getImprovementText(trends.theta * 100)],
        ] as [string, ReturnType<typeof getImprovementText>][]).map(([label, t]) => ({ label, text: t.text, color: t.color, Icon: t.icon }))
        : [];

    // Share of the session completed, drawn as a thin bar under the clock.
    const progress = sessionResults ? 1 : isMeditating ? progressPercentage / 100 : 0;
    const clockText = isMeditating
        ? `${String(Math.floor(timeLeft / 60)).padStart(2, '0')}:${String(timeLeft % 60).padStart(2, '0')}`
        : sessionResults
            ? '00:00'
            : `${String(duration).padStart(2, '0')}:00`;
    const hintText = timeLeft > 0 ? 'No early stopping: ends at 00:00' : 'Session completed!';

    // One primary action that changes with the session state.
    const primary = isMeditating
        ? { label: timeLeft > 0 ? 'In progress' : 'End session', onClick: stopMeditation, disabled: timeLeft > 0 }
        : sessionResults
            ? { label: 'View results', onClick: () => setShowResults(true), disabled: false }
            : { label: 'Begin session', onClick: startMeditation, disabled: !connected };

    return (
        // Two columns that both span the card from its top padding to its bottom padding.
        // Left: title at the top, progress line at the bottom, clock centred between them.
        // Right: hover info on the title's line at the top right (like the other cards), then the
        // length selector and main button, one card gap below it, ending on the progress line.
        // Fixed shares of the card (6 : 5), so both columns keep the same proportions at any window size.
        <div className="grid w-full grid-cols-[6fr_5fr] gap-x-card">
            <div className="flex min-w-0 flex-col justify-between gap-inner">
                <h2 className="flex-none title-trim whitespace-nowrap font-display text-xl font-medium leading-none">Meditation session</h2>
                <div className="flex h-clock flex-none items-center justify-center pt-optical font-display text-clock font-medium leading-none tracking-tight">{clockText}</div>
                <div
                    role="progressbar"
                    aria-label="Session progress"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(progress * 100)}
                    className="h-1.5 w-full flex-none overflow-hidden rounded-full bg-track"
                >
                    <div
                        className="h-full rounded-full bg-brand transition-[width] duration-1000 ease-linear"
                        style={{ width: `${progress * 100}%` }}
                    />
                </div>
            </div>

            <div className="flex min-w-0 flex-col justify-between gap-card">
                {/* Info row: exactly the title's height (an invisible, zero-width copy of the title line), so the
                    icon sits on the title's line; the info opens under this row */}
                <div className="relative flex flex-none items-center justify-end">
                    <span aria-hidden="true" className="invisible w-0 overflow-hidden whitespace-nowrap title-trim font-display text-xl font-medium leading-none">M</span>
                    <SessionInfo />
                </div>
                <div className="flex flex-none flex-col gap-inner">
                    {/* One fixed-size slot: length selector, session hint or result actions share the same space, so the card never changes size. */}
                    <div className="grid min-w-0">
                        <div className={`col-start-1 row-start-1 ${isMeditating || sessionResults ? 'invisible' : ''}`}>
                            <DurationSelector
                                selectedDuration={duration}
                                onDurationChange={setDuration}
                                disabled={!connected || isMeditating || !!sessionResults}
                                darkMode={darkMode}
                            />
                        </div>
                        {isMeditating && (
                            <div role="status" className="col-start-1 row-start-1 flex items-center justify-center overflow-hidden text-center text-label leading-tight text-ink-muted">
                                {hintText}
                            </div>
                        )}
                        {sessionResults && !isMeditating && (
                            <div className="col-start-1 row-start-1 flex rounded-full hairline border-edge-strong bg-chip p-optical">
                                <button
                                    type="button"
                                    onClick={() => downloadSessionResults('pdf')}
                                    className="min-h-control min-w-0 flex-auto cursor-pointer whitespace-nowrap rounded-full px-1 text-label font-semibold text-ink hover:bg-panel"
                                >
                                    Save PDF
                                </button>
                                {renderSessionResults && renderSessionResults({
                                    dominantBands: sessionResults.dominantBands,
                                    mostFrequent: sessionResults.mostFrequent,
                                    convert: sessionResults.convert,
                                    avgSymmetry: sessionResults.avgSymmetry,
                                    duration: sessionResults.formattedDuration,
                                    averages: sessionResults.averages,
                                    focusScore: sessionResults.focusScore,
                                    statePercentages: sessionResults.statePercentages,
                                    goodMeditationPct: sessionResults.goodMeditationPct,
                                    averageHRV: sessionResults.averageHRV,
                                    averageBPM: sessionResults.averageBPM,
                                    trends: trendItems,
                                })}
                            </div>
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={primary.onClick}
                        disabled={primary.disabled}
                        title={!connected && !isMeditating && !sessionResults ? 'Connect your device to begin' : undefined}
                        className={`h-button w-full flex-none whitespace-nowrap rounded-full hairline px-6 text-body font-bold ${primary.disabled
                            ? 'cursor-not-allowed border-edge-strong bg-chip text-ink-muted'
                            : 'cursor-pointer border-btn bg-btn text-btn-fg hover:opacity-90'}`}
                    >
                        {primary.label}
                    </button>
                </div>
            </div>
        </div>
    );
};
