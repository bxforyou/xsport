'use client';
import { useState, useEffect } from 'react';

// rounds: array of arrays; rounds[0] = list of matches in round 1; each match = {a:'Team A', b:'Team B', winner:null}
export default function Bracket({ rounds: initialRounds }){
  const [rounds, setRounds] = useState(initialRounds || []);

  useEffect(()=>{ setRounds(initialRounds || []) }, [initialRounds]);

  return (
    <div className="overflow-x-auto">
      <div className="flex gap-8">
        {rounds.map((round, rIndex)=> (
          <div key={rIndex} className="min-w-[220px]">
            <h3 className="font-semibold mb-2">Round {rIndex+1}</h3>
            <div className="space-y-3">
              {round.map((m, mIndex)=> (
                <div key={mIndex} className="bg-white/5 p-3 rounded-xl">
                  <div className={`p-2 rounded ${m.winner==='a'?'bg-green-500/30':''}`}>{m.a || 'TBD'}</div>
                  <div className={`p-2 rounded mt-1 ${m.winner==='b'?'bg-green-500/30':''}`}>{m.b || 'TBD'}</div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
