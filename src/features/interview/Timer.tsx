
import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';
import './Timer.css';

interface TimerProps {
    isActive: boolean;
}

export default function Timer({ isActive }: TimerProps) {
    const [seconds, setSeconds] = useState(0);

    useEffect(() => {
        let interval: any = null;
        if (isActive) {
            interval = setInterval(() => {
                setSeconds((prev) => prev + 1);
            }, 1000);
        } else if (!isActive && seconds !== 0) {
            clearInterval(interval);
        }
        return () => clearInterval(interval);
    }, [isActive, seconds]);

    const formatTime = (totalSeconds: number) => {
        const mins = Math.floor(totalSeconds / 60);
        const secs = totalSeconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    return (
        <div className="timer-container">
            <Clock size={16} className="timer-icon" />
            <span className="timer-text">{formatTime(seconds)}</span>
        </div>
    );
}
