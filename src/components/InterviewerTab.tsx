import React, { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { RootState } from '@/store';
import { setSearchTerm, setSortBy, setSortOrder, Candidate } from '@/store/slices/candidateSlice';
import { Search, Users, Trophy, Calendar, Eye, ArrowUpDown } from 'lucide-react';
import { format } from 'date-fns';
import { useSupabaseSync } from '@/hooks/useSupabaseSync';

export const InterviewerTab: React.FC = () => {
  const dispatch = useDispatch();
  useSupabaseSync(); // Enable real-time sync for interviewer
  const { candidates, searchTerm, sortBy, sortOrder } = useSelector((state: RootState) => state.candidates);
  const { spaceId, role } = useSelector((state: RootState) => state.space);
  const interviewState = useSelector((state: RootState) => state.interview);
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);

  const filteredAndSortedCandidates = React.useMemo(() => {
    let filtered = candidates.filter(candidate =>
      candidate.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      candidate.email.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return filtered.sort((a, b) => {
      let comparison = 0;
      switch (sortBy) {
        case 'score':
          comparison = b.finalScore - a.finalScore;
          break;
        case 'name':
          comparison = a.name.localeCompare(b.name);
          break;
        case 'date':
          comparison = new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime();
          break;
      }
      return sortOrder === 'desc' ? comparison : -comparison;
    });
  }, [candidates, searchTerm, sortBy, sortOrder]);

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getScoreBadgeVariant = (score: number): "default" | "secondary" | "destructive" => {
    if (score >= 80) return 'default';
    if (score >= 60) return 'secondary';
    return 'destructive';
  };

  const toggleSort = (column: 'score' | 'name' | 'date') => {
    if (sortBy === column) {
      dispatch(setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc'));
    } else {
      dispatch(setSortBy(column));
      dispatch(setSortOrder('desc'));
    }
  };

  const averageScore = candidates.length > 0 
    ? Math.round(candidates.reduce((sum, c) => sum + c.finalScore, 0) / candidates.length) 
    : 0;

  return (
    <div className="space-y-6 w-full">
      {/* Live Interview Status for Shared Spaces */}
      {spaceId && role === 'interviewer' && (
        <Card className="border-blue-200 bg-blue-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-blue-800">
              <Users className="h-5 w-5" />
              Live Interview Monitor
            </CardTitle>
          </CardHeader>
          <CardContent>
            {interviewState.isActive ? (
              <div className="space-y-2">
                <p className="text-blue-700">
                  <strong>{interviewState.candidateInfo.name || 'Candidate'}</strong> is currently taking the interview
                </p>
                <div className="flex items-center gap-4 text-sm text-blue-600">
                  <span>Question {interviewState.currentQuestionIndex + 1} of {interviewState.questions.length}</span>
                  <span>Time remaining: {Math.floor(interviewState.timeRemaining / 60)}:{(interviewState.timeRemaining % 60).toString().padStart(2, '0')}</span>
                </div>
              </div>
            ) : interviewState.candidateInfo.name ? (
              <p className="text-blue-700">
                Waiting for <strong>{interviewState.candidateInfo.name}</strong> to start the interview...
              </p>
            ) : (
              <p className="text-blue-700">
                Waiting for candidate to join and upload resume...
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Candidates</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{candidates.length}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average Score</CardTitle>
            <Trophy className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${getScoreColor(averageScore)}`}>
              {averageScore}/100
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Recent Interviews</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {candidates.filter(c => 
                new Date(c.completedAt).getTime() > Date.now() - 7 * 24 * 60 * 60 * 1000
              ).length}
            </div>
            <p className="text-xs text-muted-foreground">Last 7 days</p>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Candidate Dashboard</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name or email..."
                value={searchTerm}
                onChange={(e) => dispatch(setSearchTerm(e.target.value))}
                className="pl-9"
              />
            </div>
            <Select value={sortBy} onValueChange={(value) => dispatch(setSortBy(value as any))}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Sort by..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="score">Score</SelectItem>
                <SelectItem value="name">Name</SelectItem>
                <SelectItem value="date">Date</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Candidates Table */}
          {filteredAndSortedCandidates.length > 0 ? (
            <div className="rounded-md border w-full overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>
                      <Button
                        variant="ghost"
                        className="h-auto p-0 font-semibold"
                        onClick={() => toggleSort('name')}
                      >
                        Name
                        <ArrowUpDown className="ml-2 h-4 w-4" />
                      </Button>
                    </TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>
                      <Button
                        variant="ghost"
                        className="h-auto p-0 font-semibold"
                        onClick={() => toggleSort('score')}
                      >
                        Score
                        <ArrowUpDown className="ml-2 h-4 w-4" />
                      </Button>
                    </TableHead>
                    <TableHead>
                      <Button
                        variant="ghost"
                        className="h-auto p-0 font-semibold"
                        onClick={() => toggleSort('date')}
                      >
                        Date
                        <ArrowUpDown className="ml-2 h-4 w-4" />
                      </Button>
                    </TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAndSortedCandidates.map((candidate) => (
                    <TableRow key={candidate.id}>
                      <TableCell className="font-medium">{candidate.name}</TableCell>
                      <TableCell className="text-muted-foreground">{candidate.email}</TableCell>
                      <TableCell>
                        <Badge variant={getScoreBadgeVariant(candidate.finalScore)}>
                          {candidate.finalScore}/100
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {format(new Date(candidate.completedAt), 'MMM dd, yyyy')}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedCandidate(candidate)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-12">
              <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No candidates found</h3>
              <p className="text-muted-foreground">
                {searchTerm ? 'Try adjusting your search criteria' : 'Completed interviews will appear here'}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Candidate Detail Modal */}
      <Dialog open={!!selectedCandidate} onOpenChange={() => setSelectedCandidate(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Candidate Details</DialogTitle>
          </DialogHeader>
          {selectedCandidate && (
            <div className="space-y-6">
              {/* Candidate Info */}
              <Card>
                <CardHeader>
                  <CardTitle>Profile Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <strong>Name:</strong> {selectedCandidate.name}
                    </div>
                    <div>
                      <strong>Email:</strong> {selectedCandidate.email}
                    </div>
                    <div>
                      <strong>Phone:</strong> {selectedCandidate.phone}
                    </div>
                    <div>
                      <strong>Interview Date:</strong> {format(new Date(selectedCandidate.completedAt), 'PPP')}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Final Score and Summary */}
              <Card>
                <CardHeader>
                  <CardTitle>Interview Results</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="text-center">
                    <div className={`text-4xl font-bold mb-2 ${getScoreColor(selectedCandidate.finalScore)}`}>
                      {selectedCandidate.finalScore}/100
                    </div>
                    <p className="text-muted-foreground">{selectedCandidate.summary}</p>
                  </div>
                </CardContent>
              </Card>

              {/* Questions and Answers */}
              <Card>
                <CardHeader>
                  <CardTitle>Interview Chat History</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {selectedCandidate.questions.map((question, index) => (
                      <div key={question.id} className="border rounded-lg p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <Badge variant={question.difficulty === 'Easy' ? 'secondary' : 
                                        question.difficulty === 'Medium' ? 'default' : 'destructive'}>
                            {question.difficulty} - Question {index + 1}
                          </Badge>
                          {question.score && (
                            <Badge variant={getScoreBadgeVariant(question.score * 10)}>
                              {question.score}/10
                            </Badge>
                          )}
                        </div>
                        <div>
                          <strong>Q:</strong> {question.text}
                        </div>
                        <div className="bg-muted p-3 rounded">
                          <strong>A:</strong> {question.answer || 'No answer provided'}
                        </div>
                        {question.feedback && (
                          <div className="text-sm text-muted-foreground">
                            <strong>Feedback:</strong> {question.feedback}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};