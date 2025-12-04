'use client';

import { useEffect, useState } from 'react';
import { getTasks, getActiveRecord, startRecord, endRecord } from '@/lib/db';
import { Task, RecordWithTask } from '@/lib/types';

export default function Home() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [activeRecord, setActiveRecord] = useState<RecordWithTask | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    loadData();

    // Update current time every second
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  async function loadData() {
    try {
      setLoading(true);
      setError(null);
      const [tasksData, activeRecordData] = await Promise.all([
        getTasks(),
        getActiveRecord()
      ]);
      setTasks(tasksData);
      setActiveRecord(activeRecordData);
    } catch (err) {
      setError('データの読み込みに失敗しました');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleStart(taskId: string) {
    try {
      setError(null);
      await startRecord(taskId);
      await loadData();
    } catch (err) {
      setError('記録の開始に失敗しました');
      console.error(err);
    }
  }

  async function handleEnd() {
    if (!activeRecord) return;

    try {
      setError(null);
      await endRecord(activeRecord.id);
      await loadData();
    } catch (err) {
      setError('記録の終了に失敗しました');
      console.error(err);
    }
  }

  function formatTime(date: Date): string {
    return date.toLocaleTimeString('ja-JP', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  }

  function getElapsedTime(): string {
    if (!activeRecord) return '';

    const start = new Date(activeRecord.start_time);
    const elapsed = Math.floor((currentTime.getTime() - start.getTime()) / 1000);

    const hours = Math.floor(elapsed / 3600);
    const minutes = Math.floor((elapsed % 3600) / 60);
    const seconds = elapsed % 60;

    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }

  if (loading) {
    return <div className="loading">読み込み中...</div>;
  }

  return (
    <div>
      <h1>ホーム</h1>

      {error && <div className="error">{error}</div>}

      {activeRecord && (
        <div className="active-record">
          <h2>進行中</h2>
          <p>
            <strong>{activeRecord.task.name}</strong>
          </p>
          <p>
            開始: {new Date(activeRecord.start_time).toLocaleTimeString('ja-JP', {
              hour: '2-digit',
              minute: '2-digit'
            })}
          </p>
          <p>
            経過時間: {getElapsedTime()}
          </p>
          <button onClick={handleEnd} className="danger">
            終了
          </button>
        </div>
      )}

      <div className="card">
        <h2>タスク一覧</h2>
        {tasks.length === 0 ? (
          <p>タスクが登録されていません。「固定業務登録」からタスクを追加してください。</p>
        ) : (
          <ul className="task-list">
            {tasks.map((task) => (
              <li key={task.id} className="task-item">
                <span>{task.name}</span>
                <button
                  onClick={() => handleStart(task.id)}
                  className="success"
                >
                  開始
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
