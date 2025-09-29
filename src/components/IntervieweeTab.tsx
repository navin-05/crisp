import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { RootState } from '@/store';
import { 
  setCandidateInfo, 
  startInterview, 
  setCurrentAnswer, 
  submitAnswer, 
  updateTimer,
  completeInterview,
  setQuestionScore
} from '@/store/slices/interviewSlice';
import { addCandidate } from '@/store/slices/candidateSlice';
import { setError, setLoading } from '@/store/slices/uiSlice';
import { ResumeUpload } from './ResumeUpload';
import { generateInterviewQuestions, scoreAnswer, generateFinalSummary } from '@/utils/aiService';
import { Clock, Send, CircleCheck as CheckCircle, CircleAlert as AlertCircle } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { useSupabaseSync } from '@/hooks/useSupabaseSync';

export const IntervieweeTab: React.FC = () => {
  const dispatch = useDispatch();
  const { syncToSupabase } = useSupabaseSync();
  const { 
    isActive, 
    candidateInfo, 
    questions, 
    currentQuestionIndex, 
    timeRemaining, 
    isTimerRunning, 
    currentAnswer,
    finalScore,
    summary
  } = useSelector((state: RootState) => state.interview);
  const { spaceId, role } = useSelector((state: RootState) => state.space);
  
  const [missingFields, setMissingFields] = useState<string[]>([]);
  const [isReadyToStart, setIsReadyToStart] = useState(false);

  useEffect(() => {
    const missing = [];
    if (!candidateInfo.name) missing.push('name');
    if (!candidateInfo.email) missing.push('email');
    if (!candidateInfo.phone) missing.push('phone');
    if (!candidateInfo.resumeText) missing.push('resume');
    
    setMissingFields(missing);
    setIsReadyToStart(missing.length === 0);
  }, [candidateInfo]);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isTimerRunning && timeRemaining > 0) {
      timer = setInterval(() => {
        dispatch(updateTimer());
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [isTimerRunning, timeRemaining, dispatch]);

  useEffect(() => {
    // Auto-score answers and complete interview
    if (isActive && questions.length > 0 && currentQuestionIndex >= questions.length) {
      handleCompleteInterview();
    }
  }, [currentQuestionIndex, questions.length, isActive]);

  const handleStartInterview = async () => {
    try {
      dispatch(setLoading(true));
      const aiQuestions = await generateInterviewQuestions();
      
      const formattedQuestions = aiQuestions.map((q, index) => ({
        id: uuidv4(),
        text: q.question,
        difficulty: q.difficulty,
        timeLimit: q.difficulty === 'Easy' ? 20 : q.difficulty === 'Medium' ? 60 : 120,
      }));

      dispatch(startInterview(formattedQuestions));
    } catch (error) {
      dispatch(setError('Failed to generate interview questions. Please try again.'));
    } finally {
      dispatch(setLoading(false));
    }
  };

  const handleSubmitAnswer = async () => {
    dispatch(submitAnswer());
    
    // Sync to Supabase if in shared space
    if (spaceId && role === 'candidate') {
      // The useSupabaseSync hook will handle the sync automatically
    }
    dispatch(setLoading(false));
  };

  const handleCompleteInterview = async () => {
    try {
      dispatch(setLoading(true));
      
      // Score all answers
      for (let i = 0; i < questions.length; i++) {
        const question = questions[i];
        if (question.answer && !question.score) {
          const aiScore = await scoreAnswer(question.text, question.answer, question.difficulty);
          dispatch(setQuestionScore({ index: i, score: aiScore.score, feedback: aiScore.feedback }));
        }
      }

      // Generate final summary
      const result = await generateFinalSummary(questions, candidateInfo.name);
      dispatch(completeInterview(result));

      // Add to candidates list
      dispatch(addCandidate({
        id: uuidv4(),
        name: candidateInfo.name,
        email: candidateInfo.email,
        phone: candidateInfo.phone,
        resumeText: candidateInfo.resumeText,
        finalScore: result.score,
        summary: result.summary,
        questions: questions,
        completedAt: new Date().toISOString(),
        startedAt: new Date().toISOString(),
      }));

    } catch (error) {
      dispatch(setError('Failed to complete interview. Please try again.'));
    } finally {
      dispatch(setLoading(false));
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const currentQuestion = questions[currentQuestionIndex];
  const progress = questions.length > 0 ? ((currentQuestionIndex + 1) / questions.length) * 100 : 0;

  if (!isActive && finalScore !== undefined) {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-500" />
              Interview Completed!
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-center space-y-4">
              <div className="text-4xl font-bold text-primary">{finalScore}/100</div>
              <p className="text-muted-foreground">{summary}</p>
            </div>
            <Button 
              onClick={() => window.location.reload()} 
              className="w-full"
            >
              Start New Interview
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!isActive) {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Upload Your Resume</CardTitle>
          </CardHeader>
          <CardContent>
            <ResumeUpload />
          </CardContent>
        </Card>

        {candidateInfo.resumeText && (
          <Card>
            <CardHeader>
              <CardTitle>Candidate Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Full Name *</Label>
                  <Input
                    id="name"
                    value={candidateInfo.name}
                    onChange={(e) => dispatch(setCandidateInfo({ name: e.target.value }))}
                    placeholder="Enter your full name"
                    className={missingFields.includes('name') ? 'border-red-500' : ''}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email Address *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={candidateInfo.email}
                    onChange={(e) => dispatch(setCandidateInfo({ email: e.target.value }))}
                    placeholder="Enter your email"
                    className={missingFields.includes('email') ? 'border-red-500' : ''}
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="phone">Phone Number *</Label>
                  <Input
                    id="phone"
                    value={candidateInfo.phone}
                    onChange={(e) => dispatch(setCandidateInfo({ phone: e.target.value }))}
                    placeholder="Enter your phone number"
                    className={missingFields.includes('phone') ? 'border-red-500' : ''}
                  />
                </div>
              </div>
              
              {missingFields.length > 0 && (
                <div className="flex items-center gap-2 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
                  <AlertCircle className="h-4 w-4 text-yellow-600" />
                  <p className="text-sm text-yellow-800">
                    Please provide the missing information: {missingFields.join(', ')}
                  </p>
                </div>
              )}

              <Button 
                onClick={handleStartInterview} 
                disabled={!isReadyToStart}
                className="w-full"
              >
                Start Interview
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Interview in Progress</span>
            <Badge variant={currentQuestion?.difficulty === 'Easy' ? 'secondary' : 
                          currentQuestion?.difficulty === 'Medium' ? 'default' : 'destructive'}>
              {currentQuestion?.difficulty}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>Question {currentQuestionIndex + 1} of {questions.length}</span>
              <span>Progress: {Math.round(progress)}%</span>
            </div>
            <Progress value={progress} className="w-full" />
          </div>

          <div className="flex items-center justify-center gap-2 p-4 bg-muted rounded-lg">
            <Clock className="h-5 w-5" />
            <span className="text-lg font-mono">
              {formatTime(timeRemaining)}
            </span>
          </div>

          {currentQuestion && (
            <Card>
              <CardContent className="pt-6">
                <p className="text-lg font-medium mb-4">{currentQuestion.text}</p>
                <div className="space-y-4">
                  <Textarea
                    value={currentAnswer}
                    onChange={(e) => dispatch(setCurrentAnswer(e.target.value))}
                    placeholder="Type your answer here..."
                    className="min-h-[120px]"
                  />
                  <Button onClick={handleSubmitAnswer} className="w-full">
                    <Send className="h-4 w-4 mr-2" />
                    Submit Answer
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </CardContent>
      </Card>
    </div>
  );
};