import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Terminal, Users, Loader2 } from 'lucide-react';
import { Button } from '../components/ui/Button';

export const JoinWorkspace: React.FC = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();

  const [inviteData, setInviteData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    if (!token) { setError('No invitation token provided.'); setLoading(false); return; }
    const fetchInvite = async () => {
      try {
        const res = await axios.get(`/api/workspaces/invitations/${token}`);
        setInviteData(res.data);
      } catch (err: any) { setError(err.response?.data?.error || 'Invalid or expired invitation.'); }
      finally { setLoading(false); }
    };
    fetchInvite();
  }, [token]);

  const handleJoin = async () => {
    setJoining(true);
    try {
      const res = await axios.post(`/api/workspaces/invitations/${token}/accept`);
      navigate(`/workspace/${res.data.workspaceId}`);
    } catch (err: any) { setError(err.response?.data?.error || 'Failed to join workspace.'); setJoining(false); }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-dark-bg">
        <Loader2 className="animate-spin text-slate-400" size={28} />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-dark-bg py-12 px-4">
      <div className="max-w-md w-full space-y-6 glass-card p-8">
        <div className="text-center">
          <div className="flex justify-center mb-4">
            <div className="h-12 w-12 rounded-xl gradient-brand flex items-center justify-center shadow-lg shadow-brand-cyan/20">
              <Terminal className="text-white" size={22} />
            </div>
          </div>
          <h2 className="text-xl font-bold text-slate-100">Join Workspace</h2>
          {inviteData && (
            <p className="text-sm text-slate-500 mt-1">
              Invited by <span className="text-slate-200 font-semibold">{inviteData.invitedBy?.username}</span>
            </p>
          )}
        </div>

        {error ? (
          <div className="p-3 bg-red-950/50 border border-red-900/50 rounded-lg text-xs text-red-300 text-center">{error}</div>
        ) : (
          <Button onClick={handleJoin} loading={joining}
            className="w-full gradient-brand text-white font-semibold flex items-center justify-center gap-2">
            <Users size={16} /> Accept Invitation
          </Button>
        )}

        <div className="text-center">
          <Button variant="ghost" onClick={() => navigate('/')} className="text-xs text-slate-500 hover:text-slate-200">
            Return to Dashboard
          </Button>
        </div>
      </div>
    </div>
  );
};
export default JoinWorkspace;
