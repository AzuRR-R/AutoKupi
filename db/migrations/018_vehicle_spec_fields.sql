-- Add extended vehicle specification fields to cars
alter table cars
  add column if not exists drivetrain text,
  add column if not exists gear_count text,
  add column if not exists door_count text,
  add column if not exists ownership text,
  add column if not exists seat_count text,
  add column if not exists steering_side text,
  add column if not exists damage_status text,
  add column if not exists emission_standard text,
  add column if not exists climate_type text,
  add column if not exists exterior_color text,
  add column if not exists body_type text,
  add column if not exists equipment text[] default '{}',
  add column if not exists safety text[] default '{}';
