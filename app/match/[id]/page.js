'use client';
import { useParams, useRouter } from 'next/navigation';
import { auth, db } from '@/lib/firebase';
import { useEffect, useState } from 'react';
import { doc, getDoc, collection, getDocs } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import JoinDialog from './JoinDialog';

export default function MatchDetail(){
  const { id } = useParams();
  const router = useRouter();
  const [match, setMatch] = useState(null);
  const [user, setUser] = useState(null);
  const [slots, setSlots] = useState([]);

  useEffect(()=>{
    (async()=>{
      const snap = await getDoc(doc(db,'matches', id));
      if(snap.exists()) setMatch({id, ...snap.data()});
      const sSnap = await getDocs(collection(db,'matches', id,'slots'));
      setSlots(sSnap.docs.map(d=>({id:d.id, ...d.data()})));
    })();
  },[id]);

  useEffect(()=> onAuthStateChanged(auth, setUser), []);

  if(!match) return <div>Loading...</div>;

  return (
    <div className="max-w-3xl mx-auto card">
      <div className="flex items-center gap-3">
        {match.gameLogo && <img src={match.gameLogo} alt="" className="w-14 h-14 rounded-xl" />}
        <div>
          <h1 className="text-2xl font-bold">{match.title || match.gameName}</h1>
          <p className="text-slate-400">{match.date} • {match.time}</p>
        </div>
        <div className="ml-auto text-right">
          <div>Slots {match.bookedSlots || 0}/{match.totalSlots}</div>
          {match.entryFee ? <div className="text-xs text-slate-400">Entry Fee: {match.entryFee}</div> : <div className="text-xs text-green-400">Free</div>}
        </div>
      </div>

      <p className="text-sm text-slate-300 mt-4 whitespace-pre-wrap">{match.details || match.rules || '—'}</p>

      {user ? (
        <JoinDialog match={match} user={user} onCreated={()=>{}} />
      ) : (
        <button className="btn-brand mt-4" onClick={()=>router.push('/login')}>Sign in to Join</button>
      )}

      <h2 className="text-xl font-semibold mt-8 mb-2">Joined Teams</h2>
      <div className="space-y-2">
        {slots.map((s, i)=> (
          <div key={s.id} className="flex items-center gap-3 bg-white/5 p-3 rounded-xl">
            <div className="w-6 h-6 rounded-full bg-green-500/20 flex items-center justify-center">{i+1}</div>
            <div className="flex-1">{s.teamName || s.teamId}</div>
            <div className="text-sm text-slate-400">{new Date(s.at).toLocaleString()}</div>
          </div>
        ))}
        {slots.length===0 && <div className="text-slate-400">No teams yet.</div>}
      </div>

      <div className="mt-6 flex gap-3">
        <a className="btn" href={`/match/${id}/bracket`}>View Bracket</a>
        <a className="btn" href={`/match/${id}/results`}>View Results</a>
      </div>
    </div>
  )
}
