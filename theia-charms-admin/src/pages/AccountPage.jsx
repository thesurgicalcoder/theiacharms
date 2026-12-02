import { useState } from 'react';
import { api } from '../services/adminApi';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ErrorBox, PageHeader, RoleBadge } from '../components/ui';

export default function AccountPage() {
  const { user } = useAuth(); const toast = useToast();
  const [f, setF] = useState({ current: '', next: '', again: '' }); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setErr('');
    if (f.next.length < 10) return setErr('The new password must be at least 10 characters.');
    if (f.next !== f.again) return setErr('The two new passwords do not match.');
    setBusy(true);
    try { await api.changePassword(f.current, f.next); toast('Password changed'); setF({ current: '', next: '', again: '' }); } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <>
      <PageHeader title="My Account" subtitle="Your login details" />
      <div className="card mb-6 max-w-xl"><p className="text-lg font-medium">{user.name}</p><p className="text-sm text-brand-dark/60">{user.email}</p><div className="mt-2"><RoleBadge role={user.role} /></div></div>
      <form onSubmit={submit} className="card max-w-xl space-y-4">
        <h2 className="text-xl text-brand-burgundy">Change password</h2>
        <ErrorBox error={err} />
        <div><label className="label" htmlFor="cur">Current password</label><input id="cur" type="password" required autoComplete="current-password" className="input" value={f.current} onChange={set('current')} /></div>
        <div><label className="label" htmlFor="new">New password (10+ characters)</label><input id="new" type="password" required minLength={10} autoComplete="new-password" className="input" value={f.next} onChange={set('next')} /></div>
        <div><label className="label" htmlFor="again">Repeat new password</label><input id="again" type="password" required autoComplete="new-password" className="input" value={f.again} onChange={set('again')} /></div>
        <button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Change password'}</button>
      </form>
    </>
  );
}
