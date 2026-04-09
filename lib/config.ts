/**
 * Application Configuration with Runtime Validation
 * 
 * This module validates required environment variables at startup
 * and provides typed access to configuration values.
 */

// Required environment variables for Phase 1/2
const requiredEnvVars = [
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
  'NEXT_PUBLIC_APP_URL',
] as const;

// Optional environment variables (for Phase 4)
const optionalEnvVars = [
  'META_APP_ID',
  'META_APP_SECRET',
  'META_LONG_LIVED_USER_TOKEN',
  'META_PAGE_ID',
  'META_IG_BUSINESS_ACCOUNT_ID',
  'SETUP_SECRET',
] as const;

/**
 * Validates that all required environment variables are set
 * Logs clear errors for missing variables
 */
export function validateEnv(): void {
  const missing: string[] = [];
  const placeholder: string[] = [];

  for (const varName of requiredEnvVars) {
    const value = process.env[varName];
    
    if (!value) {
      missing.push(varName);
    } else if (
      value.includes('your-') || 
      value.includes('xxx') || 
      value.includes('example.com') ||
      value === 'http://localhost:3000' // Old default
    ) {
      placeholder.push(varName);
    }
  }

  if (missing.length > 0 || placeholder.length > 0) {
    console.error('\n❌ CONFIGURATION ERROR\n');
    
    if (missing.length > 0) {
      console.error('Missing required environment variables:');
      missing.forEach(v => console.error(`  - ${v}`));
      console.error('');
    }
    
    if (placeholder.length > 0) {
      console.error('Environment variables contain placeholder values:');
      placeholder.forEach(v => console.error(`  - ${v} = ${process.env[v]}`));
      console.error('');
    }

    console.error('📋 Setup Instructions:');
    console.error('');
    console.error('1. Create a Supabase project at https://supabase.com');
    console.error('2. Go to Project Settings → API');
    console.error('3. Copy your Project URL and API keys');
    console.error('4. Update .env.local with real values:');
    console.error('');
    console.error('   NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co');
    console.error('   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...(long key)');
    console.error('   SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...(long key)');
    console.error('   NEXT_PUBLIC_APP_URL=http://localhost:3001');
    console.error('   SETUP_SECRET=$(openssl rand -hex 32)');
    console.error('');
    console.error('5. Restart the dev server');
    console.error('');
    console.error('See README.md for detailed setup instructions.');
    console.error('');
    
    throw new Error('Invalid environment configuration. Please fix the issues above.');
  }

  // Success message
  console.log('✅ Environment configuration validated successfully');
  
  // Show optional variables status
  const metaMockMode = process.env.MOCK_META === 'true';
  if (metaMockMode) {
    console.log('ℹ️  Meta API: MOCK MODE (MOCK_META=true)');
  }
  
  const hasSetupSecret = !!process.env.SETUP_SECRET;
  if (hasSetupSecret) {
    console.log('ℹ️  Setup page: ENABLED (SETUP_SECRET is set)');
    console.log('   Access at: /setup?key=' + process.env.SETUP_SECRET);
    console.log('   ⚠️  Remember to remove SETUP_SECRET after creating first admin!');
  } else {
    console.log('ℹ️  Setup page: DISABLED (SETUP_SECRET not set)');
  }
  console.log('');
}

/**
 * Application configuration object
 */
export const config = {
  // Supabase
  supabase: {
    url: process.env.NEXT_PUBLIC_SUPABASE_URL!,
    anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY!,
  },
  
  // App
  app: {
    url: process.env.NEXT_PUBLIC_APP_URL!,
  },
  
  // Setup
  setup: {
    secret: process.env.SETUP_SECRET,
  },
  
  // Meta (optional)
  meta: {
    mockMode: process.env.MOCK_META === 'true',
    appId: process.env.META_APP_ID,
    appSecret: process.env.META_APP_SECRET,
    userToken: process.env.META_LONG_LIVED_USER_TOKEN,
    pageId: process.env.META_PAGE_ID,
    igAccountId: process.env.META_IG_BUSINESS_ACCOUNT_ID,
  },
} as const;

/**
 * Check if Meta API is configured
 */
export function isMetaConfigured(): boolean {
  return !!(
    config.meta.appId &&
    config.meta.appSecret &&
    config.meta.userToken &&
    config.meta.pageId &&
    config.meta.igAccountId
  );
}
