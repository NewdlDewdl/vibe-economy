'use client';
import { useState, useEffect, useRef } from 'react';
import { Zap, Wallet, Trophy, MessageSquare, Code, Volume2, Activity, TrendingUp, Users, Sparkles } from 'lucide-react';
import VibeMeter from '@/components/VibeMeter';
import AppGenerator from '@/components/AppGenerator';
import Leaderboard from '@/components/Leaderboard';
import WalletCard from '@/components/WalletCard';
import RoastPlayer from '@/components/RoastPlayer';

interface VibeData {
  score: number;
  sentiment: 'positive' | 'neutral' | 'negative';
  label: string;
  recentEvents: Array<{
    id: string;
    user: string;
    message: string;
    vibe: string;
    timestamp: Date;
  }>;
}

export default function Home() {
  const [vibeData, setVibeData] = useState<VibeData>({
    score: 75,
    sentiment: 'positive',
    label: 'energetic',
    recentEvents: []
  });
  
  const [balance, setBalance] = useState(2.0);
  const [activeTab, setActiveTab] = useState('dashboard');
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    // Connect to WebSocket
    const ws = new WebSocket(process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:3000');
    wsRef.current = ws;

    ws.onopen = () => {
      console.log('Connected to Vibe Economy');
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'vibe_update') {
        setVibeData(prev => ({
          ...prev,
          score: data.score,
          sentiment: data.sentiment,
          label: data.label,
          recentEvents: [data.event, ...prev.recentEvents].slice(0, 10)
        }));
      }
      if (data.type === 'balance_update') {
        setBalance(data.balance);
      }
    };

    return () => ws.close();
  }, []);

  return (
    <div className="min-h-screen p-4 md:p-8 bg-gray-900 text-white">
      {/* Header */}
      <header className="mb-8 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="vibe-gradient p-3 rounded-xl glow bg-purple-600">
            <Sparkles className="w-8 h-8 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
              Vibe Economy
            </h1>
            <p className="text-gray-400">AI-Powered App Builder</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="bg-gray-800/50 px-4 py-2 rounded-lg flex items-center gap-2">
            <Wallet className="w-5 h-5 text-purple-400" />
            <span className="font-mono">{balance.toFixed(2)} SOL</span>
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="flex gap-2 mb-6 overflow-x-auto">
        {[
          { id: 'dashboard', label: 'Dashboard', icon: Activity },
          { id: 'generate', label: 'Generate App', icon: Code },
          { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
          { id: 'roasts', label: 'Vibe Roasts', icon: MessageSquare },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${
              activeTab === id
                ? 'bg-purple-600 text-white'
                : 'bg-gray-800/50 text-gray-400 hover:bg-gray-700'
            }`}
          >
            <Icon className="w-4 h-4" />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      {/* Main Content */}
      <main className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {activeTab === 'dashboard' && <VibeMeter data={vibeData} />}
          {activeTab === 'generate' && <AppGenerator />}
          {activeTab === 'leaderboard' && <Leaderboard />}
          {activeTab === 'roasts' && <RoastPlayer />}
        </div>
        <div className="space-y-6">
          <WalletCard balance={balance} />
        </div>
      </main>
    </div>
  );
}
