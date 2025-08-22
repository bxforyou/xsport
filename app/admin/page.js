'use client';
import { auth, db, storage } from '@/lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, addDoc, query, getDocs, orderBy, updateDoc, doc, setDoc, getDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { useEffect, useState } from 'react';

const isAdminEmail = (email)=> email && email === process.env.NEXT_PUBLIC_ADMIN_EMAIL;

export default function Admin(){
  const [user, setUser] = useState(null);
  const [ok, setOk] = useState(false);
  const [matches, setMatches] = useState([]);
  const [selectedMatch, setSelectedMatch] = useState(null);
  const [orders, setOrders] = useState([]);
  const [bracketRounds, setBracketRounds] = useState([]);
  const [resultFiles, setResultFiles] = useState([]);
  const [form, setForm] = useState({
    gameName: 'Free Fire',
    title: '',
    gameLogo: '',
    date: '',
    time: '',
    totalSlots: 12,
    entryFee: '',
    prize: '',
    rules: ''
  });
  const [logoFile, setLogoFile] = useState(null);
  const [support, setSupport] = useState({ whatsapp: '', email: '', siteName: '' });

  useEffect(()=>{
    const unsub = onAuthStateChanged(auth, async(u)=>{
      setUser(u);
      setOk(!!u && isAdminEmail(u.email));
      if(u && isAdminEmail(u.email)){
        await reloadMatches();
        const configSnap = await getDoc(doc(db,'config','public'));
        if(configSnap.exists()) setSupport(configSnap.data());
      }
    });
    return ()=>unsub();
  },[]);

  const reloadMatches = async()=>{
    const q = query(collection(db,'matches'), orderBy('dateTimestamp','desc'));
    const snap = await getDocs(q);
    setMatches(snap.docs.map(d=>({id:d.id, ...d.data()})));
  };

  const loadOrders = async(matchId)=>{
    setSelectedMatch(matchId);
    const oSnap = await getDocs(collection(db,'matches', matchId, 'orders'));
    setOrders(oSnap.docs.map(d=>({id:d.id, ...d.data()})));
    // Load bracket
    const bSnap = await getDoc(doc(db,'matches', matchId, 'bracket','tree'));
    setBracketRounds(bSnap.exists()? (bSnap.data().rounds || []) : []);
  };

  const createMatch = async()=>{
    let gameLogo = form.gameLogo;
    if(logoFile){
      const r = ref(storage, `gameLogos/${Date.now()}-${logoFile.name}`);
      await uploadBytes(r, logoFile);
      gameLogo = await getDownloadURL(r);
    }
    const payload = {
      ...form,
      gameLogo,
      dateTimestamp: new Date(`${form.date}T${form.time}:00`).getTime(),
      bookedSlots: 0
    };
    await addDoc(collection(db,'matches'), payload);
    alert('Match created!'); await reloadMatches();
  };

  const saveSupport = async()=>{
    await setDoc(doc(db,'config','public'), support, { merge:true });
    alert('Support settings saved.');
  };

  const approveOrder = async(order)=>{
    // Book a slot and mark order approved
    const slotsRef = collection(db,'matches', selectedMatch,'slots');
    await addDoc(slotsRef, { teamId: order.userId, teamName: order.teamName || order.userId, at: Date.now() });
    await updateDoc(doc(db,'matches', selectedMatch), { bookedSlots: (matches.find(m=>m.id===selectedMatch)?.bookedSlots || 0) + 1 });
    await updateDoc(doc(db,'matches', selectedMatch, 'orders', order.id), { status: 'approved' });
    alert('Approved & slot booked.');
    await loadOrders(selectedMatch); await reloadMatches();
  };

  const rejectOrder = async(order)=>{
    await updateDoc(doc(db,'matches', selectedMatch, 'orders', order.id), { status: 'rejected' });
    alert('Rejected.'); await loadOrders(selectedMatch);
  };

  const generateBracket = async()=>{
    // Create initial bracket from slots
    const sSnap = await getDocs(collection(db,'matches', selectedMatch,'slots'));
    const teams = sSnap.docs.map(d=> d.data().teamName || d.data().teamId);
    // Pair teams
    const pairs = [];
    for(let i=0;i<teams.length;i+=2){
      pairs.push({ a: teams[i] || 'TBD', b: teams[i+1] || 'TBD', winner: null });
    }
    const rounds = [pairs];
    await setDoc(doc(db,'matches', selectedMatch, 'bracket','tree'), { rounds });
    setBracketRounds(rounds);
  };

  const advanceWinner = async(roundIndex, matchIndex, winnerKey)=>{
    const rounds = JSON.parse(JSON.stringify(bracketRounds));
    rounds[roundIndex][matchIndex].winner = winnerKey;
    // Propagate to next round
    if(!rounds[roundIndex+1]) rounds[roundIndex+1] = [];
    const nextIndex = Math.floor(matchIndex/2);
    const prev = rounds[roundIndex][matchIndex];
    const winnerName = winnerKey==='a' ? prev.a : prev.b;
    if(!rounds[roundIndex+1][nextIndex]) rounds[roundIndex+1][nextIndex] = { a: winnerName, b: 'TBD', winner: null };
    else if(rounds[roundIndex+1][nextIndex].a === 'TBD') rounds[roundIndex+1][nextIndex].a = winnerName;
    else rounds[roundIndex+1][nextIndex].b = winnerName;
    await setDoc(doc(db,'matches', selectedMatch, 'bracket','tree'), { rounds });
    setBracketRounds(rounds);
  };

  const uploadResults = async()=>{
    if(resultFiles.length===0) return;
    for(const f of resultFiles){
      const r = ref(storage, `results/${selectedMatch}/${Date.now()}-${f.name}`);
      await uploadBytes(r, f);
      const url = await getDownloadURL(r);
      await addDoc(collection(db,'matches', selectedMatch, 'resultImages'), { url, at: Date.now() });
    }
    alert('Result images uploaded.');
    setResultFiles([]);
  };

  const setWinner = async(name)=>{
    await updateDoc(doc(db,'matches', selectedMatch), { winner: name });
    alert('Winner saved.');
  };

  if(!user) return <div className="card">Please sign in.</div>;
  if(!ok) return <div className="card">Not authorized.</div>;

  return (
    <div className="space-y-10">
      <div className="card">
        <h2 className="text-xl font-semibold mb-4">Create Match</h2>
        <div className="grid md:grid-cols-2 gap-3">
          <input className="input" placeholder="Title (optional)" value={form.title} onChange={e=>setForm({...form, title:e.target.value})}/>
          <select className="input" value={form.gameName} onChange={e=>setForm({...form, gameName:e.target.value})}>
            <option>Free Fire</option>
            <option>Mobile Legends</option>
          </select>
          <input className="input" placeholder="Date (YYYY-MM-DD)" value={form.date} onChange={e=>setForm({...form, date:e.target.value})}/>
          <input className="input" placeholder="Time (HH:MM, 24h)" value={form.time} onChange={e=>setForm({...form, time:e.target.value})}/>
          <input className="input" placeholder="Total Slots" type="number" value={form.totalSlots} onChange={e=>setForm({...form, totalSlots:Number(e.target.value)})}/>
          <input className="input" placeholder="Entry Fee (optional)" value={form.entryFee} onChange={e=>setForm({...form, entryFee:e.target.value})}/>
          <input className="input" placeholder="Prize / Pool" value={form.prize} onChange={e=>setForm({...form, prize:e.target.value})}/>
          <input type="file" className="input" onChange={e=>setLogoFile(e.target.files?.[0])}/>
          <textarea className="input md:col-span-2" placeholder="Rules / Details" value={form.rules} onChange={e=>setForm({...form, rules:e.target.value})}/>
        </div>
        <button className="btn-brand mt-4" onClick={createMatch}>Add Match</button>
      </div>

      <div className="card">
        <h2 className="text-xl font-semibold mb-4">Site & Support</h2>
        <div className="grid md:grid-cols-3 gap-3">
          <input className="input" placeholder="WhatsApp (e.g., +8801xxxxxxx)" value={support.whatsapp} onChange={e=>setSupport({...support, whatsapp:e.target.value})}/>
          <input className="input" placeholder="Support Email" value={support.email} onChange={e=>setSupport({...support, email:e.target.value})}/>
          <input className="input" placeholder="Site Name" value={support.siteName} onChange={e=>setSupport({...support, siteName:e.target.value})}/>
        </div>
        <button className="btn-brand mt-4" onClick={saveSupport}>Save Support</button>
      </div>

      <div className="card">
        <h2 className="text-xl font-semibold mb-4">Moderation & Bracket</h2>
        <div className="grid md:grid-cols-4 gap-3">
          <select className="input md:col-span-2" value={selectedMatch || ''} onChange={e=>loadOrders(e.target.value)}>
            <option value="">Select a match</option>
            {matches.map(m=> <option key={m.id} value={m.id}>{m.title || m.gameName} — {m.date} {m.time}</option>)}
          </select>
          <button className="btn" disabled={!selectedMatch} onClick={generateBracket}>Generate Bracket</button>
        </div>

        {selectedMatch && (
          <div className="grid md:grid-cols-2 gap-6 mt-6">
            <div>
              <h3 className="font-semibold mb-2">Pending Orders</h3>
              <div className="space-y-3">
                {orders.filter(o=>o.status==='pending').map(o=>(
                  <div key={o.id} className="bg-white/5 p-3 rounded-xl">
                    <div className="text-sm">User: {o.userId}</div>
                    <div className="text-sm">Method: {o.method} • TXN: {o.txnId}</div>
                    {o.receiptUrl && <a className="link" href={o.receiptUrl} target="_blank" rel="noreferrer">View Receipt</a>}
                    <div className="mt-2 flex gap-2">
                      <button className="btn-brand" onClick={()=>approveOrder(o)}>Approve & Book</button>
                      <button className="btn" onClick={()=>rejectOrder(o)}>Reject</button>
                    </div>
                  </div>
                ))}
                {orders.filter(o=>o.status==='pending').length===0 && <div className="text-slate-400">No pending orders.</div>}
              </div>
            </div>

            <div>
              <h3 className="font-semibold mb-2">Bracket (click winners)</h3>
              <div className="overflow-x-auto">
                <div className="flex gap-8">
                  {bracketRounds.map((round, rIndex)=> (
                    <div key={rIndex} className="min-w-[220px]">
                      <div className="font-semibold mb-2">Round {rIndex+1}</div>
                      <div className="space-y-3">
                        {round.map((m, mIndex)=> (
                          <div key={mIndex} className="bg-white/5 p-3 rounded-xl">
                            <button className={\`p-2 rounded block w-full text-left \${m.winner==='a'?'bg-green-500/30':''}\`} onClick={()=>advanceWinner(rIndex, mIndex, 'a')}>{m.a || 'TBD'}</button>
                            <button className={\`p-2 rounded block w-full text-left mt-1 \${m.winner==='b'?'bg-green-500/30':''}\`} onClick={()=>advanceWinner(rIndex, mIndex, 'b')}>{m.b || 'TBD'}</button>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {selectedMatch && (
        <div className="card">
          <h2 className="text-xl font-semibold mb-4">Results</h2>
          <div className="grid md:grid-cols-2 gap-3">
            <input className="input" placeholder="Winner Team Name" onBlur={(e)=>setWinner(e.target.value)} />
            <button className="btn" onClick={()=>setWinner(prompt('Winner team name?')||'')}>Set Winner</button>
            <input type="file" multiple className="input md:col-span-2" onChange={(e)=>setResultFiles(Array.from(e.target.files||[]))} />
            <button className="btn-brand" onClick={uploadResults}>Upload Result Images</button>
          </div>
          <p className="text-sm text-slate-400 mt-2">Public pages: /match/{'{selectedMatch}'}/bracket and /match/{'{selectedMatch}'}/results</p>
        </div>
      )}
    </div>
  )
}
