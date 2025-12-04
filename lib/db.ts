import { supabase } from './supabase';
import { Task, Record, RecordWithTask, TaskSummary } from './types';

// Task operations
export async function getTasks(): Promise<Task[]> {
  const { data, error } = await supabase
    .from('tasks')
    .select('*')
    .order('created_at', { ascending: true });

  if (error) throw error;
  return data || [];
}

export async function createTask(name: string): Promise<Task> {
  const { data, error } = await supabase
    .from('tasks')
    .insert({ name })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteTask(id: string): Promise<void> {
  const { error } = await supabase
    .from('tasks')
    .delete()
    .eq('id', id);

  if (error) throw error;
}

// Record operations
export async function getActiveRecord(): Promise<RecordWithTask | null> {
  const { data, error } = await supabase
    .from('records')
    .select('*, task:tasks(*)')
    .is('end_time', null)
    .single();

  if (error && error.code !== 'PGRST116') throw error; // PGRST116 = no rows
  return data as RecordWithTask | null;
}

export async function startRecord(taskId: string): Promise<Record> {
  // First, close any active record
  const activeRecord = await getActiveRecord();
  if (activeRecord) {
    await endRecord(activeRecord.id);
  }

  // Create new record
  const { data, error } = await supabase
    .from('records')
    .insert({
      task_id: taskId,
      start_time: new Date().toISOString(),
      end_time: null,
      duration_min: null
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function endRecord(id: string): Promise<Record> {
  const endTime = new Date().toISOString();

  // Get the record to calculate duration
  const { data: record, error: fetchError } = await supabase
    .from('records')
    .select('*')
    .eq('id', id)
    .single();

  if (fetchError) throw fetchError;

  // Calculate duration in minutes
  const startTime = new Date(record.start_time);
  const end = new Date(endTime);
  const durationMin = (end.getTime() - startTime.getTime()) / (1000 * 60);

  const { data, error } = await supabase
    .from('records')
    .update({
      end_time: endTime,
      duration_min: durationMin
    })
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function getRecordsByDate(date: string): Promise<RecordWithTask[]> {
  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);

  const endOfDay = new Date(date);
  endOfDay.setHours(23, 59, 59, 999);

  const { data, error } = await supabase
    .from('records')
    .select('*, task:tasks(*)')
    .gte('start_time', startOfDay.toISOString())
    .lte('start_time', endOfDay.toISOString())
    .order('start_time', { ascending: true });

  if (error) throw error;
  return data as RecordWithTask[] || [];
}

export async function updateRecord(
  id: string,
  taskId: string,
  startTime: string,
  endTime: string
): Promise<Record> {
  const start = new Date(startTime);
  const end = new Date(endTime);
  const durationMin = (end.getTime() - start.getTime()) / (1000 * 60);

  const { data, error } = await supabase
    .from('records')
    .update({
      task_id: taskId,
      start_time: startTime,
      end_time: endTime,
      duration_min: durationMin
    })
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteRecord(id: string): Promise<void> {
  const { error } = await supabase
    .from('records')
    .delete()
    .eq('id', id);

  if (error) throw error;
}

// Summary operations
export async function getSummaryByDateRange(
  startDate: string,
  endDate: string
): Promise<TaskSummary[]> {
  const start = new Date(startDate);
  start.setHours(0, 0, 0, 0);

  const end = new Date(endDate);
  end.setHours(23, 59, 59, 999);

  const { data, error } = await supabase
    .from('records')
    .select('task_id, duration_min, task:tasks(name)')
    .gte('start_time', start.toISOString())
    .lte('start_time', end.toISOString())
    .not('end_time', 'is', null);

  if (error) throw error;

  // Aggregate by task
  const taskMap = new Map<string, { name: string; total: number }>();

  (data || []).forEach((record: any) => {
    const taskId = record.task_id;
    const taskName = record.task?.name || '不明';
    const duration = record.duration_min || 0;

    if (taskMap.has(taskId)) {
      taskMap.get(taskId)!.total += duration;
    } else {
      taskMap.set(taskId, { name: taskName, total: duration });
    }
  });

  // Convert to array and sort by total hours descending
  const summaries: TaskSummary[] = Array.from(taskMap.entries()).map(([taskId, data]) => ({
    task_id: taskId,
    task_name: data.name,
    total_minutes: data.total,
    total_hours: Math.round((data.total / 60) * 100) / 100
  }));

  summaries.sort((a, b) => b.total_hours - a.total_hours);

  return summaries;
}
