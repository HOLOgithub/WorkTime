'use client';

import { useEffect, useState } from 'react';
import { getTasks, createTask, deleteTask } from '@/lib/db';
import { Task } from '@/lib/types';

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [newTaskName, setNewTaskName] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadTasks();
  }, []);

  async function loadTasks() {
    try {
      setLoading(true);
      setError(null);
      const data = await getTasks();
      setTasks(data);
    } catch (err) {
      setError('タスクの読み込みに失敗しました');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleAddTask(e: React.FormEvent) {
    e.preventDefault();

    if (!newTaskName.trim()) {
      setError('タスク名を入力してください');
      return;
    }

    try {
      setError(null);
      await createTask(newTaskName.trim());
      setNewTaskName('');
      await loadTasks();
    } catch (err) {
      setError('タスクの追加に失敗しました');
      console.error(err);
    }
  }

  async function handleDeleteTask(id: string) {
    if (!confirm('このタスクを削除しますか？関連する記録も削除されます。')) {
      return;
    }

    try {
      setError(null);
      await deleteTask(id);
      await loadTasks();
    } catch (err) {
      setError('タスクの削除に失敗しました');
      console.error(err);
    }
  }

  if (loading) {
    return <div className="loading">読み込み中...</div>;
  }

  return (
    <div>
      <h1>固定業務登録</h1>

      {error && <div className="error">{error}</div>}

      <div className="card">
        <h2>新しいタスクを追加</h2>
        <form onSubmit={handleAddTask}>
          <div className="form-inline">
            <input
              type="text"
              value={newTaskName}
              onChange={(e) => setNewTaskName(e.target.value)}
              placeholder="タスク名を入力"
              maxLength={100}
            />
            <button type="submit" className="primary">
              追加
            </button>
          </div>
        </form>
      </div>

      <div className="card">
        <h2>登録済みタスク</h2>
        {tasks.length === 0 ? (
          <p>タスクが登録されていません。</p>
        ) : (
          <ul className="task-list">
            {tasks.map((task) => (
              <li key={task.id} className="task-item">
                <span>{task.name}</span>
                <button
                  onClick={() => handleDeleteTask(task.id)}
                  className="danger"
                >
                  削除
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
