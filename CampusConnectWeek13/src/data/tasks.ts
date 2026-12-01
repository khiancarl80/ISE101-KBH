import { getSupabaseClient } from '@/lib/supabase';

export type CampusTaskRecord = {
  id: string;
  title: string;
  is_complete: boolean;
  created_at: string;
};

const taskColumns = 'id, title, is_complete, created_at';

export async function listTasks(): Promise<CampusTaskRecord[]> {
  const { data, error } = await getSupabaseClient()
    .from('campus_tasks')
    .select(taskColumns)
    .order('created_at', { ascending: false });

  if (error) {
    throw error;
  }

  return data;
}

export async function createTask(title: string): Promise<CampusTaskRecord> {
  const cleanTitle = title.trim();
  if (!cleanTitle) {
    throw new Error('Task title is required.');
  }

  const supabase = getSupabaseClient();
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError) {
    throw authError;
  }
  if (!authData.user) {
    throw new Error('Please sign in first.');
  }

  const { data, error } = await supabase
    .from('campus_tasks')
    .insert({ title: cleanTitle, user_id: authData.user.id })
    .select(taskColumns)
    .single();

  if (error) {
    throw error;
  }

  return data;
}

async function assertCurrentUser(userId: string): Promise<void> {
  const { data, error } = await getSupabaseClient().auth.getUser();
  if (error) {
    throw error;
  }
  if (!data.user || data.user.id !== userId) {
    throw new Error('Sign in with the account that owns these local tasks.');
  }
}

export async function listTasksForUser(userId: string): Promise<CampusTaskRecord[]> {
  await assertCurrentUser(userId);
  return listTasks();
}

export async function upsertLocalTask(
  task: {
    cloud_id: string;
    user_id: string;
    title: string;
    is_complete: number;
  },
  userId: string
): Promise<CampusTaskRecord> {
  await assertCurrentUser(userId);
  if (task.user_id !== userId) {
    throw new Error('This local task belongs to a different account.');
  }

  const { data, error } = await getSupabaseClient()
    .from('campus_tasks')
    .upsert(
      {
        id: task.cloud_id,
        user_id: userId,
        title: task.title,
        is_complete: task.is_complete === 1,
      },
      { onConflict: 'id' }
    )
    .select(taskColumns)
    .single();

  if (error) {
    throw error;
  }
  return data;
}

export async function deleteLocalTaskFromCloud(
  cloudId: string,
  userId: string
): Promise<void> {
  await assertCurrentUser(userId);
  const { error } = await getSupabaseClient()
    .from('campus_tasks')
    .delete()
    .eq('id', cloudId)
    .eq('user_id', userId);

  if (error) {
    throw error;
  }
}

export async function updateTask(
  id: string,
  isComplete: boolean
): Promise<CampusTaskRecord> {
  const { data, error } = await getSupabaseClient()
    .from('campus_tasks')
    .update({ is_complete: isComplete })
    .eq('id', id)
    .select(taskColumns)
    .maybeSingle();

  if (error) {
    throw error;
  }
  if (!data) {
    throw new Error('Task not found or you do not have permission to update it.');
  }

  return data;
}

export async function deleteTask(id: string): Promise<void> {
  const { data, error } = await getSupabaseClient()
    .from('campus_tasks')
    .delete()
    .eq('id', id)
    .select('id')
    .maybeSingle();

  if (error) {
    throw error;
  }
  if (!data) {
    throw new Error('Task not found or you do not have permission to delete it.');
  }
}
