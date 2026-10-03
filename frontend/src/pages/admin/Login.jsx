import { useState } from 'react';
import { useNavigate } from 'react-router';
import { loginAdmin, setAuthToken } from '../../utils/api';
import Button from '../../components/ui/Button';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const data = await loginAdmin(email, password);
      setAuthToken(data.token);
      navigate('/admin');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="max-w-md mx-auto px-6 py-20">
      <div className="bg-black border-2 border-slate-700 p-8 shadow-2xl rounded-lg">
        <h1 className="text-3xl font-mono font-bold text-slate-200 mb-8 text-center uppercase tracking-widest">Admin Login</h1>
        
        {error && <div className="bg-red-900/30 border border-red-500 text-red-400 p-3 mb-6 font-mono text-sm">{error}</div>}
        
        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label className="block text-xs font-mono text-slate-500 mb-2 uppercase">Email</label>
            <input 
              type="email" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-black border border-slate-700 p-3 text-slate-200 focus:outline-none focus:border-purple-500 font-mono"
              required
            />
          </div>
          
          <div>
            <label className="block text-xs font-mono text-slate-500 mb-2 uppercase">Password</label>
            <input 
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-black border border-slate-700 p-3 text-slate-200 focus:outline-none focus:border-purple-500 font-mono"
              required
            />
          </div>
          
          <Button variant="primary" className="w-full py-3 text-lg">LOGIN</Button>
        </form>
      </div>
    </div>
  );
}
