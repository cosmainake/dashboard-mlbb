import React, { useState, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  onSnapshot, 
  doc, 
  setDoc, 
  deleteDoc, 
  query 
} from 'firebase/firestore';
import { 
  Trophy, 
  Calendar, 
  Users, 
  ShieldAlert, 
  UserPlus, 
  Swords, 
  CheckCircle,
  PlusCircle,
  Clock,
  Menu,
  X,
  Edit2,
  Save,
  Check,
  XCircle,
  Lock,
  LogOut
} from 'lucide-react';

// ==========================================================
// 1. KONFIGURASI FIREBASE (GANTI DENGAN DATA MILIKMU)
// ==========================================================
// Ambil data ini dari Tahap 1 Langkah 7 di panduan kamu.
const firebaseConfig = {
  apiKey: "AIzaSyDOCAbC123...",
  authDomain: "mlbb-local-tourney.firebaseapp.com",
  projectId: "mlbb-local-tourney",
  storageBucket: "mlbb-local-tourney.firebasestorage.app",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef"
};

// Inisialisasi Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const APP_ID = "app-utama"; // ID unik untuk database kamu

// Fungsi pembantu untuk format bulan (Contoh: 2026-04)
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

  // --- Sinkronisasi Data Real-time ---
  useEffect(() => {
    // Login otomatis tanpa perlu input user/pass untuk publik
    signInAnonymously(auth).catch(err => console.error("Firebase Auth Error:", err));
    
    const unsubscribeAuth = onAuthStateChanged(auth, (currUser) => {
      setUser(currUser);
    });

    return () => unsubscribeAuth();
  }, []);

  useEffect(() => {
    if (!user) return;

    // Ambil data Tim dari Firestore
    const teamsRef = collection(db, 'artifacts', APP_ID, 'public', 'data', 'teams');
    const unsubTeams = onSnapshot(teamsRef, (snapshot) => {
      setTeams(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (err) => console.error("Teams Sync Error:", err));

    // Ambil data Pertandingan dari Firestore
    const matchesRef = collection(db, 'artifacts', APP_ID, 'public', 'data', 'matches');
    const unsubMatches = onSnapshot(matchesRef, (snapshot) => {
      setMatches(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (err) => console.error("Matches Sync Error:", err));

    return () => {
      unsubTeams();
      unsubMatches();
    };
  }, [user]);

  // --- Fungsi Penulisan Data ---
  const handleAddTeam = async (newTeam) => {
    await setDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'teams', newTeam.id), newTeam);
  };

  const handleApproveTeam = async (teamId) => {
    const team = teams.find(t => t.id === teamId);
    if (team) await setDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'teams', teamId), { ...team, status: 'approved' });
  };

  const handleRejectTeam = async (teamId) => {
    await deleteDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'teams', teamId));
  };

  const handleAddMatch = async (newMatch) => {
    await setDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'matches', newMatch.id), newMatch);
  };

  const handleEditMatch = async (matchId, newDate, newTime) => {
    const match = matches.find(m => m.id === matchId);
    if (match) await setDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'matches', matchId), { ...match, date: newDate, time: newTime });
  };

  const handleSetWinner = async (matchId, winnerId) => {
    const match = matches.find(m => m.id === matchId);
    if (!match) return;

    // Update status match jadi Selesai
    await setDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'matches', matchId), { ...match, status: 'completed', winnerId });

    // Update poin tim (Menang +3, Main +1)
    const teamsToUpdate = [match.team1Id, match.team2Id];
    for (const tId of teamsToUpdate) {
      const team = teams.find(t => t.id === tId);
      if (team) {
        await setDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'teams', tId), {
          ...team,
          points: (team.points || 0) + (tId === winnerId ? 3 : 0),
          matchesPlayed: (team.matchesPlayed || 0) + 1
        });
      }
    }
  };

  const getTeamName = (id) => teams.find(t => t.id === id)?.name || 'Unknown Team';

  const navigate = (tab) => {
    setActiveTab(tab);
    setIsMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 selection:bg-amber-500 selection:text-black">
      {/* Navbar */}
      <nav className="bg-slate-900 border-b border-slate-800 sticky top-0 z-50 shadow-2xl">
        <div className="max-w-6xl mx-auto px-4 flex justify-between items-center h-16">
          <div className="flex items-center gap-2 cursor-pointer group" onClick={() => navigate('jadwal')}>
            <Swords className="text-amber-500 group-hover:rotate-12 transition-transform" size={28} />
            <span className="text-xl font-black bg-clip-text text-transparent bg-gradient-to-r from-amber-400 to-orange-500">
              MLBB LOKAL
            </span>
          </div>
          
          <div className="hidden md:flex space-x-1">
            <NavBtn label="Jadwal" active={activeTab === 'jadwal'} onClick={() => navigate('jadwal')} icon={<Calendar size={18}/>} />
            <NavBtn label="Klasemen" active={activeTab === 'klasemen'} onClick={() => navigate('klasemen')} icon={<Trophy size={18}/>} />
            <NavBtn label="Daftar" active={activeTab === 'daftar'} onClick={() => navigate('daftar')} icon={<UserPlus size={18}/>} />
            <NavBtn label="Admin" active={activeTab === 'admin'} onClick={() => navigate('admin')} icon={<ShieldAlert size={18}/>} isSpecial />
          </div>

          <button className="md:hidden p-2" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
            {isMobileMenuOpen ? <X size={28}/> : <Menu size={28}/>}
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 py-8">
        {!user ? (
          <div className="flex flex-col items-center justify-center py-24 animate-pulse">
            <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mb-4"></div>
            <p className="text-slate-500 font-medium">Menyambungkan ke database...</p>
          </div>
        ) : (
          <div className="transition-all duration-300">
            {activeTab === 'jadwal' && <Jadwal matches={matches} getTeamName={getTeamName} />}
            {activeTab === 'klasemen' && <Klasemen teams={teams} />}
            {activeTab === 'daftar' && <Daftar onAdd={handleAddTeam} />}
            {activeTab === 'admin' && !isAdmin && <LoginAdmin onLogin={() => setIsAdmin(true)} />}
            {activeTab === 'admin' && isAdmin && (
              <AdminPanel 
                teams={teams} 
                matches={matches}
                onApprove={handleApproveTeam}
                onReject={handleRejectTeam}
                onAddMatch={handleAddMatch}
                onEditMatch={handleEditMatch}
                onSetWinner={handleSetWinner}
                getTeamName={getTeamName}
                onLogout={() => setIsAdmin(false)}
              />
            )}
          </div>
        )}
      </main>
    </div>
  );
}

