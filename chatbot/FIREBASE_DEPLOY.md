# Firebase Deployment Guide

## Prerequisites

1. Install Firebase CLI globally:
   ```bash
   npm install -g firebase-tools
   ```

2. Login to Firebase:
   ```bash
   firebase login
   ```

## Setup

1. Update `.firebaserc` with your Firebase project ID:
   ```json
   {
     "projects": {
       "default": "your-actual-project-id"
     }
   }
   ```

2. Install dependencies:
   ```bash
   # Install main project dependencies
   npm install

   # Install functions dependencies
   cd functions && npm install && cd ..
   ```

3. Create `.env.local` with your Firebase Functions URL:
   ```bash
   NEXT_PUBLIC_API_URL=https://us-central1-YOUR_PROJECT_ID.cloudfunctions.net/api/chat
   ```
   Replace `YOUR_PROJECT_ID` with your actual Firebase project ID.

## Deploy

### Full Deploy (Hosting + Functions)
```bash
npm run deploy
```

### Deploy Only Hosting (frontend)
```bash
npm run deploy:hosting
```

### Deploy Only Functions (API)
```bash
npm run deploy:functions
```

## Local Development

For local development, you can still use `npm run dev` which runs the Next.js dev server. However, the API route won't work since we removed it.

To test with Firebase emulators:
```bash
npm run emulators
```

## Architecture

- **Frontend**: Static Next.js export hosted on Firebase Hosting (`out/` directory)
- **API**: Firebase Function (`functions/`) handles the `/api/chat` endpoint
- **CORS**: Enabled by default for the function

## Costs

Firebase free tier (Spark plan) includes:
- **Hosting**: 10 GB storage, 360 MB/day transfer
- **Functions**: 2M invocations/month, 400K GB-seconds, 200K CPU-seconds

For a chatbot with light usage, you should stay well within free limits.

## Troubleshooting

### Function not found
Make sure you've deployed functions and the URL in `.env.local` matches your project ID.

### CORS errors
The function has CORS enabled. If you still see errors, check that the URL in `.env.local` is correct.

### Build errors
Run `npm run build:functions` separately to see TypeScript errors in the functions code.
