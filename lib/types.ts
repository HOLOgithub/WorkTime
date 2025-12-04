export interface Task {
  id: string;
  name: string;
  created_at: string;
}

export interface Record {
  id: string;
  task_id: string;
  start_time: string;
  end_time: string | null;
  duration_min: number | null;
  created_at: string;
}

export interface RecordWithTask extends Record {
  task: Task;
}

export interface TaskSummary {
  task_id: string;
  task_name: string;
  total_minutes: number;
  total_hours: number;
}
