import { createClient } from '@/lib/supabase/server';

export type PublishLogStage = 
  | 'video_generate' 
  | 'ig_upload' 
  | 'ig_publish' 
  | 'fb_upload' 
  | 'fb_publish';

export type PublishLogInsert = {
  car_id: string;
  stage: PublishLogStage;
  ok: boolean;
  message: string;
  raw?: unknown;
};

/**
 * Add a publish log entry
 */
export async function addPublishLog(log: PublishLogInsert): Promise<boolean> {
  try {
    const supabase = await createClient();

    const { error } = await supabase
      .from('publish_logs')
      .insert({
        car_id: log.car_id,
        stage: log.stage,
        ok: log.ok,
        message: log.message,
        raw: log.raw || null,
      });

    if (error) {
      console.error('Error adding publish log:', error);
      return false;
    }

    return true;
  } catch (error) {
    console.error('Publish log error:', error);
    return false;
  }
}

/**
 * Get publish logs for a car
 */
export async function getPublishLogs(carId: string) {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('publish_logs')
      .select('*')
      .eq('car_id', carId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching publish logs:', error);
      return [];
    }

    return data || [];
  } catch (error) {
    console.error('Fetch publish logs error:', error);
    return [];
  }
}

/**
 * Get latest log for a specific stage
 */
export async function getLatestLogForStage(carId: string, stage: PublishLogStage) {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('publish_logs')
      .select('*')
      .eq('car_id', carId)
      .eq('stage', stage)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (error) {
      return null;
    }

    return data;
  } catch (error) {
    return null;
  }
}
