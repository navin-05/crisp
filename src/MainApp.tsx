import React, { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { RootState } from './store';
import { setActiveTab, setShowWelcomeModal, setError } from './store/slices/uiSlice';
import { IntervieweeTab } from './components/IntervieweeTab';
import { InterviewerTab } from './components/InterviewerTab';
import { WelcomeBackModal } from './components/WelcomeBackModal';
import { MessageSquare, Users, Brain, CircleAlert as AlertCircle, Wifi, WifiOff } from 'lucide-react';
import { toast } from 'sonner';
import { useSupabaseSync } from './hooks/useSupabaseSync';

export const MainApp: React.FC = () => {
  const dispatch = useDispatch();
  const { activeTab, error } = useSelector((state: RootState) => state.ui);
  const { isActive, candidateInfo } = useSelector((state: RootState) => state.interview);
  const { spaceId, role, isConnected } = useSelector((state: RootState) => state.space);

  // Initialize Supabase sync
  useSupabaseSync();

  useEffect(() => {
    // Check for unfinished interview on app load
    if (isActive && candidateInfo.name) {
      dispatch(setShowWelcomeModal(true));
    }
  }, [isActive, candidateInfo.name, dispatch]);

  useEffect(() => {
    if (error) {
      toast.error(error, {
        description: "Please try again or contact support if the problem persists.",
        action: {
          label: "Dismiss",
          onClick: () => dispatch(setError(null)),
        },
      });
      dispatch(setError(null));
    }
  }, [error, dispatch]);

  const shouldShowTab = (tabName: string) => {
    if (!role) return true; // Show both tabs if no role (local mode)
    if (role === 'candidate') return tabName === 'interviewee';
    if (role === 'interviewer') return tabName === 'interviewer';
    return true;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 w-full">
      <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8 text-center">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="p-3 bg-primary rounded-full">
              <Brain className="h-8 w-8 text-primary-foreground" />
            </div>
            <h1 className="text-4xl font-bold text-slate-900">Crisp</h1>
            {spaceId && (
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-xs">
                  {role === 'candidate' ? 'Candidate' : 'Interviewer'}
                </Badge>
                <div className="flex items-center gap-1">
                  {isConnected ? (
                    <Wifi className="h-4 w-4 text-green-500" />
                  ) : (
                    <WifiOff className="h-4 w-4 text-red-500" />
                  )}
                  <span className="text-xs text-muted-foreground">
                    {isConnected ? 'Connected' : 'Offline'}
                  </span>
                </div>
              </div>
            )}
          </div>
          <p className="text-xl text-slate-600 max-w-2xl mx-auto">
            {spaceId 
              ? `Space: ${spaceId.slice(0, 8)}... | ${role === 'candidate' ? 'Taking Interview' : 'Monitoring Interview'}`
              : 'AI-powered interview assistant for seamless candidate evaluation'
            }
          </p>
        </div>

        {/* Main Content */}
        <Tabs
          value={activeTab}
          onValueChange={(value) => dispatch(setActiveTab(value as any))}
          className="w-full max-w-6xl mx-auto"
        >
          <TabsList className={`grid w-full mb-6 max-w-md mx-auto ${
            shouldShowTab('interviewee') && shouldShowTab('interviewer') 
              ? 'grid-cols-2' 
              : 'grid-cols-1'
          }`}>
            {shouldShowTab('interviewee') && (
              <TabsTrigger value="interviewee" className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4" />
                Interviewee
              </TabsTrigger>
            )}
            {shouldShowTab('interviewer') && (
              <TabsTrigger value="interviewer" className="flex items-center gap-2">
                <Users className="h-4 w-4" />
                Interviewer
              </TabsTrigger>
            )}
          </TabsList>

          {shouldShowTab('interviewee') && (
            <TabsContent value="interviewee" className="space-y-6">
              <IntervieweeTab />
            </TabsContent>
          )}

          {shouldShowTab('interviewer') && (
            <TabsContent value="interviewer" className="space-y-6">
              <InterviewerTab />
            </TabsContent>
          )}
        </Tabs>

        <WelcomeBackModal />
      </div>
    </div>
  );
};