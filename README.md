# Crisp - AI Interview Assistant with Shared Spaces

A modern AI-powered interview platform built with React, Redux, Supabase, and shadcn/ui that supports both local interviews and real-time shared spaces for remote interviewing.

## Features

### Core Functionality
- **AI-Powered Questions**: Automatic generation of interview questions based on difficulty levels
- **Real-time Scoring**: AI-based answer evaluation with detailed feedback
- **Resume Upload**: PDF/DOCX resume parsing with automatic candidate info extraction
- **Timer Management**: Question-specific time limits with auto-submission
- **Progress Tracking**: Real-time interview progress monitoring

### Shared Spaces (New!)
- **Space Creation**: Generate unique interview spaces with separate candidate/interviewer codes
- **Real-time Sync**: Live synchronization of interview progress across participants
- **Role-based Access**: Automatic role detection and interface customization
- **Multi-browser Support**: Seamless experience across different devices and browsers
- **Offline Fallback**: Local storage persistence for unfinished personal sessions

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite
- **State Management**: Redux Toolkit, Redux Persist
- **UI Components**: shadcn/ui, Tailwind CSS
- **Database**: Supabase (PostgreSQL with Realtime)
- **Routing**: React Router DOM
- **Icons**: Lucide React
- **Notifications**: Sonner

## Getting Started

### Prerequisites
- Node.js 18+ and npm
- Supabase account and project

### Supabase Setup

1. Create a new Supabase project at [supabase.com](https://supabase.com)

2. Enable Realtime in your Supabase project:
   - Go to Database → Replication
   - Enable Realtime for the `public` schema

3. Create the required table by running this SQL in the Supabase SQL Editor:

```sql
-- Create the spaces table
CREATE TABLE spaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  space_id TEXT UNIQUE NOT NULL,
  data JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE spaces ENABLE ROW LEVEL SECURITY;

-- Create policy to allow all operations (adjust as needed for production)
CREATE POLICY "Allow all operations on spaces" ON spaces
  FOR ALL USING (true);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger to automatically update updated_at
CREATE TRIGGER update_spaces_updated_at
  BEFORE UPDATE ON spaces
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
```

4. Get your project credentials:
   - Go to Settings → API
   - Copy your Project URL and anon/public key

### Local Development

1. Clone and install dependencies:
```bash
git clone <repository-url>
cd crisp-interview-assistant
npm install
```

2. Create environment file:
```bash
cp .env.example .env
```

3. Update `.env` with your Supabase credentials:
```env
VITE_SUPABASE_URL=your-project-url.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

4. Start the development server:
```bash
npm run dev
```

## Usage

### Creating an Interview Space

1. Visit the landing page and click "Create Space"
2. Generate unique codes for candidate and interviewer
3. Share the appropriate code with each participant
4. Proceed as interviewer or share codes and wait for participants

### Joining an Interview Space

1. Click "Join Space" on the landing page
2. Enter your unique code (ending with `-candidate` or `-interviewer`)
3. Access your role-specific interface with real-time synchronization

### Local Interview Mode

- Access the app without joining a space for traditional local interviews
- All data persists locally using Redux Persist
- Perfect for single-device interviews or testing

## Architecture

### State Management
- **Redux Store**: Centralized state with persistence
- **Space Slice**: Manages space ID, role, and connection status
- **Interview Slice**: Handles interview progress, questions, and answers
- **UI Slice**: Controls loading states, errors, and modals

### Real-time Synchronization
- **Supabase Realtime**: WebSocket-based live updates
- **Custom Hook**: `useSupabaseSync` manages bidirectional sync
- **Conflict Resolution**: Last-write-wins with optimistic updates

### Data Flow
1. **Candidate Actions**: Resume upload, answer submission → Supabase → Interviewer view
2. **Interviewer View**: Real-time progress monitoring, live results
3. **Offline Mode**: Automatic fallback to local storage when not in shared space

## Deployment

### Vercel Deployment

1. Push your code to GitHub
2. Connect your repository to Vercel
3. Add environment variables in Vercel dashboard:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Deploy!

### Environment Variables for Production
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-production-anon-key
```

## Demo Video Script

### Suggested Demo Flow

1. **Landing Page**: Show the clean interface with Create/Join options
2. **Create Space**: Generate codes and show the modal with tabs
3. **Multi-browser Demo**: 
   - Browser 1: Join as interviewer
   - Browser 2: Join as candidate
4. **Real-time Sync**: 
   - Candidate uploads resume → Shows on interviewer side
   - Candidate answers questions → Live progress on interviewer side
   - Timer synchronization between both views
5. **Results**: Show final scoring and summary on both sides

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly (especially real-time sync)
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Support

For issues and questions:
- Check the GitHub Issues
- Review Supabase documentation for database/realtime issues
- Ensure environment variables are correctly set