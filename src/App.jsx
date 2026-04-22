import React, { useState, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  onSnapshot, 
  doc, 
  setDoc, 
  deleteDoc 
} from 'firebase/firestore';
import * as Icons from 'lucide-react';

// ==========================================================
// 1. KONFIGURASI FIREBASE (SUDAH DIUPDATE DARI FOTO ANDA)
// ==========================================================
const firebaseConfig = typeof __firebase_config !== 'undefined' 
  ? JSON.parse(__firebase_config) 
  : {
      apiKey: "AIzaSyCxX-Jz2T3qPZ_R4R_r6n-F9p_D4f_S4I", 
      authDomain: "mlbb-local-torney-4560b.firebaseapp.com",
      projectId: "mlbb-local-torney-4560b",
      storageBucket: "mlbb-local-torney-4560b.firebasestorage.app",
      messagingSenderId: "610996881774",
      appId: "1:610996881774:web:865509930f3a63ec50f38b"
    };

// Pengecekan apakah config sudah diisi (Sekarang sudah valid karena menggunakan data Anda)
const isConfigValid = firebaseConfig.apiKey && firebaseConfig.apiKey !== "AIzaSyCxX-Jz2T3qPZ_R4R_r6n-F9p_D4f_S4I";

let app, auth, db;
if (isConfigValid || typeof __firebase_config !== 'undefined') {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
}

// Sanitasi appId agar tidak merusak struktur path Firestore
const rawAppId = typeof __app_id !== 'undefined' ? __app_id : 'mlbb-tourney-v1';
const appId = String(rawAppId).split('/').join('_').split('.').join('_');

const getCurrentMonth = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

// Helper untuk render ikon secara aman
const Icon = ({ name, size = 20, className = "" }) => {
  const LucideIcon = Icons[name];
  if (!LucideIcon || typeof LucideIcon !== 'function') return null;
  return <LucideIcon size={size} className={className} />;
};

