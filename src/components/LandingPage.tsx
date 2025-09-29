import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Brain, Users, Plus, LogIn, Copy, CircleCheck as CheckCircle, CircleAlert as AlertCircle } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { setSpace } from '@/store/slices/spaceSlice';
import { setError } from '@/store/slices/uiSlice';
import { createSpace, getSpace } from '@/lib/supabase';
import { toast } from 'sonner';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [generatedCodes, setGeneratedCodes] = useState<{
    spaceId: string;
    candidateCode: string;
    interviewerCode: string;
  } | null>(null);
  const [joinCode, setJoinCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const handleCreateSpace = async () => {
    setIsLoading(true);
    try {
      const spaceId = uuidv4();
      const candidateCode = `${spaceId}-candidate`;
      const interviewerCode = `${spaceId}-interviewer`;

      await createSpace(spaceId);

      setGeneratedCodes({
        spaceId,
        candidateCode,
        interviewerCode,
      });

      toast.success('Space created successfully!');
    } catch (error) {
      dispatch(setError(error instanceof Error ? error.message : 'Failed to create space'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleJoinSpace = async () => {
    if (!joinCode.trim()) {
      dispatch(setError('Please enter a valid code'));
      return;
    }

    setIsLoading(true);
    try {
      // Parse the code
      const parts = joinCode.trim().split('-');
      if (parts.length < 2) {
        throw new Error('Invalid code format');
      }

      const role = parts[parts.length - 1];
      const spaceId = parts.slice(0, -1).join('-');

      if (role !== 'candidate' && role !== 'interviewer') {
        throw new Error('Invalid role in code');
      }

      // Check if space exists
      const space = await getSpace(spaceId);
      if (!space) {
        throw new Error('Space not found');
      }

      // Set space and role in Redux
      dispatch(setSpace({ spaceId, role: role as 'candidate' | 'interviewer' }));

      // Navigate to app
      navigate('/app');
      toast.success(`Joined space as ${role}`);
    } catch (error) {
      dispatch(setError(error instanceof Error ? error.message : 'Failed to join space'));
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = async (text: string, type: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCode(type);
      toast.success('Code copied to clipboard!');
      setTimeout(() => setCopiedCode(null), 2000);
    } catch (error) {
      toast.error('Failed to copy code');
    }
  };

  const proceedAsCreator = () => {
    if (generatedCodes) {
      dispatch(setSpace({ 
        spaceId: generatedCodes.spaceId, 
        role: 'interviewer' 
      }));
      navigate('/app');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 w-full">
      <div className="max-w-4xl mx-auto py-16 px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex items-center justify-center gap-3 mb-6">
            <div className="p-4 bg-primary rounded-full">
              <Brain className="h-10 w-10 text-primary-foreground" />
            </div>
            <h1 className="text-5xl font-bold text-slate-900">Crisp</h1>
          </div>
          <p className="text-xl text-slate-600 max-w-2xl mx-auto mb-4">
            AI-powered interview assistant for seamless candidate evaluation
          </p>
          <p className="text-lg text-slate-500">
            Create shared interview spaces or join existing ones
          </p>
        </div>

        {/* Action Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
          <Card className="hover:shadow-lg transition-shadow cursor-pointer group">
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <div className="p-2 bg-green-100 rounded-lg group-hover:bg-green-200 transition-colors">
                  <Plus className="h-6 w-6 text-green-600" />
                </div>
                Create Interview Space
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-muted-foreground">
                Generate a new interview space with separate codes for candidates and interviewers. 
                Perfect for conducting remote interviews with real-time synchronization.
              </p>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• Real-time progress tracking</li>
                <li>• Separate candidate and interviewer views</li>
                <li>• AI-powered question generation</li>
                <li>• Automatic scoring and feedback</li>
              </ul>
              <Button 
                onClick={() => setShowCreateModal(true)} 
                className="w-full"
                size="lg"
              >
                Create Space
              </Button>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow cursor-pointer group">
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg group-hover:bg-blue-200 transition-colors">
                  <LogIn className="h-6 w-6 text-blue-600" />
                </div>
                Join Interview Space
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-muted-foreground">
                Enter your unique code to join an existing interview space. 
                Your role (candidate or interviewer) is determined by your code.
              </p>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• Instant access with your code</li>
                <li>• Role-specific interface</li>
                <li>• Live synchronization</li>
                <li>• Resume from where you left off</li>
              </ul>
              <Button 
                onClick={() => setShowJoinModal(true)} 
                variant="outline" 
                className="w-full"
                size="lg"
              >
                Join Space
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Features */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              How It Works
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center space-y-3">
                <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
                  <span className="text-primary font-bold">1</span>
                </div>
                <h3 className="font-semibold">Create or Join</h3>
                <p className="text-sm text-muted-foreground">
                  Create a new interview space or join with your unique code
                </p>
              </div>
              <div className="text-center space-y-3">
                <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
                  <span className="text-primary font-bold">2</span>
                </div>
                <h3 className="font-semibold">Real-time Sync</h3>
                <p className="text-sm text-muted-foreground">
                  All progress syncs instantly between candidate and interviewer
                </p>
              </div>
              <div className="text-center space-y-3">
                <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
                  <span className="text-primary font-bold">3</span>
                </div>
                <h3 className="font-semibold">AI Analysis</h3>
                <p className="text-sm text-muted-foreground">
                  Get instant AI-powered scoring and detailed feedback
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Create Space Modal */}
        <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
          <DialogContent className="sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>Create Interview Space</DialogTitle>
            </DialogHeader>
            
            {!generatedCodes ? (
              <div className="space-y-4">
                <p className="text-muted-foreground">
                  Click the button below to generate a new interview space with unique codes 
                  for both candidate and interviewer roles.
                </p>
                <Button 
                  onClick={handleCreateSpace} 
                  disabled={isLoading}
                  className="w-full"
                  size="lg"
                >
                  {isLoading ? 'Creating Space...' : 'Generate Space & Codes'}
                </Button>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="text-center space-y-2">
                  <CheckCircle className="h-12 w-12 text-green-500 mx-auto" />
                  <h3 className="text-lg font-semibold">Space Created Successfully!</h3>
                  <p className="text-muted-foreground">
                    Share these codes with the respective participants
                  </p>
                </div>

                <Tabs defaultValue="candidate" className="w-full">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="candidate">Candidate Code</TabsTrigger>
                    <TabsTrigger value="interviewer">Interviewer Code</TabsTrigger>
                  </TabsList>
                  
                  <TabsContent value="candidate" className="space-y-4">
                    <div className="space-y-2">
                      <Label>Code for Candidate</Label>
                      <div className="flex gap-2">
                        <Input 
                          value={generatedCodes.candidateCode} 
                          readOnly 
                          className="font-mono"
                        />
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => copyToClipboard(generatedCodes.candidateCode, 'candidate')}
                        >
                          {copiedCode === 'candidate' ? (
                            <CheckCircle className="h-4 w-4 text-green-500" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Share this code with the candidate. They will see only the interview questions and can submit answers.
                      </p>
                    </div>
                  </TabsContent>
                  
                  <TabsContent value="interviewer" className="space-y-4">
                    <div className="space-y-2">
                      <Label>Code for Interviewer</Label>
                      <div className="flex gap-2">
                        <Input 
                          value={generatedCodes.interviewerCode} 
                          readOnly 
                          className="font-mono"
                        />
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => copyToClipboard(generatedCodes.interviewerCode, 'interviewer')}
                        >
                          {copiedCode === 'interviewer' ? (
                            <CheckCircle className="h-4 w-4 text-green-500" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Use this code to access the interviewer dashboard with real-time candidate progress and results.
                      </p>
                    </div>
                  </TabsContent>
                </Tabs>

                <div className="flex gap-3">
                  <Button 
                    variant="outline" 
                    onClick={() => {
                      setShowCreateModal(false);
                      setGeneratedCodes(null);
                    }}
                    className="flex-1"
                  >
                    Close
                  </Button>
                  <Button 
                    onClick={proceedAsCreator}
                    className="flex-1"
                  >
                    Proceed as Interviewer
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Join Space Modal */}
        <Dialog open={showJoinModal} onOpenChange={setShowJoinModal}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Join Interview Space</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="joinCode">Enter your code</Label>
                <Input
                  id="joinCode"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value)}
                  placeholder="e.g., abc123-candidate or abc123-interviewer"
                  className="font-mono"
                />
                <p className="text-sm text-muted-foreground">
                  Your role will be determined automatically based on your code
                </p>
              </div>
              
              <div className="flex gap-2">
                <Badge variant="secondary" className="text-xs">
                  Candidate codes end with "-candidate"
                </Badge>
                <Badge variant="secondary" className="text-xs">
                  Interviewer codes end with "-interviewer"
                </Badge>
              </div>

              <div className="flex gap-3">
                <Button 
                  variant="outline" 
                  onClick={() => {
                    setShowJoinModal(false);
                    setJoinCode('');
                  }}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button 
                  onClick={handleJoinSpace}
                  disabled={isLoading || !joinCode.trim()}
                  className="flex-1"
                >
                  {isLoading ? 'Joining...' : 'Join Space'}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};