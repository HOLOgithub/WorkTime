'use client';

import { useEffect, useState } from 'react';
import { getSummaryByDateRange } from '@/lib/db';
import { TaskSummary } from '@/lib/types';

type PeriodType = 'day' | 'week' | 'month' | 'year';

export default function SummaryPage() {
  const [periodType, setPeriodType] = useState<PeriodType>('day');
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [selectedMonth, setSelectedMonth] = useState(
    new Date().toISOString().slice(0, 7)
  );
  const [selectedYear, setSelectedYear] = useState(
    new Date().getFullYear().toString()
  );
  const [summaries, setSummaries] = useState<TaskSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadSummary();
  }, [periodType, selectedDate, selectedMonth, selectedYear]);

  function getDateRange(): { start: string; end: string } {
    const date = new Date(selectedDate);
    const year = parseInt(selectedYear);
    const [yearMonth, month] = selectedMonth.split('-').map(Number);

    switch (periodType) {
      case 'day':
        return {
          start: selectedDate,
          end: selectedDate
        };

      case 'week':
        // Get the start of the week (Sunday)
        const dayOfWeek = date.getDay();
        const startOfWeek = new Date(date);
        startOfWeek.setDate(date.getDate() - dayOfWeek);

        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(startOfWeek.getDate() + 6);

        return {
          start: startOfWeek.toISOString().split('T')[0],
          end: endOfWeek.toISOString().split('T')[0]
        };

      case 'month':
        const startOfMonth = new Date(yearMonth, month - 1, 1);
        const endOfMonth = new Date(yearMonth, month, 0);

        return {
          start: startOfMonth.toISOString().split('T')[0],
          end: endOfMonth.toISOString().split('T')[0]
        };

      case 'year':
        return {
          start: `${year}-01-01`,
          end: `${year}-12-31`
        };

      default:
        return { start: selectedDate, end: selectedDate };
    }
  }

  async function loadSummary() {
    try {
      setLoading(true);
      setError(null);

      const { start, end } = getDateRange();
      const data = await getSummaryByDateRange(start, end);
      setSummaries(data);
    } catch (err) {
      setError('集計データの読み込みに失敗しました');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  function calculateTotalHours(): number {
    return summaries.reduce((sum, summary) => sum + summary.total_hours, 0);
  }

  function getPeriodLabel(): string {
    const { start, end } = getDateRange();

    switch (periodType) {
      case 'day':
        return selectedDate;
      case 'week':
        return `${start} 〜 ${end}`;
      case 'month':
        return selectedMonth;
      case 'year':
        return `${selectedYear}年`;
      default:
        return '';
    }
  }

  return (
    <div>
      <h1>集計</h1>

      {error && <div className="error">{error}</div>}

      <div className="card">
        <div className="summary-tabs">
          <button
            onClick={() => setPeriodType('day')}
            className={periodType === 'day' ? 'active' : ''}
          >
            日次
          </button>
          <button
            onClick={() => setPeriodType('week')}
            className={periodType === 'week' ? 'active' : ''}
          >
            週次
          </button>
          <button
            onClick={() => setPeriodType('month')}
            className={periodType === 'month' ? 'active' : ''}
          >
            月次
          </button>
          <button
            onClick={() => setPeriodType('year')}
            className={periodType === 'year' ? 'active' : ''}
          >
            年次
          </button>
        </div>

        <div className="form-group">
          {periodType === 'day' && (
            <>
              <label>日付選択</label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
              />
            </>
          )}

          {periodType === 'week' && (
            <>
              <label>週選択（基準日）</label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
              />
              <p style={{ fontSize: '12px', color: '#666', marginTop: '5px' }}>
                選択した日を含む週（日曜日〜土曜日）で集計
              </p>
            </>
          )}

          {periodType === 'month' && (
            <>
              <label>月選択</label>
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
              />
            </>
          )}

          {periodType === 'year' && (
            <>
              <label>年選択</label>
              <input
                type="number"
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                min="2000"
                max="2100"
                style={{ maxWidth: '150px' }}
              />
            </>
          )}
        </div>
      </div>

      <div className="card">
        <h2>{getPeriodLabel()} の集計</h2>

        {loading ? (
          <div className="loading">集計中...</div>
        ) : summaries.length === 0 ? (
          <p>データがありません。</p>
        ) : (
          <>
            <ul className="summary-list">
              {summaries.map((summary) => (
                <li key={summary.task_id} className="summary-item">
                  <span>{summary.task_name}</span>
                  <span>{summary.total_hours.toFixed(2)}h</span>
                </li>
              ))}
            </ul>

            <div className="total">総合計：{calculateTotalHours().toFixed(2)}h</div>
          </>
        )}
      </div>
    </div>
  );
}