export default function App() {
  const [teams, setTeams] = useState([]);
  const [matches, setMatches] = useState([]);
  const [activeTab, setActiveTab] = useState('jadwal');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [user, setUser] = useState(null);

  useEffect(() => {
    if (!isConfigValid && typeof __firebase_config === 'undefined') return;

    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (err) {
        console.error("Auth Error:", err);
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, (u) => setUser(u));
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user || !db) return;

    const teamsRef = collection(db, 'artifacts', appId, 'public', 'data', 'teams');
    const unsubT = onSnapshot(teamsRef, (s) => {
      setTeams(s.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (err) => console.error("Teams Sync Error:", err));

    const matchesRef = collection(db, 'artifacts', appId, 'public', 'data', 'matches');
    const unsubM = onSnapshot(matchesRef, (s) => {
      setMatches(s.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (err) => console.error("Matches Sync Error:", err));

    return () => { unsubT(); unsubM(); };
  }, [user]);

  if (!isConfigValid && typeof __firebase_config === 'undefined') {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 text-center">
        <div className="bg-slate-900 p-8 rounded-3xl border border-amber-500/50 shadow-2xl max-w-md">
          <Icon name="ShieldAlert" size={64} className="text-amber-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-white mb-2">Konfigurasi Diperlukan</h1>
          <p className="text-slate-400 text-sm mb-6 leading-relaxed">
            Anda belum memasukkan <b>Firebase Config</b> di dalam kode <code>App.jsx</code>. Silakan ganti bagian <code>firebaseConfig</code> dengan data dari foto yang Anda temukan tadi.
          </p>
          <div className="bg-slate-950 p-4 rounded-xl text-left font-mono text-[10px] text-amber-200 border border-slate-800">
            Pastikan data di App.jsx sudah sesuai dengan Firebase Console...
          </div>
        </div>
      </div>
    );
  }

  const saveToDb = async (coll, id, data) => {
    if (!user) return;
    try {
      await setDoc(doc(db, 'artifacts', appId, 'public', 'data', coll, id), data);
    } catch (e) {
      console.error("Save Error:", e);
    }
  };

  const getTeamName = (id) => {
    const team = teams.find(t => t.id === id);
    return team ? String(team.name) : 'Tim Tidak Dikenal';
  };

  const navigate = (tab) => {
    setActiveTab(tab);
    setIsMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans">
      <nav className="bg-slate-900 border-b border-slate-800 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 flex justify-between items-center h-16">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('jadwal')}>
            <Icon name="Swords" className="text-amber-500" size={28} />
            <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-amber-400 to-orange-500 uppercase tracking-tighter">MLBB LOKAL</span>
          </div>
          <div className="hidden md:flex space-x-1">
            <NavBtn label="Jadwal" active={activeTab === 'jadwal'} onClick={() => navigate('jadwal')} icon="Calendar" />
            <NavBtn label="Klasemen" active={activeTab === 'klasemen'} onClick={() => navigate('klasemen')} icon="Trophy" />
            <NavBtn label="Daftar" active={activeTab === 'daftar'} onClick={() => navigate('daftar')} icon="UserPlus" />
            <NavBtn label="Admin" active={activeTab === 'admin'} onClick={() => navigate('admin')} icon="ShieldAlert" isSpecial />
          </div>
          <div className="md:hidden">
            <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="p-2"><Icon name="Menu" size={28} /></button>
          </div>
        </div>
        {isMobileMenuOpen && (
          <div className="md:hidden bg-slate-900 border-b border-slate-800 p-4 flex flex-col gap-2">
             <button onClick={() => navigate('jadwal')} className="text-left p-3 flex items-center gap-3 bg-slate-800/50 rounded-xl"><Icon name="Calendar" size={18}/> Jadwal</button>
             <button onClick={() => navigate('klasemen')} className="text-left p-3 flex items-center gap-3 bg-slate-800/50 rounded-xl"><Icon name="Trophy" size={18}/> Klasemen</button>
             <button onClick={() => navigate('daftar')} className="text-left p-3 flex items-center gap-3 bg-slate-800/50 rounded-xl"><Icon name="UserPlus" size={18}/> Daftar</button>
             <button onClick={() => navigate('admin')} className="text-left p-3 flex items-center gap-3 font-bold text-amber-500 bg-amber-500/10 rounded-xl"><Icon name="ShieldAlert" size={18}/> Admin</button>
          </div>
        )}
      </nav>

      <main className="max-w-4xl mx-auto px-4 py-8">
        {!user ? (
          <div className="text-center py-20 flex flex-col items-center gap-4">
            <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-amber-500"></div>
            <p className="text-slate-500 font-bold">Menghubungkan ke Database...</p>
          </div>
        ) : (
          <div className="animate-in fade-in duration-700">
            {activeTab === 'jadwal' && <JadwalView matches={matches} getTeamName={getTeamName} />}
            {activeTab === 'klasemen' && <KlasemenView teams={teams} />}
            {activeTab === 'daftar' && <DaftarView onAdd={(t) => saveToDb('teams', t.id, t)} />}
            {activeTab === 'admin' && !isAdmin && <AdminLogin onLogin={() => setIsAdmin(true)} />}
            {activeTab === 'admin' && isAdmin && (
              <AdminPanel 
                teams={teams} matches={matches} 
                onApprove={(id) => { const t = teams.find(x => x.id === id); if(t) saveToDb('teams', id, {...t, status:'approved'}); }}
                onReject={(id) => deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'teams', id))}
                onAddMatch={(m) => saveToDb('matches', m.id, m)}
                onSetWinner={async (mId, wId) => {
                  const m = matches.find(x => x.id === mId);
                  if(!m) return;
                  await saveToDb('matches', mId, {...m, status:'completed', winnerId: wId});
                  const teamIds = [m.team1Id, m.team2Id];
                  for (const id of teamIds) {
                    const t = teams.find(x => x.id === id);
                    if (t) await saveToDb('teams', id, {
                      ...t, 
                      points: Number(t.points||0) + (id===wId?3:0), 
                      matchesPlayed: Number(t.matchesPlayed||0)+1
                    });
                  }
                }}
                onLogout={() => setIsAdmin(false)}
                getTeamName={getTeamName}
              />
            )}
          </div>
        )}
      </main>
    </div>
  );
}

