ARCHIVED: kept for reference; canonical doc is docs/SETUP.md.

---

# FFmpeg Configuration

## Environment Variable

The video generation system supports a configurable FFmpeg binary path via environment variable.

### FFMPEG_PATH

**Optional environment variable** to specify the path to the FFmpeg binary.

**Default:** `ffmpeg` (uses FFmpeg from system PATH)

**Usage:**
```bash
# In .env.local
FFMPEG_PATH=/usr/local/bin/ffmpeg
```

**When to use:**
- FFmpeg is installed in a non-standard location
- Using a specific FFmpeg version
- Running in Docker with custom FFmpeg path
- Deployment environments with specific binary locations

**Examples:**

```bash
# Standard installation (default - no need to set)
# FFMPEG_PATH not set, uses 'ffmpeg' from PATH

# Custom location
FFMPEG_PATH=/opt/ffmpeg/bin/ffmpeg

# Homebrew on macOS (Intel)
FFMPEG_PATH=/usr/local/bin/ffmpeg

# Homebrew on macOS (Apple Silicon)
FFMPEG_PATH=/opt/homebrew/bin/ffmpeg

# Docker container
FFMPEG_PATH=/usr/bin/ffmpeg

# Custom build
FFMPEG_PATH=/home/user/custom-ffmpeg/ffmpeg
```

## Error Handling

### Improved Error Messages

The system now provides better error messages when FFmpeg fails:

**Before:**
```
FFmpeg exited with code 1. Check if ffmpeg is installed: brew install ffmpeg
```

**After:**
```
FFmpeg failed: [actual error from FFmpeg stderr]
```

### Server-Side Logging

Full FFmpeg stderr output is logged to the server console for debugging:

```bash
# Check server logs for detailed FFmpeg errors
npm run dev

# Look for:
# "FFmpeg stderr: [full error output]"
```

## Verification

### Check FFmpeg Installation

```bash
# Check if FFmpeg is in PATH
which ffmpeg

# Check FFmpeg version
ffmpeg -version

# Test FFmpeg
ffmpeg -version 2>&1 | head -n 1
```

### Test Custom Path

```bash
# Set custom path
export FFMPEG_PATH=/usr/local/bin/ffmpeg

# Verify it works
$FFMPEG_PATH -version
```

## Troubleshooting

### Error: "Failed to start FFmpeg: spawn ffmpeg ENOENT"

**Cause:** FFmpeg not found in PATH or at specified FFMPEG_PATH

**Solutions:**
1. Install FFmpeg: `brew install ffmpeg`
2. Set FFMPEG_PATH to correct location
3. Verify path: `which ffmpeg`

### Error: "FFmpeg failed: [error message]"

**Cause:** FFmpeg encountered an error during video generation

**Solutions:**
1. Check server console for full stderr output
2. Verify input images are valid
3. Check disk space
4. Verify FFmpeg version supports required codecs

### Custom FFmpeg Build

If using a custom FFmpeg build, ensure it includes:
- libx264 codec (H.264 encoding)
- drawtext filter (text overlays)
- xfade filter (transitions)
- scale and crop filters

**Verify codecs:**
```bash
ffmpeg -codecs | grep h264
ffmpeg -filters | grep drawtext
ffmpeg -filters | grep xfade
```

## Docker Configuration

### Dockerfile Example

```dockerfile
FROM node:20-alpine

# Install FFmpeg
RUN apk add --no-cache ffmpeg

# Set FFmpeg path (optional, already in PATH)
ENV FFMPEG_PATH=/usr/bin/ffmpeg

# ... rest of Dockerfile
```

### Docker Compose

```yaml
services:
  app:
    build: .
    environment:
      - FFMPEG_PATH=/usr/bin/ffmpeg
    # ... rest of config
```

## Deployment

### Vercel

Vercel's Node.js runtime doesn't include FFmpeg by default. Options:

1. **Use external service** (recommended for production)
2. **Custom Docker container** with FFmpeg
3. **Serverless function with FFmpeg layer**

### Railway / Render

These platforms support Docker, so include FFmpeg in your Dockerfile:

```dockerfile
RUN apt-get update && apt-get install -y ffmpeg
ENV FFMPEG_PATH=/usr/bin/ffmpeg
```

### AWS Lambda

Use FFmpeg Lambda Layer or include binary in deployment package:

```bash
# Set path to Lambda layer FFmpeg
FFMPEG_PATH=/opt/bin/ffmpeg
```

## Summary

- **FFMPEG_PATH** is optional, defaults to `ffmpeg` from PATH
- Set it when FFmpeg is in a non-standard location
- Error messages now show actual FFmpeg errors
- Full stderr logged to server console for debugging
- Verify FFmpeg installation before deploying
