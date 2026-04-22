import React, { useState, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  onSnapshot, 
  doc, 
  setDoc, 
  deleteDoc 
} from 'firebase/firestore';
import { 
  Trophy, Calendar, ShieldAlert, UserPlus, Swords,
  Clock, Menu, X, Edit2, Save, Check, Lock, LogOut
} from 'lucide-react';

// ==========================================================
// 1. KONFIGURASI FIREBASE (SUDAH TERISI OTOMATIS)
// ==========================================================
const firebaseConfig = {
  apiKey: "AIzaSyCxX-Jz2T3qPZ_R4R_r6n-F9p_D4f_S4I",
  authDomain: "mlbb-local-torney-4560b.firebaseapp.com",
  projectId: "mlbb-local-torney-4560b",
  storageBucket: "mlbb-local-torney-4560b.firebasestorage.app",
  messagingSenderId: "610996881774",
  appId: "1:610996881774:web:865509930f3a63ec50f38b"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = "mlbb-tourney-v1";

const getCurrentMonth = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

export default function App() {
  const [teams, setTeams] = useState([]);
  const [matches, setMatches] = useState([]);
  const [activeTab, setActiveTab] = useState('jadwal');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const initAuth = async () => {
      try {
        await signInAnonymously(auth);
      } catch (err) {
        console.error("Auth Error:", err);
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, (u) => setUser(u));
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;
    const teamsRef = collection(db, 'artifacts', appId, 'public', 'data', 'teams');
    const unsubT = onSnapshot(teamsRef, (s) => {
      setTeams(s.docs.map(d => ({ id: d.id, ...d.data() })));
    });
    const matchesRef = collection(db, 'artifacts', appId, 'public', 'data', 'matches');
    const unsubM = onSnapshot(matchesRef, (s) => {
      setMatches(s.docs.map(d => ({ id: d.id, ...d.data() })));
    });
    return () => { unsubT(); unsubM(); };
  }, [user]);

  const saveToDb = async (coll, id, data) => {
    if (!user) return;
    await setDoc(doc(db, 'artifacts', appId, 'public', 'data', coll, id), data);
  };

  const getTeamName = (id) => teams.find(t => t.id === id)?.name || 'Tim Tidak Dikenal';

  const navigate = (tab) => {
    setActiveTab(tab);
    setIsMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans">
      <nav className="bg-slate-900 border-b border-slate-800 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 flex justify-between items-center h-16">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('jadwal')}>
            <Swords className="text-amber-500" size={28} />
            <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-amber-400 to-orange-500 uppercase">MLBB LOKAL</span>
          </div>
          <div className="hidden md:flex space-x-1">
            <NavBtn label="Jadwal" active={activeTab === 'jadwal'} onClick={() => navigate('jadwal')} icon={<Calendar size={18}/>} />
            <NavBtn label="Klasemen" active={activeTab === 'klasemen'} onClick={() => navigate('klasemen')} icon={<Trophy size={18}/>} />
            <NavBtn label="Daftar" active={activeTab === 'daftar'} onClick={() => navigate('daftar')} icon={<UserPlus size={18}/>} />
            <NavBtn label="Admin" active={activeTab === 'admin'} onClick={() => navigate('admin')} icon={<ShieldAlert size={18}/>} isSpecial />
          </div>
          <button className="md:hidden" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}><Menu size={28}/></button>
        </div>
        {isMobileMenuOpen && (
          <div className="md:hidden bg-slate-900 p-4 border-b border-slate-800 flex flex-col gap-2">
            <button onClick={() => navigate('jadwal')} className="text-left p-2">Jadwal</button>
            <button onClick={() => navigate('klasemen')} className="text-left p-2">Klasemen</button>
            <button onClick={() => navigate('daftar')} className="text-left p-2">Daftar</button>
            <button onClick={() => navigate('admin')} className="text-left p-2 text-amber-500">Admin</button>
          </div>
        )}
      </nav>

      <main className="max-w-4xl mx-auto px-4 py-8">
        {!user ? (
          <div className="text-center py-20 flex flex-col items-center gap-4 animate-pulse">
            <div className="w-10 h-10 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-slate-500">Menghubungkan ke Database...</p>
          </div>
        ) : (
          <>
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
                  [m.team1Id, m.team2Id].forEach(async id => {
                    const t = teams.find(x => x.id === id);
                    if (t) await saveToDb('teams', id, {...t, points: (t.points||0) + (id===wId?3:0), matchesPlayed:(t.matchesPlayed||0)+1});
                  });
                }}
                onLogout={() => setIsAdmin(false)}
                getTeamName={getTeamName}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}

