import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseUrl.startsWith('http')) {
  throw new Error(
    'Missing or invalid VITE_SUPABASE_URL environment variable. ' +
    'Please set it to your Supabase project URL (e.g., https://your-project.supabase.co) ' +
    'in your .env file. See README.md for setup instructions.'
  );
}

if (!supabaseAnonKey) {
  throw new Error(
    'Missing VITE_SUPABASE_ANON_KEY environment variable. ' +
    'Please set it to your Supabase anon key in your .env file. ' +
    'See README.md for setup instructions.'
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface SpaceData {
  id?: string;
  space_id: string;
  data: {
    candidateInfo?: {
      name: string;
      email: string;
      phone: string;
      resumeText: string;
    };
    questions?: any[];
    currentQuestionIndex?: number;
    timeRemaining?: number;
    isTimerRunning?: boolean;
    currentAnswer?: string;
    finalScore?: number;
    summary?: string;
    completedAt?: string;
    startedAt?: string;
    isActive?: boolean;
  };
  created_at?: string;
  updated_at?: string;
}

export const createSpace = async (spaceId: string): Promise<void> => {
  const { error } = await supabase
    .from('spaces')
    .insert({
      space_id: spaceId,
      data: {}
    });

  if (error) {
    throw new Error(`Failed to create space: ${error.message}`);
  }
};

export const getSpace = async (spaceId: string): Promise<SpaceData | null> => {
  const { data, error } = await supabase
    .from('spaces')
    .select('*')
    .eq('space_id', spaceId)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      return null; // Space not found
    }
    throw new Error(`Failed to get space: ${error.message}`);
  }

  return data;
};

export const updateSpace = async (spaceId: string, data: any): Promise<void> => {
  const { error } = await supabase
    .from('spaces')
    .update({ 
      data,
      updated_at: new Date().toISOString()
    })
    .eq('space_id', spaceId);

  if (error) {
    throw new Error(`Failed to update space: ${error.message}`);
  }
};

export const subscribeToSpace = (
  spaceId: string, 
  callback: (payload: any) => void
) => {
  return supabase
    .channel(`space:${spaceId}`)
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'spaces',
        filter: `space_id=eq.${spaceId}`
      },
      callback
    )
    .subscribe();
};