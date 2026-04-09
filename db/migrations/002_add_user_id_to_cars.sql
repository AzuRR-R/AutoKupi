-- Migration: Add user_id to cars table for user ownership tracking
-- This allows regular users to create and manage their own listings

-- Add user_id column (nullable to support existing admin-created cars)
ALTER TABLE cars
ADD COLUMN user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL;

-- Add index for performance when querying user's cars
CREATE INDEX idx_cars_user_id ON cars(user_id);

-- Add index for querying user's cars by status
CREATE INDEX idx_cars_user_id_status ON cars(user_id, status);

-- Enable RLS on cars table
ALTER TABLE cars ENABLE ROW LEVEL SECURITY;

-- Policy: Anyone can view all cars (public listings)
CREATE POLICY "Anyone can view cars"
ON cars FOR SELECT
USING (true);

-- Policy: Authenticated users can insert their own cars
CREATE POLICY "Users can insert their own cars"
ON cars FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Policy: Users can update only their own cars
CREATE POLICY "Users can update their own cars"
ON cars FOR UPDATE
USING (auth.uid() = user_id);

-- Policy: Users can delete only their own cars
CREATE POLICY "Users can delete their own cars"
ON cars FOR DELETE
USING (auth.uid() = user_id);

-- Policy: Service role can do anything (for admin operations)
-- This allows admin to manage all cars including those with user_id = NULL
CREATE POLICY "Service role has full access"
ON cars
USING (auth.jwt()->>'role' = 'service_role');

-- Comments for documentation
COMMENT ON COLUMN cars.user_id IS 'User who created this listing. NULL for admin-created cars.';
