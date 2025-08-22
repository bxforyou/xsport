'use client';
import { useState } from 'react';
import { auth, db, storage } from '@/lib/firebase';
import { collection, addDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

export default function JoinDialog({ match, user, onCreated }){
  const [open, setOpen] = useState(false);
  const [method, setMethod] = useState('bkash');
  const [txnId, setTxnId] = useState('');
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const requiresPayment = !!match.entryFee;

  const createOrder = async()=>{
    setLoading(true);
    try{
      let receiptUrl = '';
      if(requiresPayment && file){
        const r = ref(storage, `payments/${match.id}/${user.uid}-${Date.now()}.png`);
        await uploadBytes(r, file);
        receiptUrl = await getDownloadURL(r);
      }
      const payload = {
        userId: user.uid,
        method: requiresPayment ? method : 'free',
        txnId: requiresPayment ? txnId : '',
        receiptUrl,
        status: requiresPayment ? 'pending' : 'approved',
        createdAt: Date.now(),
      };
      const docRef = await addDoc(collection(db,'matches', match.id,'orders'), payload);
      onCreated && onCreated(docRef.id, payload);
      setOpen(false);
    }catch(e){ alert(e.message) } finally { setLoading(false) }
  };

  return (
    <div>
      <button className="btn-brand mt-4" onClick={()=>setOpen(true)}>
        {requiresPayment? 'Join (Submit Payment)' : 'Join (Free)'}
      </button>
      {open && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <div className="card max-w-lg w-full">
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-xl font-semibold">Join Match</h3>
              <button className="btn" onClick={()=>setOpen(false)}>Close</button>
            </div>

            {requiresPayment ? (
              <div className="space-y-3">
                <div>
                  <label className="label">Payment Method</label>
                  <select className="input" value={method} onChange={(e)=>setMethod(e.target.value)}>
                    <option value="bkash">bKash</option>
                    <option value="nagad">Nagad</option>
                    <option value="rocket">Rocket</option>
                  </select>
                </div>
                <div>
                  <label className="label">Transaction ID</label>
                  <input className="input" value={txnId} onChange={(e)=>setTxnId(e.target.value)} placeholder="e.g., TX12345..." />
                </div>
                <div>
                  <label className="label">Upload Receipt/Screenshot</label>
                  <input type="file" className="input" accept="image/*" onChange={(e)=>setFile(e.target.files?.[0])} />
                </div>
                <button className="btn-brand w-full" disabled={loading || (requiresPayment && (!txnId || !file))} onClick={createOrder}>
                  {loading? 'Submitting...' : 'Submit & Request Slot'}
                </button>
                <p className="text-xs text-slate-400">Admin will review and approve. You will appear in slots once approved.</p>
              </div>
            ) : (
              <div className="space-y-3">
                <p>This match is free. Click confirm to reserve your squad slot.</p>
                <button className="btn-brand w-full" disabled={loading} onClick={createOrder}>
                  {loading? 'Booking...' : 'Confirm Join'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
