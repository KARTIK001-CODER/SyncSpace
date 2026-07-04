import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import { 
  Settings as SettingsIcon, Sparkles, Sliders, 
  Check, ShieldAlert, CheckCircle
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import type { Theme } from '../context/ThemeContext';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';

export const Settings: React.FC = () => {
  const { user, updateUser } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();

  const [username, setUsername] = useState(user?.username || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [skillsText, setSkillsText] = useState(user?.skills?.join(', ') || '');
  const [timezone, setTimezone] = useState(user?.timezone || 'UTC');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) { setAvatarFile(file); setAvatarPreview(URL.createObjectURL(file)); }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true); setSuccess(false); setErrorMsg(null);
    try {
      const formData = new FormData();
      formData.append('username', username); formData.append('bio', bio);
      formData.append('skills', skillsText); formData.append('timezone', timezone);
      if (avatarFile) formData.append('avatar', avatarFile);
      const res = await axios.put('/api/users/profile', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      updateUser({ username: res.data.username, bio: res.data.bio, skills: res.data.skills, timezone: res.data.timezone, avatar: res.data.avatar });
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) { setErrorMsg(err.response?.data?.error || 'Failed to update profile.'); }
    finally { setSaving(false); }
  };

  const timezones = ['UTC', 'EST', 'PST', 'CET', 'IST', 'JST', 'GMT', 'Asia/Kolkata', 'America/New_York', 'Europe/London'];

  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6">
      <div className="flex items-center gap-2.5">
        <SettingsIcon className="text-brand-cyan" size={22} />
        <div>
          <h1 className="text-xl font-bold text-slate-100">Settings</h1>
          <p className="text-sm text-slate-500 mt-0.5">Manage your profile and preferences.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 glass-card p-6">
          <h3 className="text-sm font-semibold text-slate-200 mb-5 pb-3 border-b border-slate-800/40">Profile</h3>

          {errorMsg && <div className="mb-4 p-3 bg-red-950/50 border border-red-900/50 rounded-lg text-xs text-red-300 text-center">{errorMsg}</div>}
          {success && <div className="mb-4 p-3 bg-emerald-950/50 border border-emerald-900/50 rounded-lg text-xs text-emerald-300 text-center flex items-center justify-center gap-1.5"><CheckCircle size={14} /> Saved</div>}

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="flex items-center gap-4 mb-4">
              <div className="relative h-14 w-14 rounded-full overflow-hidden border border-slate-700/60 bg-slate-900 shrink-0">
                <img src={avatarPreview || user?.avatar} alt="" className="h-full w-full object-cover" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Avatar</label>
                <input type="file" accept="image/*" onChange={handleAvatarChange}
                  className="text-xs text-slate-500 file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-800 file:text-slate-200 hover:file:bg-slate-700 cursor-pointer" />
              </div>
            </div>

            <Input label="Username" type="text" value={username} onChange={(e) => setUsername(e.target.value)} required />
            
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Bio</label>
              <textarea value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Full-stack developer, open-source enthusiast..."
                className="w-full bg-slate-900/60 border border-slate-700/60 rounded-lg px-3.5 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-brand-cyan/30 min-h-[80px]" />
            </div>

            <Input label="Skills (comma separated)" type="text" placeholder="TypeScript, React, Node.js"
              value={skillsText} onChange={(e) => setSkillsText(e.target.value)} />

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Timezone</label>
              <select value={timezone} onChange={(e) => setTimezone(e.target.value)}
                className="w-full bg-slate-900/60 border border-slate-700/60 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-1 focus:ring-brand-cyan/30">
                {timezones.map((tz) => <option key={tz} value={tz}>{tz}</option>)}
              </select>
            </div>

            <Button type="submit" variant="primary" className="gradient-brand text-white font-semibold" loading={saving}>
              Save Changes
            </Button>
          </form>
        </div>

        <div className="glass-card p-6 space-y-5">
          <div>
            <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-1.5 pb-3 border-b border-slate-800/40">
              <Sliders size={14} /> Theme
            </h3>
            <p className="text-xs text-slate-500 mt-3 mb-4">Choose your preferred visual layout.</p>
          </div>
          <div className="space-y-2.5">
            {[
              { id: 'dark' as Theme, name: 'Dark', desc: 'Low eye strain carbon design.' },
              { id: 'cyberpunk' as Theme, name: 'Cyberpunk', desc: 'High-contrast neon accents.' },
              { id: 'light' as Theme, name: 'Light', desc: 'Bright, clean interface.' },
            ].map((t) => (
              <button key={t.id} onClick={() => setTheme(t.id)}
                className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                  theme === t.id ? 'border-brand-cyan/40 bg-brand-cyan/5' : 'border-slate-800/40 bg-slate-900/30 hover:bg-slate-900/50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-200">{t.name}</span>
                  {theme === t.id && <Check size={13} className="text-brand-cyan" />}
                </div>
                <p className="text-[10px] text-slate-500 mt-0.5">{t.desc}</p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
export default Settings;