// --- Komponen Antarmuka ---

function NavBtn({ label, active, onClick, icon, isSpecial }) {
  return (
    <button onClick={onClick} className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold text-sm transition-all ${active ? (isSpecial ? 'bg-amber-600 text-white' : 'bg-blue-600 text-white') : 'text-slate-400 hover:bg-slate-800'}`}>
      {icon} {label}
    </button>
  );
}

function Jadwal({ matches, getTeamName }) {
  const list = matches.filter(m => m.status === 'upcoming').sort((a,b) => new Date(`${a.date} ${a.time}`) - new Date(`${b.date} ${b.time}`));
  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
      <h2 className="text-3xl font-black mb-8 flex items-center gap-3"><Calendar className="text-blue-500" size={32}/> JADWAL TANDING</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {list.map(m => (
          <div key={m.id} className="bg-slate-900 border border-slate-800 p-6 rounded-2xl hover:border-blue-500/50 transition-all shadow-xl group">
            <div className="flex justify-between items-center text-xs font-black text-slate-500 mb-6 border-b border-slate-800 pb-3 uppercase tracking-tighter">
              <span className="bg-slate-800 px-3 py-1 rounded-full text-blue-400">{m.date}</span>
              <span className="bg-slate-800 px-3 py-1 rounded-full text-amber-500">{m.time} WITA</span>
            </div>
            <div className="flex justify-between items-center gap-4">
              <div className="flex-1 text-center font-black text-xl text-white group-hover:scale-105 transition-transform">{getTeamName(m.team1Id)}</div>
              <div className="text-slate-700 italic font-black text-2xl">VS</div>
              <div className="flex-1 text-center font-black text-xl text-white group-hover:scale-105 transition-transform">{getTeamName(m.team2Id)}</div>
            </div>
          </div>
        ))}
        {list.length === 0 && <div className="col-span-full py-20 text-center bg-slate-900/40 rounded-3xl border-2 border-dashed border-slate-800 text-slate-600 font-bold italic">Belum ada pertandingan hari ini.</div>}
      </div>
    </div>
  );
}

function Klasemen({ teams }) {
  const [viewMonth, setViewMonth] = useState(getCurrentMonth());
  const list = teams.filter(t => t.status === 'approved' && t.month === viewMonth).sort((a,b) => b.points - a.points);
  const months = [...new Set(teams.filter(t => t.status === 'approved').map(t => t.month)), getCurrentMonth()].sort().reverse();

  return (
    <div className="animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
        <h2 className="text-3xl font-black flex items-center gap-3"><Trophy className="text-amber-500" size={32}/> KLASEMEN</h2>
        <select value={viewMonth} onChange={e => setViewMonth(e.target.value)} className="bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 font-bold outline-none cursor-pointer">
          {months.map(m => <option key={m} value={m}>{m}</option>)}
        </select>
      </div>
      <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-800/50 text-slate-500 text-[10px] uppercase font-black tracking-widest">
              <th className="p-5 w-16 text-center">Pos</th>
              <th className="p-5">Team Name</th>
              <th className="p-5 text-center">Match</th>
              <th className="p-5 text-center text-amber-500">Points</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/50">
            {list.map((t, i) => (
              <tr key={t.id} className="hover:bg-slate-800/20 transition-colors group">
                <td className="p-5 text-center font-black text-slate-400">{i+1}</td>
                <td className="p-5">
                  <div className="font-black text-white text-lg group-hover:text-amber-400 transition-colors">{t.name}</div>
                  <div className="text-[10px] text-slate-600 font-bold uppercase">Captain: {t.captain}</div>
                </td>
                <td className="p-5 text-center font-bold text-slate-400">{t.matchesPlayed || 0}</td>
                <td className="p-5 text-center font-black text-amber-500 text-2xl">{t.points}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {list.length === 0 && <div className="py-20 text-center text-slate-700 font-bold italic">Data bulan ini masih kosong.</div>}
      </div>
    </div>
  );
}

function Daftar({ onAdd }) {
  const [f, setF] = useState({ name: '', captain: '', wa: '' });
  const [done, setDone] = useState(false);

  const send = (e) => {
    e.preventDefault();
    onAdd({ id: 't'+Date.now(), ...f, points: 0, matchesPlayed: 0, status: 'pending', month: getCurrentMonth() });
    setDone(true);
    setF({ name: '', captain: '', wa: '' });
  };

  if (done) return (
    <div className="max-w-md mx-auto text-center py-16 bg-slate-900 border border-amber-500/30 rounded-3xl p-8 shadow-2xl">
      <div className="bg-amber-500/10 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6"><Clock size={40} className="text-amber-500 animate-pulse"/></div>
      <h3 className="text-2xl font-black mb-4">Verifikasi Pembayaran</h3>
      <p className="text-slate-400 text-sm mb-8 leading-relaxed">Pendaftaran diterima! Silakan transfer <b>Rp 50.000</b> ke rekening <b>BCA 1234-567-890 a.n Admin MLBB</b>. Tim Anda akan muncul di klasemen setelah admin memverifikasi bukti transfer.</p>
      <button onClick={() => setDone(false)} className="bg-slate-800 hover:bg-slate-700 px-6 py-2 rounded-full text-xs font-bold transition-all">Daftar tim lainnya?</button>
    </div>
  );

  return (
    <div className="max-w-md mx-auto bg-slate-900 border border-slate-800 p-8 rounded-3xl shadow-2xl">
      <h2 className="text-2xl font-black mb-6 flex items-center gap-2"><UserPlus className="text-green-500" /> PENDAFTARAN TIM</h2>
      <form onSubmit={send} className="space-y-6">
        <div><label className="text-[10px] font-black text-slate-500 uppercase mb-2 block">Nama Tim</label><input type="text" required value={f.name} onChange={e => setF({...f, name: e.target.value})} className="w-full bg-slate-950 border border-slate-800 p-4 rounded-xl focus:border-blue-500 outline-none transition-all" placeholder="E.g. INDO PRIDE" /></div>
        <div><label className="text-[10px] font-black text-slate-500 uppercase mb-2 block">Username Kapten</label><input type="text" required value={f.captain} onChange={e => setF({...f, captain: e.target.value})} className="w-full bg-slate-950 border border-slate-800 p-4 rounded-xl focus:border-blue-500 outline-none transition-all" placeholder="ID Game" /></div>
        <div><label className="text-[10px] font-black text-slate-500 uppercase mb-2 block">No. WhatsApp</label><input type="tel" required value={f.wa} onChange={e => setF({...f, wa: e.target.value})} className="w-full bg-slate-950 border border-slate-800 p-4 rounded-xl focus:border-blue-500 outline-none transition-all" placeholder="08..." /></div>
        <button className="w-full bg-blue-600 hover:bg-blue-500 p-5 rounded-2xl font-black shadow-lg shadow-blue-900/20 transition-all active:scale-95">REGISTER NOW</button>
      </form>
    </div>
  );
}

function LoginAdmin({ onLogin }) {
  const [p, setP] = useState('');
  const [timer, setTimer] = useState(0);

  useEffect(() => { if(timer > 0) setTimeout(() => setTimer(timer-1), 1000); }, [timer]);

  const authMe = (e) => {
    e.preventDefault();
    if (p === 'admin123') onLogin();
    else { setTimer(60); setP(''); }
  };

  return (
    <div className="max-w-xs mx-auto mt-20 bg-slate-900 p-8 rounded-3xl border border-slate-800 text-center shadow-2xl">
      <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6 ${timer > 0 ? 'bg-red-500/10' : 'bg-amber-500/10'}`}>
        <Lock className={timer > 0 ? 'text-red-500' : 'text-amber-500'} size={32}/>
      </div>
      <h2 className="text-xl font-black mb-2 tracking-tighter">ADMIN ACCESS</h2>
      <p className="text-[10px] text-slate-600 font-bold mb-8 uppercase tracking-widest">Authorized Personnel Only</p>
      <form onSubmit={authMe} className="space-y-4">
        <input type="password" disabled={timer > 0} value={p} onChange={e => setP(e.target.value)} placeholder="Password" className="w-full bg-slate-950 border border-slate-800 p-4 rounded-xl text-center focus:border-amber-500 outline-none" />
        <button disabled={timer > 0} className="w-full bg-amber-600 hover:bg-amber-500 disabled:bg-slate-800 p-4 rounded-xl font-black transition-all">
          {timer > 0 ? `Locked (${timer}s)` : 'UNSEAL PANEL'}
        </button>
      </form>
    </div>
  );
}

