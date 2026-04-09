-- AutoPost MVP Database Schema
-- Run this in Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Cars table
CREATE TABLE IF NOT EXISTS cars (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  
  -- Car details
  title TEXT NOT NULL,
  make TEXT NOT NULL,
  model TEXT NOT NULL,
  year INTEGER NOT NULL,
  mileage INTEGER,
  price INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'BAM',
  description TEXT,
  
  -- Contact info
  contact_name TEXT NOT NULL,
  contact_phone TEXT NOT NULL,
  city TEXT NOT NULL,
  
  -- Status and publishing
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'ready', 'publishing', 'published', 'failed')),
  public_slug TEXT UNIQUE NOT NULL,
  
  -- Media
  cover_image_url TEXT,
  video_url TEXT,
  
  -- Social media IDs
  ig_media_id TEXT,
  fb_post_id TEXT
);

-- Car images table
CREATE TABLE IF NOT EXISTS car_images (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  car_id UUID NOT NULL REFERENCES cars(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  
  storage_path TEXT NOT NULL,
  public_url TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

-- Publish logs table
CREATE TABLE IF NOT EXISTS publish_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  car_id UUID NOT NULL REFERENCES cars(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  
  stage TEXT NOT NULL CHECK (stage IN ('video_generate', 'ig_upload', 'ig_publish', 'fb_upload', 'fb_publish')),
  ok BOOLEAN NOT NULL,
  message TEXT,
  raw JSONB
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_cars_status ON cars(status);
CREATE INDEX IF NOT EXISTS idx_cars_slug ON cars(public_slug);
CREATE INDEX IF NOT EXISTS idx_cars_created_at ON cars(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_car_images_car_id ON car_images(car_id);
CREATE INDEX IF NOT EXISTS idx_car_images_sort_order ON car_images(car_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_publish_logs_car_id ON publish_logs(car_id);
CREATE INDEX IF NOT EXISTS idx_publish_logs_created_at ON publish_logs(created_at DESC);

-- Updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at trigger to cars table
DROP TRIGGER IF EXISTS update_cars_updated_at ON cars;
CREATE TRIGGER update_cars_updated_at
  BEFORE UPDATE ON cars
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Row Level Security (RLS) Policies

-- Enable RLS
ALTER TABLE cars ENABLE ROW LEVEL SECURITY;
ALTER TABLE car_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE publish_logs ENABLE ROW LEVEL SECURITY;

-- Cars policies
-- Public read access for published cars
CREATE POLICY "Public can view published cars"
  ON cars FOR SELECT
  USING (status = 'published');

-- Authenticated users (admins) have full access
CREATE POLICY "Authenticated users have full access to cars"
  ON cars FOR ALL
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- Car images policies
-- Public read access for images of published cars
CREATE POLICY "Public can view images of published cars"
  ON car_images FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM cars
      WHERE cars.id = car_images.car_id
      AND cars.status = 'published'
    )
  );

-- Authenticated users have full access
CREATE POLICY "Authenticated users have full access to car_images"
  ON car_images FOR ALL
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- Publish logs policies
-- Only authenticated users can access logs
CREATE POLICY "Authenticated users have full access to publish_logs"
  ON publish_logs FOR ALL
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- Function to generate unique slug
CREATE OR REPLACE FUNCTION generate_car_slug(car_make TEXT, car_model TEXT, car_year INTEGER)
RETURNS TEXT AS $$
DECLARE
  base_slug TEXT;
  final_slug TEXT;
  counter INTEGER := 0;
BEGIN
  -- Create base slug from make, model, year
  base_slug := lower(regexp_replace(
    car_make || '-' || car_model || '-' || car_year::TEXT,
    '[^a-z0-9]+', '-', 'g'
  ));
  
  -- Remove leading/trailing hyphens
  base_slug := trim(both '-' from base_slug);
  
  final_slug := base_slug;
  
  -- Check for uniqueness and append counter if needed
  WHILE EXISTS (SELECT 1 FROM cars WHERE public_slug = final_slug) LOOP
    counter := counter + 1;
    final_slug := base_slug || '-' || counter::TEXT;
  END LOOP;
  
  RETURN final_slug;
END;
$$ LANGUAGE plpgsql;

-- Comments for documentation
COMMENT ON TABLE cars IS 'Main table for car listings';
COMMENT ON TABLE car_images IS 'Images associated with car listings';
COMMENT ON TABLE publish_logs IS 'Logs for social media publishing attempts';
COMMENT ON COLUMN cars.status IS 'draft: not ready, ready: can publish, publishing: in progress, published: live, failed: error occurred';
COMMENT ON COLUMN cars.public_slug IS 'URL-friendly unique identifier for public pages';
