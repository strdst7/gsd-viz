import React, { useState, useEffect, useMemo } from 'react';
import {
  fetchProvenanceFeed,
  type ProvenanceEvent,
  type HarnessType,
  type ProvenanceFeedResponse,
} from '../../lib/provenance-api.ts';
import { HarnessBadge } from './HarnessBadge.tsx';
import { playTelemetrySound } from '../wipeout/telemetry-sound.ts';
import {
  GitCommit,
  RefreshCw,
  Search,
  Filter,
  Calendar,
  Layers,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';

export const FlightRecorderView: React.FC = () => {
  const [feed, setFeed] = useState<ProvenanceFeedResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedHarness, setSelectedHarness] = useState<HarnessType | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const loadFeed = async (force: boolean = false) => {
    try {
      setLoading(true);
      const data = await fetchProvenanceFeed(force);
      setFeed(data);
    } catch (err) {
      console.error('Failed to load provenance feed:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFeed();
  }, []);

  const filteredEvents = useMemo(() => {
    if (!feed?.events) return [];
    return feed.events.filter((evt) => {
      const matchHarness = selectedHarness === 'all' || evt.harness === selectedHarness;
      const q = searchQuery.toLowerCase();
      const matchQuery =
        !q ||
        evt.subject.toLowerCase().includes(q) ||
        evt.shortHash.toLowerCase().includes(q) ||
        evt.author.toLowerCase().includes(q) ||
        (evt.phase && evt.phase.includes(q));
      return matchHarness && matchQuery;
    });
  }, [feed, selectedHarness, searchQuery]);

  return (
    <div className="flex flex-col h-full w-full overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)] select-none">
      {/* Top Telemetry Header */}
      <div className="p-4 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2.5">
            <h2 className="text-base font-bold font-mono tracking-tight">Poly-Harness Flight Recorder</h2>
            <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[var(--text-muted)]">
              {feed?.totalCommits ?? 0} Commits Tracked
            </span>
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-0.5 font-mono">
            Chronological audit of AI agent provenance across Antigravity, OpenCode, Claude, and manual commits.
          </p>
        </div>

        <div className="flex items-center space-x-3 w-full md:w-auto">
          {/* Search */}
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[var(--text-muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter commits, phases..."
              className="w-full pl-8 pr-3 py-1.5 rounded-md bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-xs font-mono text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              playTelemetrySound('click');
              loadFeed(true);
            }}
            disabled={loading}
            className="p-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-muted)] hover:bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-all cursor-pointer disabled:opacity-50"
            title="Refresh Feed"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Harness Stats Filter Strip */}
      <div className="px-4 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-muted)] flex items-center space-x-2 overflow-x-auto text-xs font-mono">
        <span className="text-[10px] uppercase text-[var(--text-muted)] tracking-wider mr-1">Filter Harness:</span>
        <button
          type="button"
          onClick={() => {
            playTelemetrySound('click');
            setSelectedHarness('all');
          }}
          className={`px-2.5 py-1 rounded-full text-[11px] border transition-all cursor-pointer ${
            selectedHarness === 'all'
              ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)] font-bold'
              : 'bg-[var(--bg-surface)] text-[var(--text-muted)] border-[var(--border-subtle)]'
          }`}
        >
          All ({feed?.totalCommits ?? 0})
        </button>

        {feed?.harnessStats &&
          Object.entries(feed.harnessStats)
            .filter(([_, count]) => count > 0)
            .map(([harness, count]) => (
              <button
                key={harness}
                type="button"
                onClick={() => {
                  playTelemetrySound('click');
                  setSelectedHarness(harness as HarnessType);
                }}
                className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-[11px] border transition-all cursor-pointer ${
                  selectedHarness === harness
                    ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)] font-bold'
                    : 'bg-[var(--bg-surface)] text-[var(--text-muted)] border-[var(--border-subtle)]'
                }`}
              >
                <HarnessBadge harness={harness as HarnessType} showIcon={false} className="border-0 p-0 bg-transparent" />
                <span className="opacity-75 font-semibold">({count})</span>
              </button>
            ))}
      </div>

      {/* Timeline Stream */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3 font-mono">
        {filteredEvents.length === 0 ? (
          <div className="text-center py-24 text-[var(--text-muted)] text-sm">
            No commits matching the selected filters.
          </div>
        ) : (
          filteredEvents.map((evt) => (
            <div
              key={evt.hash}
              className="p-3.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent-primary)] transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
            >
              <div className="flex items-start space-x-3 min-w-0">
                <div className="mt-0.5 p-1.5 rounded-md bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[var(--accent-primary)]">
                  <GitCommit className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-[var(--text-primary)] truncate">{evt.subject}</span>
                    {evt.phase && (
                      <span className="px-1.5 py-0.2 rounded bg-cyan-950/40 border border-cyan-800/50 text-cyan-400 text-[10px] font-bold">
                        Phase {evt.phase}
                      </span>
                    )}
                    {evt.milestone && (
                      <span className="px-1.5 py-0.2 rounded bg-purple-950/40 border border-purple-800/50 text-purple-400 text-[10px] font-bold">
                        {evt.milestone}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center space-x-3 text-[11px] text-[var(--text-muted)] mt-1.5">
                    <span className="text-[var(--accent-primary)] font-bold">{evt.shortHash}</span>
                    <span>•</span>
                    <span>{evt.author}</span>
                    <span>•</span>
                    <span>{new Date(evt.date).toLocaleString()}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-2 shrink-0 self-end sm:self-center">
                <HarnessBadge harness={evt.harness} confidence={evt.confidence} />
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