function AdminPanel({ teams, matches, onApprove, onReject, onAddMatch, onEditMatch, onSetWinner, getTeamName, onLogout }) {
  const [cur, setCur] = useState('verif');
  const [matchForm, setMatchForm] = useState({ t1: '', t2: '', d: '', t: '' });
  const [editId, setEditId] = useState(null);

  const pending = teams.filter(t => t.status === 'pending');
  const approved = teams.filter(t => t.status === 'approved' && t.month === getCurrentMonth());
  const upcoming = matches.filter(m => m.status === 'upcoming');

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-wrap gap-2 items-center border-b border-slate-800 pb-6">
        <TabBtn label={`Verif (${pending.length})`} active={cur === 'verif'} onClick={() => setCur('verif')} />
        <TabBtn label="Buat Jadwal" active={cur === 'buat'} onClick={() => setCur('buat')} />
        <TabBtn label="Input Hasil" active={cur === 'hasil'} onClick={() => setCur('hasil')} />
        <button onClick={onLogout} className="ml-auto flex items-center gap-2 bg-red-900/20 text-red-500 px-4 py-2 rounded-xl text-xs font-black hover:bg-red-600 hover:text-white transition-all"><LogOut size={16}/> LOGOUT</button>
      </div>

      {cur === 'verif' && (
        <div className="grid gap-4">
          {pending.map(t => (
            <div key={t.id} className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex justify-between items-center shadow-lg">
              <div><h4 className="text-lg font-black text-white">{t.name}</h4><p className="text-xs text-slate-500 font-bold uppercase">{t.captain} • {t.wa}</p></div>
              <div className="flex gap-2">
                <button onClick={() => onApprove(t.id)} className="p-3 bg-green-600 hover:bg-green-500 rounded-xl transition-all shadow-lg shadow-green-900/20"><Check size={20}/></button>
                <button onClick={() => { if(window.confirm('Hapus pendaftaran?')) onReject(t.id); }} className="p-3 bg-red-600 hover:bg-red-500 rounded-xl transition-all shadow-lg shadow-red-900/20"><X size={20}/></button>
              </div>
            </div>
          ))}
          {pending.length === 0 && <div className="text-center py-20 text-slate-700 italic font-bold">Tidak ada pendaftaran baru.</div>}
        </div>
      )}

      {cur === 'buat' && (
        <div className="max-w-md mx-auto bg-slate-900 border border-slate-800 p-8 rounded-3xl shadow-2xl">
          <h3 className="text-center font-black text-amber-500 mb-8 uppercase tracking-widest">Matchmaking Admin</h3>
          <div className="space-y-4">
            <select className="w-full bg-slate-950 p-4 rounded-xl border border-slate-800" onChange={e => setMatchForm({...matchForm, t1: e.target.value})}><option value="">Pilih Tim 1</option>{approved.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
            <select className="w-full bg-slate-950 p-4 rounded-xl border border-slate-800" onChange={e => setMatchForm({...matchForm, t2: e.target.value})}><option value="">Pilih Tim 2</option>{approved.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
            <div className="grid grid-cols-2 gap-4">
              <input type="date" className="bg-slate-950 p-4 rounded-xl border border-slate-800" onChange={e => setMatchForm({...matchForm, d: e.target.value})} />
              <input type="time" className="bg-slate-950 p-4 rounded-xl border border-slate-800" onChange={e => setMatchForm({...matchForm, t: e.target.value})} />
            </div>
            <button onClick={() => { if(!matchForm.t1 || !matchForm.t2 || !matchForm.d) return alert('Lengkapi data!'); onAddMatch({id: 'm'+Date.now(), team1Id: matchForm.t1, team2Id: matchForm.t2, date: matchForm.d, time: matchForm.t, status: 'upcoming'}); alert('Jadwal dibuat!'); }} className="w-full bg-amber-600 p-5 rounded-2xl font-black mt-4 hover:bg-amber-500 transition-all shadow-lg shadow-amber-900/20">PUBLISH SCHEDULE</button>
          </div>
        </div>
      )}

      {cur === 'hasil' && (
        <div className="grid gap-4">
          {upcoming.map(m => (
            <div key={m.id} className="bg-slate-900 p-6 rounded-3xl border border-slate-800 shadow-xl">
               {editId?.id === m.id ? (
                 <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-6 bg-slate-950 p-4 rounded-2xl border border-blue-500/30">
                    <input type="date" value={editId.date} onChange={e => setEditId({...editId, date: e.target.value})} className="bg-slate-900 border border-slate-700 p-3 rounded-xl text-sm outline-none"/>
                    <input type="time" value={editId.time} onChange={e => setEditId({...editId, time: e.target.value})} className="bg-slate-900 border border-slate-700 p-3 rounded-xl text-sm outline-none"/>
                    <div className="flex gap-2"><button onClick={() => { onEditMatch(m.id, editId.date, editId.time); setEditId(null); }} className="flex-1 bg-blue-600 rounded-xl flex items-center justify-center"><Save size={20}/></button><button onClick={() => setEditId(null)} className="flex-1 bg-slate-800 rounded-xl font-bold text-xs uppercase">Batal</button></div>
                 </div>
               ) : (
                 <div className="flex justify-between items-center mb-6">
                    <div className="text-[10px] font-black text-slate-500 bg-slate-950 px-4 py-2 rounded-full border border-slate-800 flex items-center gap-2 uppercase tracking-widest">{m.date} • {m.time} WITA <Edit2 size={12} className="cursor-pointer text-blue-500 hover:text-white transition-colors" onClick={() => setEditId(m)}/></div>
                 </div>
               )}
               <div className="flex flex-col sm:flex-row items-center gap-4">
                  <button onClick={() => { if(window.confirm(`${getTeamName(m.team1Id)} Menang?`)) onSetWinner(m.id, m.team1Id); }} className="w-full bg-slate-950 border border-slate-800 p-6 rounded-2xl hover:border-green-500 transition-all font-black text-xl group">
                    <span className="text-[10px] text-slate-500 block font-bold mb-2 uppercase group-hover:text-green-500 transition-colors">SET WINNER:</span>{getTeamName(m.team1Id)}
                  </button>
                  <span className="text-slate-800 font-black italic text-2xl">VS</span>
                  <button onClick={() => { if(window.confirm(`${getTeamName(m.team2Id)} Menang?`)) onSetWinner(m.id, m.team2Id); }} className="w-full bg-slate-950 border border-slate-800 p-6 rounded-2xl hover:border-green-500 transition-all font-black text-xl group">
                    <span className="text-[10px] text-slate-500 block font-bold mb-2 uppercase group-hover:text-green-500 transition-colors">SET WINNER:</span>{getTeamName(m.team2Id)}
                  </button>
               </div>
            </div>
          ))}
          {upcoming.length === 0 && <div className="text-center py-20 text-slate-700 font-bold italic">Semua pertandingan sudah selesai.</div>}
        </div>
      )}
    </div>
  );
}

function TabBtn({ label, active, onClick }) {
  return (
    <button onClick={onClick} className={`px-5 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${active ? 'bg-amber-600 text-white shadow-lg shadow-amber-900/30' : 'bg-slate-900 text-slate-500 hover:text-slate-300'}`}>
      {label}
    </button>
  );
}