'use client';

import { useEffect, useState } from 'react';
import { getTasks, getRecordsByDate, updateRecord, deleteRecord } from '@/lib/db';
import { Task, RecordWithTask } from '@/lib/types';

export default function RecordsPage() {
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [tasks, setTasks] = useState<Task[]>([]);
  const [records, setRecords] = useState<RecordWithTask[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Edit form state
  const [editTaskId, setEditTaskId] = useState('');
  const [editStartTime, setEditStartTime] = useState('');
  const [editEndTime, setEditEndTime] = useState('');

  useEffect(() => {
    loadData();
  }, [selectedDate]);

  async function loadData() {
    try {
      setLoading(true);
      setError(null);
      const [tasksData, recordsData] = await Promise.all([
        getTasks(),
        getRecordsByDate(selectedDate)
      ]);
      setTasks(tasksData);
      setRecords(recordsData);
    } catch (err) {
      setError('データの読み込みに失敗しました');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  function formatTime(dateString: string): string {
    return new Date(dateString).toLocaleTimeString('ja-JP', {
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function formatTimeForInput(dateString: string): string {
    const date = new Date(dateString);
    return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
  }

  function startEdit(record: RecordWithTask) {
    setEditingId(record.id);
    setEditTaskId(record.task_id);
    setEditStartTime(formatTimeForInput(record.start_time));
    setEditEndTime(record.end_time ? formatTimeForInput(record.end_time) : '');
  }

  function cancelEdit() {
    setEditingId(null);
    setEditTaskId('');
    setEditStartTime('');
    setEditEndTime('');
  }

  async function handleSave(recordId: string) {
    if (!editTaskId || !editStartTime || !editEndTime) {
      setError('すべての項目を入力してください');
      return;
    }

    try {
      setError(null);

      // Combine date and time
      const startDateTime = new Date(`${selectedDate}T${editStartTime}:00`);
      const endDateTime = new Date(`${selectedDate}T${editEndTime}:00`);

      if (endDateTime <= startDateTime) {
        setError('終了時刻は開始時刻より後にしてください');
        return;
      }

      await updateRecord(
        recordId,
        editTaskId,
        startDateTime.toISOString(),
        endDateTime.toISOString()
      );

      cancelEdit();
      await loadData();
    } catch (err) {
      setError('更新に失敗しました');
      console.error(err);
    }
  }

  async function handleDelete(recordId: string) {
    if (!confirm('この記録を削除しますか？')) {
      return;
    }

    try {
      setError(null);
      await deleteRecord(recordId);
      await loadData();
    } catch (err) {
      setError('削除に失敗しました');
      console.error(err);
    }
  }

  function calculateTotalHours(): number {
    const totalMinutes = records.reduce((sum, record) => {
      return sum + (record.duration_min || 0);
    }, 0);
    return Math.round((totalMinutes / 60) * 100) / 100;
  }

  if (loading) {
    return <div className="loading">読み込み中...</div>;
  }

  return (
    <div>
      <h1>一覧</h1>

      {error && <div className="error">{error}</div>}

      <div className="card">
        <div className="form-group">
          <label>日付選択</label>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
          />
        </div>
      </div>

      <div className="card">
        <h2>{selectedDate} の記録</h2>
        {records.length === 0 ? (
          <p>記録がありません。</p>
        ) : (
          <>
            <ul className="record-list">
              {records.map((record) => {
                if (editingId === record.id) {
                  return (
                    <li key={record.id}>
                      <div className="record-edit">
                        <select
                          value={editTaskId}
                          onChange={(e) => setEditTaskId(e.target.value)}
                        >
                          <option value="">タスクを選択</option>
                          {tasks.map((task) => (
                            <option key={task.id} value={task.id}>
                              {task.name}
                            </option>
                          ))}
                        </select>
                        <input
                          type="time"
                          value={editStartTime}
                          onChange={(e) => setEditStartTime(e.target.value)}
                        />
                        <span>-</span>
                        <input
                          type="time"
                          value={editEndTime}
                          onChange={(e) => setEditEndTime(e.target.value)}
                        />
                        <button
                          onClick={() => handleSave(record.id)}
                          className="primary"
                        >
                          保存
                        </button>
                        <button
                          onClick={() => handleDelete(record.id)}
                          className="danger"
                        >
                          削除
                        </button>
                        <button onClick={cancelEdit} className="secondary">
                          キャンセル
                        </button>
                      </div>
                    </li>
                  );
                }

                return (
                  <li key={record.id} className="record-item">
                    <div>
                      <strong>{record.task.name}</strong>
                      <span style={{ marginLeft: '15px' }}>
                        {formatTime(record.start_time)} -{' '}
                        {record.end_time ? formatTime(record.end_time) : '進行中'}
                      </span>
                      {record.duration_min !== null && (
                        <span style={{ marginLeft: '15px' }}>
                          {Math.round(record.duration_min)}分
                        </span>
                      )}
                    </div>
                    <button
                      onClick={() => startEdit(record)}
                      className="secondary"
                      style={{ fontSize: '16px' }}
                    >
                      ✏
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className="total">合計：{calculateTotalHours()}h</div>
          </>
        )}
      </div>
    </div>
  );
}