function NavBtn({ label, active, onClick, icon, isSpecial }) {
  return (
    <button onClick={onClick} className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold text-sm transition-all ${active ? (isSpecial ? 'bg-amber-600 text-white' : 'bg-blue-600 text-white') : 'text-slate-400 hover:bg-slate-800'}`}>
      <Icon name={icon} size={18} /> {String(label)}
    </button>
  );
}

function JadwalView({ matches, getTeamName }) {
  const list = matches.filter(m => m.status === 'upcoming').sort((a,b) => new Date(`${a.date} ${a.time}`) - new Date(`${b.date} ${b.time}`));
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold border-l-4 border-blue-500 pl-3 uppercase tracking-tighter flex items-center gap-2">
        <Icon name="Calendar" className="text-blue-500" /> JADWAL PERTANDINGAN
      </h2>
      {list.map(m => (
        <div key={m.id} className="bg-slate-900 p-6 rounded-xl border border-slate-800 shadow-xl border-l-4 border-l-blue-600 text-white">
          <div className="flex justify-between text-[10px] text-slate-500 mb-4 border-b border-slate-800 pb-2 font-black uppercase tracking-widest">
            <span>{String(m.date)}</span><span>{String(m.time)} WITA</span>
          </div>
          <div className="flex justify-between items-center text-center">
            <div className="flex-1 font-bold text-lg">{getTeamName(m.team1Id)}</div>
            <div className="px-4 text-slate-700 italic font-black text-2xl">VS</div>
            <div className="flex-1 font-bold text-lg">{getTeamName(m.team2Id)}</div>
          </div>
        </div>
      ))}
      {list.length === 0 && <div className="text-center py-20 bg-slate-900/50 rounded-2xl border border-dashed border-slate-800 text-slate-600 italic font-bold">Belum ada pertandingan terjadwal.</div>}
    </div>
  );
}

function KlasemenView({ teams }) {
  const [m, setM] = useState(getCurrentMonth());
  const list = teams.filter(t => t.status === 'approved' && t.month === m).sort((a,b) => b.points - a.points);
  const months = [...new Set(teams.filter(t => t.status === 'approved').map(t => t.month)), getCurrentMonth()].sort().reverse();

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold border-l-4 border-amber-500 pl-3 uppercase tracking-tighter flex items-center gap-2">
          <Icon name="Trophy" className="text-amber-500" /> LEADERBOARD
        </h2>
        <select value={m} onChange={e => setM(e.target.value)} className="bg-slate-800 p-2 rounded-lg text-sm outline-none border border-slate-700 cursor-pointer text-white">
          {months.map(mo => <option key={String(mo)} value={String(mo)}>{String(mo)}</option>)}
        </select>
      </div>
      <div className="bg-slate-900 rounded-2xl overflow-hidden border border-slate-800 shadow-2xl overflow-x-auto text-white">
        <table className="w-full text-left">
          <thead className="bg-slate-800/50 text-slate-500 text-[10px] uppercase tracking-widest font-black">
            <tr><th className="p-4 text-center">Pos</th><th className="p-4">Tim</th><th className="p-4 text-center">Main</th><th className="p-4 text-center text-amber-500">Pts</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-800/50">
            {list.map((t, i) => (
              <tr key={t.id} className="hover:bg-slate-800/20 transition-colors">
                <td className="p-4 text-center font-bold text-slate-500">{i+1}</td>
                <td className="p-4">
                  <div className="font-bold text-white text-lg">{String(t.name)}</div>
                  <div className="text-[10px] text-slate-600 uppercase font-bold">{String(t.captain)}</div>
                </td>
                <td className="p-4 text-center font-bold text-slate-400">{t.matchesPlayed || 0}</td>
                <td className="p-4 text-center font-black text-amber-500 text-2xl">{t.points || 0}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {list.length === 0 && <p className="p-20 text-center text-slate-700 font-bold italic">Belum ada data untuk periode ini.</p>}
      </div>
    </div>
  );
}

function DaftarView({ onAdd }) {
  const [f, setF] = useState({ name: '', cap: '', wa: '' });
  const [ok, setOk] = useState(false);
  const send = (e) => {
    e.preventDefault();
    onAdd({ 
      id: 't'+Date.now(), 
      name: f.name, 
      captain: f.cap, 
      contact: f.wa, 
      points: 0, 
      matchesPlayed: 0, 
      status: 'pending', 
      month: getCurrentMonth() 
    });
    setOk(true);
  };
  if (ok) return (
    <div className="max-w-md mx-auto text-center py-16 bg-slate-900 rounded-3xl border border-amber-500/30 p-8 shadow-2xl">
      <div className="w-20 h-20 bg-amber-500/10 rounded-full flex items-center justify-center mx-auto mb-6"><Icon name="Clock" size={40} className="text-amber-500 animate-pulse"/></div>
      <h3 className="text-2xl font-black mb-3 text-white">Menunggu Verifikasi</h3>
      <p className="text-sm text-slate-400 leading-relaxed">Pendaftaran diterima! Silakan transfer biaya pendaftaran <b>Rp 50.000</b> ke rekening <b>BCA 1234-567-890 a.n Admin MLBB</b>. Tim Anda akan muncul setelah admin memverifikasi bukti transfer.</p>
      <button onClick={() => setOk(false)} className="mt-8 text-blue-400 font-bold text-xs uppercase hover:underline">Daftar tim lainnya?</button>
    </div>
  );
  return (
    <form onSubmit={send} className="max-w-md mx-auto bg-slate-900 p-8 rounded-3xl border border-slate-800 space-y-6 shadow-2xl">
      <h2 className="text-2xl font-black mb-2 flex items-center gap-2 uppercase tracking-tight text-blue-500">
        <Icon name="UserPlus" size={28}/> PENDAFTARAN
      </h2>
      <div className="space-y-4">
        <div>
          <label className="text-[10px] font-black text-slate-500 uppercase mb-1 block tracking-widest">Nama Tim</label>
          <input type="text" required placeholder="E.g. INDO PRIDE" value={f.name} onChange={e => setF({...f, name: e.target.value})} className="w-full bg-slate-950 border border-slate-800 p-4 rounded-xl outline-none focus:border-blue-500 transition-all text-white" />
        </div>
        <div>
          <label className="text-[10px] font-black text-slate-500 uppercase mb-1 block tracking-widest">ID Captain</label>
          <input type="text" required placeholder="Username MLBB" value={f.cap} onChange={e => setF({...f, cap: e.target.value})} className="w-full bg-slate-950 border border-slate-800 p-4 rounded-xl outline-none focus:border-blue-500 transition-all text-white" />
        </div>
        <div>
          <label className="text-[10px] font-black text-slate-500 uppercase mb-1 block tracking-widest">WhatsApp</label>
          <input type="tel" required placeholder="08..." value={f.wa} onChange={e => setF({...f, wa: e.target.value})} className="w-full bg-slate-950 border border-slate-800 p-4 rounded-xl outline-none focus:border-blue-500 transition-all text-white" />
        </div>
      </div>
      <button type="submit" className="w-full bg-blue-600 p-5 rounded-2xl font-black shadow-lg shadow-blue-900/20 active:scale-95 transition-all text-white uppercase tracking-tighter text-lg">REGISTER & PAY</button>
    </form>
  );
}

function AdminLogin({ onLogin }) {
  const [p, setP] = useState('');
  return (
    <div className="max-w-xs mx-auto mt-10 text-center bg-slate-900 p-10 rounded-[2.5rem] border border-slate-800 shadow-2xl">
      <div className="w-16 h-16 bg-amber-500/10 rounded-full flex items-center justify-center mx-auto mb-6"><Icon name="Lock" className="text-amber-500" size={32} /></div>
      <h2 className="text-xl font-black mb-1 uppercase tracking-tighter text-white">Admin Access</h2>
      <p className="text-[10px] text-slate-600 font-bold mb-8 uppercase tracking-widest">Authorized Only</p>
      <input type="password" value={p} onChange={e => setP(e.target.value)} placeholder="Password" title="Admin Password" className="w-full bg-slate-950 border border-slate-800 p-4 rounded-2xl text-center outline-none focus:border-amber-500 mb-6 transition-all text-white" />
      <button onClick={() => p === 'admin123' ? onLogin() : alert('Password Salah!')} className="w-full bg-amber-600 p-4 rounded-2xl font-black transition-all text-white hover:bg-amber-500 active:scale-95 uppercase tracking-widest">UNSEAL PANEL</button>
    </div>
  );
}

function AdminPanel({ teams, matches, onApprove, onReject, onAddMatch, onSetWinner, getTeamName, onLogout }) {
  const [t, setT] = useState('v');
  const [m, setM] = useState({t1:'', t2:'', d:'', t:''});
  const pending = teams.filter(x => x.status === 'pending');
  const apprv = teams.filter(x => x.status === 'approved' && x.month === getCurrentMonth());
  const upcm = matches.filter(x => x.status === 'upcoming');

  return (
    <div className="space-y-6">
      <div className="flex gap-2 overflow-x-auto pb-4 border-b border-slate-800 items-center">
        <button onClick={() => setT('v')} className={`px-5 py-2 rounded-xl text-xs font-black whitespace-nowrap transition-all uppercase tracking-widest ${t === 'v' ? 'bg-amber-600 text-white shadow-lg shadow-amber-900/20' : 'bg-slate-900 text-slate-500'}`}>Verif ({pending.length})</button>
        <button onClick={() => setT('b')} className={`px-5 py-2 rounded-xl text-xs font-black whitespace-nowrap transition-all uppercase tracking-widest ${t === 'b' ? 'bg-amber-600 text-white shadow-lg shadow-amber-900/20' : 'bg-slate-900 text-slate-500'}`}>Matchmake</button>
        <button onClick={() => setT('h')} className={`px-5 py-2 rounded-xl text-xs font-black whitespace-nowrap transition-all uppercase tracking-widest ${t === 'h' ? 'bg-amber-600 text-white shadow-lg shadow-amber-900/20' : 'bg-slate-900 text-slate-500'}`}>Input Skor</button>
        <button onClick={onLogout} className="px-4 py-2 bg-red-900/20 text-red-500 rounded-xl text-[10px] font-black ml-auto flex items-center gap-2 hover:bg-red-600 hover:text-white transition-all uppercase text-white"><Icon name="LogOut" size={14}/> LOGOUT</button>
      </div>

      {t === 'v' && (
        <div className="grid gap-3">
          {pending.map(x => (
            <div key={x.id} className="bg-slate-900 p-5 rounded-2xl flex justify-between items-center border border-slate-800 shadow-lg border-l-4 border-l-amber-500 text-white">
              <div><h4 className="font-black text-white text-lg">{String(x.name)}</h4><p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">{String(x.captain)} • {String(x.contact)}</p></div>
              <div className="flex gap-2">
                <button onClick={() => onApprove(x.id)} className="p-3 bg-green-600 hover:bg-green-500 rounded-xl text-white transition-all shadow-lg shadow-green-900/20"><Icon name="Check" size={20}/></button>
                <button onClick={() => { if(window.confirm('Yakin menolak tim ini?')) onReject(x.id); }} className="p-3 bg-red-600 hover:bg-red-500 rounded-xl text-white transition-all shadow-lg shadow-red-900/20"><Icon name="X" size={20}/></button>
              </div>
            </div>
          ))}
          {pending.length === 0 && <div className="text-center py-20 text-slate-700 italic font-bold">Antrean verifikasi kosong.</div>}
        </div>
      )}

      {t === 'b' && (
        <div className="bg-slate-900 p-8 rounded-3xl border border-slate-800 max-w-sm mx-auto space-y-4 shadow-2xl text-white">
          <h3 className="text-center font-black text-amber-500 uppercase tracking-widest text-xs mb-4">Atur Pertandingan Baru</h3>
          <div className="space-y-4">
            <select className="w-full bg-slate-950 p-4 rounded-xl border border-slate-800 text-white outline-none focus:border-blue-500" title="Tim 1" onChange={e => setM({...m, t1: e.target.value})}><option value="">Pilih Tim 1</option>{apprv.map(x => <option key={x.id} value={x.id}>{String(x.name)}</option>)}</select>
            <select className="w-full bg-slate-950 p-4 rounded-xl border border-slate-800 text-white outline-none focus:border-blue-500" title="Tim 2" onChange={e => setM({...m, t2: e.target.value})}><option value="">Pilih Tim 2</option>{apprv.map(x => <option key={x.id} value={x.id}>{String(x.name)}</option>)}</select>
            <div className="flex gap-2 text-white">
              <input type="date" title="Match Date" className="bg-slate-950 p-4 rounded-xl flex-1 text-xs border border-slate-800 text-white outline-none focus:border-blue-500" onChange={e => setM({...m, d: e.target.value})} />
              <input type="time" title="Match Time" className="bg-slate-950 p-4 rounded-xl flex-1 text-xs border border-slate-800 text-white outline-none focus:border-blue-500" onChange={e => setM({...m, t: e.target.value})} />
            </div>
            <button onClick={() => { if(!m.t1||!m.t2||!m.d) return alert('Lengkapi data jadwal!'); onAddMatch({id:'m'+Date.now(), team1Id:m.t1, team2Id:m.t2, date:m.d, time:m.t, status:'upcoming'}); alert('Jadwal berhasil terbit!'); }} className="w-full bg-blue-600 p-4 rounded-2xl font-black uppercase tracking-widest text-sm text-white shadow-lg shadow-blue-900/20 hover:bg-blue-500 transition-all mt-4">Publish Match</button>
          </div>
        </div>
      )}

      {t === 'h' && (
        <div className="grid gap-4 text-white">
          {upcm.map(x => (
            <div key={x.id} className="bg-slate-900 p-6 rounded-3xl border border-slate-800 space-y-6 shadow-xl">
               <div className="flex justify-between items-center">
                 <div className="text-[10px] font-black text-slate-500 bg-slate-950 px-4 py-2 rounded-full border border-slate-800 inline-block uppercase tracking-widest">{String(x.date)} • {String(x.time)} WITA</div>
                 <div className="text-[10px] font-mono text-slate-700">ID: {String(x.id)}</div>
               </div>
               <div className="flex flex-col sm:flex-row items-center gap-4">
                  <button onClick={() => { if(window.confirm(`Set ${getTeamName(x.team1Id)} sebagai pemenang?`)) onSetWinner(x.id, x.team1Id); }} className="w-full bg-slate-950 border border-slate-800 p-5 rounded-2xl hover:border-green-500 hover:bg-green-500/5 transition-all text-xs font-black text-white uppercase group">
                    <span className="text-[10px] text-slate-600 block mb-1 group-hover:text-green-500 transition-colors tracking-tighter">Menangkan:</span>{getTeamName(x.team1Id)}
                  </button>
                  <div className="font-black italic text-slate-800 text-xl px-2">VS</div>
                  <button onClick={() => { if(window.confirm(`Set ${getTeamName(x.team2Id)} sebagai pemenang?`)) onSetWinner(x.id, x.team2Id); }} className="w-full bg-slate-950 border border-slate-800 p-5 rounded-2xl hover:border-green-500 hover:bg-green-500/5 transition-all text-xs font-black text-white uppercase group">
                    <span className="text-[10px] text-slate-600 block mb-1 group-hover:text-green-500 transition-colors tracking-tighter">Menangkan:</span>{getTeamName(x.team2Id)}
                  </button>
               </div>
            </div>
          ))}
          {upcm.length === 0 && <div className="text-center py-20 text-slate-700 italic font-bold">Semua pertandingan sudah selesai.</div>}
        </div>
      )}
    </div>
  );
}