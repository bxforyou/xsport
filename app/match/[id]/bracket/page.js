'use client';
import { useParams } from 'next/navigation';
import { db } from '@/lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import Bracket from '@/components/Bracket';

export default function BracketPage(){
  const { id } = useParams();
  const [rounds, setRounds] = useState([]);

  useEffect(()=>{
    (async()=>{
      const snap = await getDoc(doc(db,'matches', id, 'bracket', 'tree'));
      if(snap.exists()) setRounds(snap.data().rounds || []);
    })();
  },[id]);

  return (
    <div className="card">
      <h1 className="text-2xl font-bold mb-4">Bracket</h1>
      <Bracket rounds={rounds} />
    </div>
  )
}
