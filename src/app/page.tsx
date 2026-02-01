'use client';

import { useState } from 'react';
import { parseKakaoTalk, ChatMessage } from '@/lib/parser';
import { analyzeChat, MemberStats } from '@/lib/analyzer';

export default function Home() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [stats, setStats] = useState<MemberStats[]>([]);
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResults, setAiResults] = useState<{ [key: string]: string } | null>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setAiResults(null); // Reset previous ID results
    const text = await file.text();

    try {
      const { messages, members, error } = parseKakaoTalk(text);
      if (messages.length === 0) {
        alert(`0 messages parsed! \n\nHere are the lines that failed to match:\n${error}\n\nPlease copy this and show it to the developer!`);
      }
      const computedStats = analyzeChat(messages, members);

      setMessages(messages);
      setStats(computedStats);
    } catch (err) {
      console.error(err);
      alert("Failed to parse file.");
    } finally {
      setLoading(false);
    }
  };

  const handleAiAnalysis = async () => {
    if (stats.length === 0) return;
    setAiLoading(true);
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stats })
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setAiResults(data.result);
    } catch (e: any) {
      alert("AI Analysis Failed: " + e.message);
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-neutral-900 text-white p-8">
      <div className="max-w-4xl mx-auto space-y-12">

        {/* Header */}
        <section className="text-center space-y-4">
          <h1 className="text-5xl font-bold bg-gradient-to-r from-yellow-400 to-orange-500 bg-clip-text text-transparent">
            KakaoTalk Analyzer
          </h1>
          <p className="text-neutral-400 text-lg">
            Who is the <b>Talkative One</b>? Who is the <b>Night Owl</b>? <br />
            Upload your chat log to find out. (100% Private)
          </p>
        </section>

        {/* Upload Zone */}
        <div className="border-2 border-dashed border-neutral-700 rounded-2xl p-12 text-center hover:border-yellow-500 transition-colors cursor-pointer bg-neutral-800/50">
          <input
            type="file"
            accept=".txt"
            className="hidden"
            id="fileInput"
            onChange={handleFileUpload}
          />
          <label htmlFor="fileInput" className="cursor-pointer block w-full h-full">
            <div className="text-4xl mb-4">📂</div>
            <h3 className="text-xl font-semibold mb-2">Drop your *.txt file here</h3>
            <p className="text-neutral-500 text-sm">
              Export from KakaoTalk App &gt; Settings &gt; Export Messages
            </p>
          </label>
        </div>

        {/* Results Preview */}
        {loading && <div className="text-center animate-pulse">Analyzing...</div>}

        {stats.length > 0 && !loading && (
          <div className="flex justify-center mb-8">
            <button
              onClick={handleAiAnalysis}
              disabled={aiLoading}
              className="px-6 py-3 bg-gradient-to-r from-purple-500 to-indigo-600 rounded-full font-bold shadow-lg hover:scale-105 transition-transform disabled:opacity-50"
            >
              {aiLoading ? "Asking Gemini... ✨" : "Analyze with AI (Gemini) 🤖"}
            </button>
          </div>
        )}

        {stats.length > 0 && (
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {stats.map((stat) => (
              <div key={stat.name} className="bg-neutral-800 rounded-xl p-6 border border-neutral-700 hover:scale-105 transition-transform">
                <div className="flex justify-between items-start mb-4">
                  <h3 className="font-bold text-xl truncate" title={stat.name}>{stat.name}</h3>
                  <div className="text-xs text-neutral-500">#{stat.messageCount} msgs</div>
                </div>

                {/* AI Result Section */}
                {aiResults && aiResults[stat.name] && (
                  <div className="mb-4 p-3 bg-indigo-900/30 border border-indigo-500/30 rounded-lg text-sm text-indigo-200">
                    <span className="font-bold text-xs uppercase tracking-wider block mb-1 text-indigo-400">AI Personality</span>
                    {aiResults[stat.name]}
                  </div>
                )}

                <div className="flex flex-wrap gap-2 mt-4">
                  {stat.characteristics.map(char => (
                    <span key={char} className="px-3 py-1 bg-yellow-500/20 text-yellow-300 text-xs rounded-full font-medium border border-yellow-500/30">
                      {char}
                    </span>
                  ))}
                  {stat.characteristics.length === 0 && (
                    <span className="px-3 py-1 bg-neutral-700 text-neutral-400 text-xs rounded-full">
                      Normal 😐
                    </span>
                  )}
                </div>

                <div className="mt-6 space-y-2 text-sm text-neutral-400">
                  <div className="flex justify-between">
                    <span>Avg Length</span>
                    <span className="text-white">{stat.averageLength} chars</span>
                  </div>
                </div>
              </div>
            ))}
          </section>
        )}
      </div>
    </main>
  );
}
