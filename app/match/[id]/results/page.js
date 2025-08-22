'use client';
import { useParams } from 'next/navigation';
import { db } from '@/lib/firebase';
import { collection, getDocs, doc, getDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';

export default function ResultsPage(){
  const { id } = useParams();
  const [images, setImages] = useState([]);
  const [winner, setWinner] = useState('');

  useEffect(()=>{
    (async()=>{
      const r = await getDocs(collection(db,'matches', id,'resultImages'));
      setImages(r.docs.map(d=> d.data().url));
      const metaSnap = await getDoc(doc(db,'matches', id));
      if(metaSnap.exists()) setWinner(metaSnap.data().winner || '');
    })();
  },[id]);

  return (
    <div className="card">
      <h1 className="text-2xl font-bold mb-4">Match Results</h1>
      {winner && <div className="mb-4 text-green-400">Winner: <strong>{winner}</strong></div>}
      <div className="grid md:grid-cols-2 gap-4">
        {images.map((url,i)=>(
          <a key={i} href={url} target="_blank" rel="noreferrer"><img className="rounded-xl" src={url} alt="" /></a>
        ))}
        {images.length===0 && <div className="text-slate-400">No result images yet.</div>}
      </div>
    </div>
  )
}