function NavBtn({ label, active, onClick, icon, isSpecial }) {
  return (
    <button onClick={onClick} className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold text-sm transition-all ${active ? (isSpecial ? 'bg-amber-600 text-white' : 'bg-blue-600 text-white') : 'text-slate-400 hover:bg-slate-800'}`}>
      {icon} {label}
    </button>
  );
}

function JadwalView({ matches, getTeamName }) {
  const list = matches.filter(m => m.status === 'upcoming').sort((a,b) => new Date(`${a.date} ${a.time}`) - new Date(`${b.date} ${b.time}`));
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold border-l-4 border-blue-500 pl-3">JADWAL PERTANDINGAN</h2>
      {list.map(m => (
        <div key={m.id} className="bg-slate-900 p-6 rounded-xl border border-slate-800">
          <div className="flex justify-between text-[10px] text-slate-500 mb-4 border-b border-slate-800 pb-2 font-bold uppercase">
            <span>{m.date}</span><span>{m.time} WITA</span>
          </div>
          <div className="flex justify-between items-center text-center">
            <div className="flex-1 font-bold text-lg">{getTeamName(m.team1Id)}</div>
            <div className="px-4 text-slate-700 italic font-black">VS</div>
            <div className="flex-1 font-bold text-lg">{getTeamName(m.team2Id)}</div>
          </div>
        </div>
      ))}
      {list.length === 0 && <div className="text-center py-20 bg-slate-900/50 rounded-2xl border border-dashed border-slate-800 text-slate-600 italic">Belum ada pertandingan terjadwal.</div>}
    </div>
  );
}

function KlasemenView({ teams }) {
  const [m, setM] = useState(getCurrentMonth());
  const list = teams.filter(t => t.status === 'approved' && t.month === m).sort((a,b) => b.points - a.points);
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold border-l-4 border-amber-500 pl-3">LEADERBOARD</h2>
        <select value={m} onChange={e => setM(e.target.value)} className="bg-slate-800 p-2 rounded-lg text-sm outline-none border border-slate-700">
          <option value={m}>{m}</option>
        </select>
      </div>
      <div className="bg-slate-900 rounded-2xl overflow-hidden border border-slate-800">
        <table className="w-full text-left">
          <thead className="bg-slate-800/50 text-slate-500 text-[10px] uppercase font-black tracking-widest">
            <tr><th className="p-4 text-center">Pos</th><th className="p-4">Tim</th><th className="p-4 text-center">Pts</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-800/50">
            {list.map((t, i) => (
              <tr key={t.id} className="hover:bg-slate-800/20 transition-colors">
                <td className="p-4 text-center font-bold text-slate-500">{i+1}</td>
                <td className="p-4"><div className="font-bold text-white text-lg">{t.name}</div><div className="text-[10px] text-slate-600 uppercase font-bold">{t.captain}</div></td>
                <td className="p-4 text-center font-black text-amber-500 text-2xl">{t.points || 0}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function DaftarView({ onAdd }) {
  const [f, setF] = useState({ name: '', cap: '', wa: '' });
  const [ok, setOk] = useState(false);
  const send = (e) => {
    e.preventDefault();
    onAdd({ id: 't'+Date.now(), ...f, captain: f.cap, contact: f.wa, points: 0, matchesPlayed: 0, status: 'pending', month: getCurrentMonth() });
    setOk(true);
  };
  if (ok) return (
    <div className="max-w-md mx-auto text-center py-16 bg-slate-900 rounded-3xl border border-amber-500/30 p-8 shadow-2xl">
      <Clock size={40} className="text-amber-500 mx-auto mb-4 animate-pulse"/>
      <h3 className="text-2xl font-black mb-3">Menunggu Verifikasi</h3>
      <p className="text-sm text-slate-400">Silakan transfer biaya pendaftaran <b>Rp 50.000</b> ke <b>BCA 1234-567-890 a.n Admin</b>. Tim akan muncul setelah diverifikasi.</p>
      <button onClick={() => setOk(false)} className="mt-8 text-blue-400 font-bold text-xs uppercase hover:underline">Daftar tim lainnya?</button>
    </div>
  );
  return (
    <form onSubmit={send} className="max-w-md mx-auto bg-slate-900 p-8 rounded-3xl border border-slate-800 space-y-6 shadow-2xl">
      <h2 className="text-2xl font-black mb-2 flex items-center gap-2 uppercase text-blue-500"><UserPlus size={28}/> PENDAFTARAN</h2>
      <div className="space-y-4">
        <input type="text" required placeholder="Nama Tim" value={f.name} onChange={e => setF({...f, name: e.target.value})} className="w-full bg-slate-950 border border-slate-800 p-4 rounded-xl outline-none focus:border-blue-500 transition-all text-white" />
        <input type="text" required placeholder="ID Captain" value={f.cap} onChange={e => setF({...f, cap: e.target.value})} className="w-full bg-slate-950 border border-slate-800 p-4 rounded-xl outline-none focus:border-blue-500 transition-all text-white" />
        <input type="tel" required placeholder="No WhatsApp" value={f.wa} onChange={e => setF({...f, wa: e.target.value})} className="w-full bg-slate-950 border border-slate-800 p-4 rounded-xl outline-none focus:border-blue-500 transition-all text-white" />
      </div>
      <button type="submit" className="w-full bg-blue-600 p-5 rounded-2xl font-black shadow-lg shadow-blue-900/20 active:scale-95 transition-all text-white uppercase text-lg">REGISTER & PAY</button>
    </form>
  );
}

function AdminLogin({ onLogin }) {
  const [p, setP] = useState('');
  return (
    <div className="max-w-xs mx-auto mt-10 text-center bg-slate-900 p-10 rounded-[2.5rem] border border-slate-800 shadow-2xl">
      <Lock className="text-amber-500 mx-auto mb-4" size={32} />
      <h2 className="text-xl font-black mb-1 uppercase tracking-tighter">Admin Access</h2>
      <p className="text-[10px] text-slate-600 font-bold mb-8 uppercase tracking-widest">Authorized Only</p>
      <input type="password" value={p} onChange={e => setP(e.target.value)} placeholder="Password" className="w-full bg-slate-950 border border-slate-800 p-4 rounded-2xl text-center outline-none focus:border-amber-500 mb-6 transition-all text-white" />
      <button onClick={() => p === 'admin123' ? onLogin() : alert('Password Salah!')} className="w-full bg-amber-600 p-4 rounded-2xl font-black transition-all text-white hover:bg-amber-500 active:scale-95">UNSEAL PANEL</button>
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
        <button onClick={() => setT('v')} className={`px-5 py-2 rounded-xl text-xs font-bold whitespace-nowrap uppercase ${t === 'v' ? 'bg-amber-600 text-white' : 'bg-slate-900 text-slate-500'}`}>Verif ({pending.length})</button>
        <button onClick={() => setT('b')} className={`px-5 py-2 rounded-xl text-xs font-bold whitespace-nowrap uppercase ${t === 'b' ? 'bg-amber-600 text-white' : 'bg-slate-900 text-slate-500'}`}>Matchmake</button>
        <button onClick={() => setT('h')} className={`px-5 py-2 rounded-xl text-xs font-bold whitespace-nowrap uppercase ${t === 'h' ? 'bg-amber-600 text-white' : 'bg-slate-900 text-slate-500'}`}>Input Skor</button>
        <button onClick={onLogout} className="px-4 py-2 bg-red-900/20 text-red-500 rounded-xl text-[10px] font-black ml-auto flex items-center gap-2 uppercase"><LogOut size={14}/> Logout</button>
      </div>

      {t === 'v' && pending.map(x => (
        <div key={x.id} className="bg-slate-900 p-5 rounded-2xl flex justify-between items-center border border-slate-800">
          <div><h4 className="font-black text-white text-lg">{x.name}</h4><p className="text-[10px] text-slate-500 font-bold uppercase">{x.captain} | {x.contact}</p></div>
          <div className="flex gap-2">
            <button onClick={() => onApprove(x.id)} className="p-3 bg-green-600 hover:bg-green-500 rounded-xl text-white transition-all"><Check size={20}/></button>
            <button onClick={() => { if(window.confirm('Tolak tim?')) onReject(x.id); }} className="p-3 bg-red-600 hover:bg-red-500 rounded-xl text-white transition-all"><X size={20}/></button>
          </div>
        </div>
      ))}

      {t === 'b' && (
        <div className="bg-slate-900 p-8 rounded-3xl border border-slate-800 max-w-sm mx-auto space-y-4">
          <select className="w-full bg-slate-950 p-4 rounded-xl border border-slate-800 text-white outline-none" onChange={e => setM({...m, t1: e.target.value})}><option value="">Pilih Tim 1</option>{apprv.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
          <select className="w-full bg-slate-950 p-4 rounded-xl border border-slate-800 text-white outline-none" onChange={e => setM({...m, t2: e.target.value})}><option value="">Pilih Tim 2</option>{apprv.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
          <div className="flex gap-2">
            <input type="date" className="bg-slate-950 p-4 rounded-xl flex-1 text-xs border border-slate-800 text-white" onChange={e => setM({...m, d: e.target.value})} />
            <input type="time" className="bg-slate-950 p-4 rounded-xl flex-1 text-xs border border-slate-800 text-white" onChange={e => setM({...m, t: e.target.value})} />
          </div>
          <button onClick={() => { if(!m.t1||!m.t2||!m.d) return alert('Lengkapi data!'); onAddMatch({id:'m'+Date.now(), team1Id:m.t1, team2Id:m.t2, date:m.d, time:m.t, status:'upcoming'}); alert('Jadwal terbit!'); }} className="w-full bg-blue-600 p-4 rounded-2xl font-black uppercase text-sm text-white">Publish</button>
        </div>
      )}

      {t === 'h' && upcm.map(x => (
        <div key={x.id} className="bg-slate-900 p-6 rounded-3xl border border-slate-800 space-y-4">
           <div className="text-[10px] font-black text-slate-500 bg-slate-950 px-4 py-2 rounded-full border border-slate-800 inline-block uppercase tracking-widest">{x.date} • {x.time} WITA</div>
           <div className="flex flex-col sm:flex-row items-center gap-4">
              <button onClick={() => onSetWinner(x.id, x.team1Id)} className="w-full bg-slate-950 border border-slate-800 p-5 rounded-2xl hover:bg-green-600/20 hover:border-green-500 transition-all text-xs font-black text-white uppercase tracking-tighter">MENANG: {getTeamName(x.team1Id)}</button>
              <button onClick={() => onSetWinner(x.id, x.team2Id)} className="w-full bg-slate-950 border border-slate-800 p-5 rounded-2xl hover:bg-green-600/20 hover:border-green-500 transition-all text-xs font-black text-white uppercase tracking-tighter">MENANG: {getTeamName(x.team2Id)}</button>
           </div>
        </div>
      ))}
    </div>
  );
}