import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { auth, loginWithGoogle, logout, db, handleFirestoreError, OperationType } from '@/lib/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { collection, query, where, getDocs, addDoc, orderBy, serverTimestamp } from 'firebase/firestore';
import { Save, LogOut, Copy, RefreshCcw, Sparkles, Building2, UserCircle2, Mail, CheckCircle2, FileText, Loader2, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Form State
  const [formData, setFormData] = useState({
    senderName: '',
    senderCompany: '',
    senderRole: '',
    valueProp: '',
    prospectName: '',
    prospectTitle: '',
    prospectCompany: '',
    prospectIndustry: 'SaaS',
    prospectSize: '51-200',
    keySignal: '',
    recentNews: '',
    painPoint: '',
    goal: 'Book a 15-min call',
    tone: ['Professional'] as string[],
  });

  const [generating, setGenerating] = useState(false);
  const [variants, setVariants] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState('generator');
  const [history, setHistory] = useState<any[]>([]);

  useEffect(() => {
    document.documentElement.classList.add('dark');
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
      if (u) {
        fetchHistory(u.uid);
      }
    });
    return () => unsubscribe();
  }, []);

  const fetchHistory = async (uid: string) => {
    try {
      const q = query(
        collection(db, 'generations'),
        where('userId', '==', uid)
      );
      const snapshot = await getDocs(q);
      const historyData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })).sort((a: any, b: any) => {
         // Sort manually since we didn't add composite index for orderBy('createdAt', 'desc')
         if (a.createdAt && b.createdAt) {
            return b.createdAt.toMillis() - a.createdAt.toMillis();
         }
         return 0;
      });
      setHistory(historyData);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'generations');
    }
  };

  const handleGenerate = async () => {
    setGenerating(true);
    setVariants([]);
    try {
      const res = await fetch('/api/generate-emails', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ formData, count: 3 })
      });
      if (!res.ok) {
         const err = await res.json();
         throw new Error(err.error || 'Failed to generate');
      }
      const data = await res.json();
      setVariants(data.variants || []);
    } catch (e: any) {
      alert("Error generating emails: " + e.message);
    } finally {
      setGenerating(false);
    }
  };

  const saveGeneration = async () => {
    if (!user || variants.length === 0) return;
    try {
      await addDoc(collection(db, 'generations'), {
        userId: user.uid,
        prospectName: formData.prospectName || 'Unknown Prospect',
        company: formData.prospectCompany || 'Unknown Company',
        variants,
        createdAt: serverTimestamp()
      });
      alert('Saved to history!');
      fetchHistory(user.uid);
    } catch (e) {
      handleFirestoreError(e, OperationType.CREATE, 'generations');
    }
  };

  const loadDemo = (type: number) => {
    if (type === 1) {
      setFormData({
        ...formData,
        senderName: 'Alex Mercer',
        senderCompany: 'ColdForge AI',
        senderRole: 'Account Executive',
        valueProp: 'We help SDR teams write highly personalized emails 10x faster using AI that integrates with LinkedIn.',
        prospectName: 'Sarah Jenkins',
        prospectTitle: 'VP of Sales',
        prospectCompany: 'CloudScale',
        prospectIndustry: 'SaaS',
        prospectSize: '51-200',
        keySignal: 'Just posted on LinkedIn about their Q3 struggles finding qualified pipeline.',
        recentNews: '',
        painPoint: 'SDRs wasting hours on research and still sending generic templates.',
        goal: 'Book a 15-min call',
        tone: ['Data-Driven', 'Bold']
      });
    }
  };

  if (loading) return <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400">Loading...</div>;

  if (!user) {
    return (
      <div className="min-h-screen bg-[#050608] flex flex-col items-center justify-center p-4 mesh-bg">
         <div className="max-w-md w-full glass p-8 rounded-2xl shadow-2xl text-center">
            <div className="flex justify-center mb-6">
              <div className="w-16 h-16 bg-blue-600 rounded-lg flex items-center justify-center shadow-lg shadow-blue-900/20">
                 <span className="text-xl font-bold text-white tracking-tight">CF</span>
              </div>
            </div>
            <h1 className="text-3xl font-bold text-white mb-2 tracking-tight">ColdForge AI</h1>
            <p className="text-slate-400 mb-8">The AI-powered Cold Email Personalizer built for 2026 SaaS Teams.</p>
            <Button size="lg" className="w-full bg-blue-600 hover:bg-blue-700 text-white" onClick={loginWithGoogle}>
               Sign in with Google
            </Button>
         </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050608] text-slate-200 font-sans selection:bg-blue-500/30">
      {/* Header */}
      <header className="border-b border-white/10 bg-[#0B0E14] h-16 flex items-center sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
           <div className="flex items-center gap-2">
             <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-white" />
             </div>
             <span className="font-bold text-lg text-white tracking-tight">ColdForge<span className="text-blue-500">.ai</span></span>
           </div>
           <div className="flex items-center gap-4">
              <div className="text-sm font-medium text-slate-400 bg-slate-900/50 px-3 py-1.5 rounded-full border border-slate-800">
                 <span className="text-blue-400">7</span> / 20 free generations
              </div>
              <Dialog>
                <DialogTrigger render={<Button variant="outline" size="sm" className="border-blue-500/30 text-blue-400 hover:bg-blue-500/10" />}>
                  Upgrade to Pro
                </DialogTrigger>
                <DialogContent className="bg-slate-900 border-slate-800 text-white">
                  <DialogHeader>
                    <DialogTitle>Upgrade to Pro</DialogTitle>
                  </DialogHeader>
                  <div className="py-6 text-center">
                     <p className="text-3xl font-bold mb-2">$29<span className="text-slate-400 text-lg font-normal">/mo</span></p>
                     <p className="text-slate-400 mb-6">Unlimited generations, CRM integrations, and team workspaces.</p>
                     <Button className="w-full bg-blue-600 hover:bg-blue-700">Get Pro Now</Button>
                  </div>
                </DialogContent>
              </Dialog>
              <div className="h-6 w-px bg-slate-800 mx-2"></div>
              <div className="flex items-center gap-2 cursor-pointer group" onClick={logout}>
                <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center overflow-hidden border border-slate-700 group-hover:border-slate-500 transition-colors">
                  {user.photoURL ? <img src={user.photoURL} alt="" className="w-full h-full object-cover"/> : <UserCircle2 className="w-5 h-5 text-slate-400" />}
                </div>
              </div>
           </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
         <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <div className="flex items-center justify-between mb-8">
               <TabsList className="bg-slate-900/50 border border-slate-800">
                  <TabsTrigger value="generator" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white">Generator</TabsTrigger>
                  <TabsTrigger value="history" className="data-[state=active]:bg-slate-800 data-[state=active]:text-white">History</TabsTrigger>
               </TabsList>
               
               {activeTab === 'generator' && (
                 <div className="flex gap-2">
                    <Button variant="ghost" size="sm" onClick={() => loadDemo(1)} className="text-slate-400 hover:text-white hover:bg-slate-800">
                      Load SDR Demo
                    </Button>
                 </div>
               )}
            </div>

            <TabsContent value="generator" className="mt-0 outline-none">
               <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                  {/* Left Column: Input Form */}
                  <div className="lg:col-span-5 space-y-6">
                     <div className="glass rounded-2xl p-6">
                        <div className="flex items-center gap-2 mb-6">
                           <UserCircle2 className="w-5 h-5 text-blue-400" />
                           <h2 className="text-lg font-semibold text-white">Your Context</h2>
                        </div>
                        <div className="space-y-4">
                           <div className="grid grid-cols-2 gap-4">
                              <div className="space-y-1.5">
                                 <Label className="text-slate-400 text-xs uppercase tracking-wider">Name</Label>
                                 <Input value={formData.senderName} onChange={e => setFormData({...formData, senderName: e.target.value})} className="bg-slate-950 border-slate-800" placeholder="e.g. Alex" />
                              </div>
                              <div className="space-y-1.5">
                                 <Label className="text-slate-400 text-xs uppercase tracking-wider">Company</Label>
                                 <Input value={formData.senderCompany} onChange={e => setFormData({...formData, senderCompany: e.target.value})} className="bg-slate-950 border-slate-800" placeholder="e.g. Acme Corp" />
                              </div>
                           </div>
                           <div className="space-y-1.5">
                              <Label className="text-slate-400 text-xs uppercase tracking-wider">Role</Label>
                              <Input value={formData.senderRole} onChange={e => setFormData({...formData, senderRole: e.target.value})} className="bg-slate-950 border-slate-800" placeholder="e.g. Account Executive" />
                           </div>
                           <div className="space-y-1.5">
                              <Label className="text-slate-400 text-xs uppercase tracking-wider">Value Prop / Offer</Label>
                              <Textarea value={formData.valueProp} onChange={e => setFormData({...formData, valueProp: e.target.value})} className="bg-slate-950 border-slate-800 min-h-[80px]" placeholder="What problem do you solve?" />
                           </div>
                        </div>
                     </div>

                     <div className="glass rounded-2xl p-6">
                        <div className="flex items-center gap-2 mb-6">
                           <Building2 className="w-5 h-5 text-indigo-400" />
                           <h2 className="text-lg font-semibold text-white">Prospect Details</h2>
                        </div>
                        <div className="space-y-4">
                           <div className="grid grid-cols-2 gap-4">
                              <div className="space-y-1.5">
                                 <Label className="text-slate-400 text-xs uppercase tracking-wider">Prospect Name</Label>
                                 <Input value={formData.prospectName} onChange={e => setFormData({...formData, prospectName: e.target.value})} className="bg-slate-950 border-slate-800" placeholder="e.g. Sarah Jenkins" />
                              </div>
                              <div className="space-y-1.5">
                                 <Label className="text-slate-400 text-xs uppercase tracking-wider">Title</Label>
                                 <Input value={formData.prospectTitle} onChange={e => setFormData({...formData, prospectTitle: e.target.value})} className="bg-slate-950 border-slate-800" placeholder="e.g. VP of Sales" />
                              </div>
                           </div>
                           <div className="space-y-1.5">
                              <Label className="text-slate-400 text-xs uppercase tracking-wider">Company</Label>
                              <Input value={formData.prospectCompany} onChange={e => setFormData({...formData, prospectCompany: e.target.value})} className="bg-slate-950 border-slate-800" placeholder="e.g. CloudScale" />
                           </div>
                           <div className="grid grid-cols-2 gap-4">
                              <div className="space-y-1.5">
                                 <Label className="text-slate-400 text-xs uppercase tracking-wider">Industry</Label>
                                 <Select value={formData.prospectIndustry} onValueChange={v => setFormData({...formData, prospectIndustry: v})}>
                                   <SelectTrigger className="bg-slate-950 border-slate-800"><SelectValue /></SelectTrigger>
                                   <SelectContent>
                                     <SelectItem value="SaaS">SaaS</SelectItem>
                                     <SelectItem value="Fintech">Fintech</SelectItem>
                                     <SelectItem value="Marketing Agencies">Marketing Agencies</SelectItem>
                                     <SelectItem value="E-commerce">E-commerce</SelectItem>
                                     <SelectItem value="Healthcare">Healthcare</SelectItem>
                                   </SelectContent>
                                 </Select>
                              </div>
                              <div className="space-y-1.5">
                                 <Label className="text-slate-400 text-xs uppercase tracking-wider">Company Size</Label>
                                 <Select value={formData.prospectSize} onValueChange={v => setFormData({...formData, prospectSize: v})}>
                                   <SelectTrigger className="bg-slate-950 border-slate-800"><SelectValue /></SelectTrigger>
                                   <SelectContent>
                                     <SelectItem value="1-10">1-10</SelectItem>
                                     <SelectItem value="11-50">11-50</SelectItem>
                                     <SelectItem value="51-200">51-200</SelectItem>
                                     <SelectItem value="201-500">201-500</SelectItem>
                                     <SelectItem value="500+">500+</SelectItem>
                                   </SelectContent>
                                 </Select>
                              </div>
                           </div>
                           <div className="space-y-1.5">
                              <Label className="text-slate-400 text-xs uppercase tracking-wider text-green-400 flex items-center gap-1">
                                 <Sparkles className="w-3 h-3" /> Key Signal / Trigger
                              </Label>
                              <Textarea value={formData.keySignal} onChange={e => setFormData({...formData, keySignal: e.target.value})} className="bg-slate-950 border-slate-800/80 border-green-500/30 focus-visible:ring-green-500/50" placeholder="e.g. Just raised $25M Series B..." />
                           </div>
                           <div className="space-y-1.5">
                              <Label className="text-slate-400 text-xs uppercase tracking-wider">Target Pain Point</Label>
                              <Input value={formData.painPoint} onChange={e => setFormData({...formData, painPoint: e.target.value})} className="bg-slate-950 border-slate-800" placeholder="What are they struggling with?" />
                           </div>
                        </div>
                     </div>

                     <div className="glass rounded-2xl p-6 space-y-4">
                         <div className="space-y-1.5">
                           <Label className="text-slate-400 text-xs uppercase tracking-wider">Goal of Email</Label>
                           <Select value={formData.goal} onValueChange={v => setFormData({...formData, goal: v})}>
                             <SelectTrigger className="bg-slate-950 border-slate-800"><SelectValue /></SelectTrigger>
                             <SelectContent>
                               <SelectItem value="Book a 15-min call">Book a 15-min call</SelectItem>
                               <SelectItem value="Book a demo">Book a demo</SelectItem>
                               <SelectItem value="Share a relevant case study">Share a relevant case study</SelectItem>
                               <SelectItem value="Get a reply">Soft reply/Gauge interest</SelectItem>
                             </SelectContent>
                           </Select>
                         </div>
                         <div className="space-y-2">
                           <Label className="text-slate-400 text-xs uppercase tracking-wider">Tone</Label>
                           <div className="flex flex-wrap gap-2">
                              {['Professional', 'Direct & Bold', 'Consultative', 'Casual & Friendly', 'Data-Driven'].map(t => (
                                 <Badge 
                                   key={t}
                                   variant={formData.tone.includes(t) ? "default" : "outline"}
                                   className={cn(
                                     "cursor-pointer hover:bg-slate-800 transition-colors", 
                                     formData.tone.includes(t) ? "bg-blue-600 text-white hover:bg-blue-700" : "text-slate-400 border-slate-700"
                                   )}
                                   onClick={() => {
                                      if (formData.tone.includes(t)) {
                                         setFormData({...formData, tone: formData.tone.filter(x => x !== t)});
                                      } else {
                                         setFormData({...formData, tone: [...formData.tone, t]});
                                      }
                                   }}
                                 >
                                    {t}
                                 </Badge>
                              ))}
                           </div>
                         </div>
                     </div>

                     <Button 
                       disabled={generating || !formData.prospectName || !formData.senderName}
                       onClick={handleGenerate} 
                       size="lg" 
                       className="w-full h-14 text-lg font-bold bg-blue-600 hover:bg-blue-500 text-white rounded-xl shadow-lg shadow-blue-600/20 py-4 transition-all active:scale-[0.98] mt-4 flex items-center justify-center gap-2"
                     >
                       {generating ? (
                         <><Loader2 className="mr-2 h-5 w-5 animate-spin"/> Generating Masterpieces...</>
                       ) : (
                         <><span>Generate Personalized Emails</span><Sparkles className="h-5 w-5" /></>
                       )}
                     </Button>
                  </div>

                  {/* Right Column: Generation Results */}
                  <div className="lg:col-span-7 mesh-bg p-6 rounded-2xl glass-accent bg-opacity-20 border-white/5">
                     {variants.length === 0 && !generating && (
                        <div className="h-full min-h-[400px] border border-dashed border-white/10 rounded-2xl flex flex-col items-center justify-center text-slate-500 glass">
                           <Mail className="w-12 h-12 mb-4 opacity-20" />
                           <p className="text-lg">Fill out the context and hit Generate</p>
                           <p className="text-sm mt-2 max-w-sm text-center">We'll craft highly personalized, 2026-standard cold emails proven to convert.</p>
                        </div>
                     )}

                     {generating && (
                        <div className="h-full min-h-[400px] border border-white/10 rounded-2xl flex flex-col items-center justify-center relative overflow-hidden glass">
                           <div className="absolute inset-0 bg-blue-500/5 animate-pulse"></div>
                           <Loader2 className="w-10 h-10 text-blue-500 animate-spin mb-4" />
                           <p className="text-white font-medium">Analyzing deep signals...</p>
                           <p className="text-slate-400 text-sm mt-2">Connecting pain points to your value prop.</p>
                        </div>
                     )}

                     {!generating && variants.length > 0 && (
                        <div className="space-y-6">
                           <div className="flex items-center justify-between">
                              <h3 className="text-xl font-semibold text-white">Generated Variants</h3>
                              <Button variant="outline" size="sm" onClick={saveGeneration} className="border-slate-700 text-slate-300 hover:bg-slate-800">
                                 <Save className="w-4 h-4 mr-2" /> Save Group
                              </Button>
                           </div>
                           
                           {variants.map((v, i) => (
                              <div key={i} className="glass rounded-2xl p-5 relative overflow-hidden shadow-xl mt-6">
                                 <div className="absolute -top-3 -right-3 w-10 h-10 rounded-full bg-[#1e293b] border border-blue-500 flex items-center justify-center score-glow z-10">
                                    <span className="text-xs font-bold text-blue-400">{v.score}</span>
                                 </div>
                                 <div className="flex items-center justify-between mb-4 mt-2">
                                    <span className="text-[10px] text-blue-400 font-bold uppercase tracking-widest bg-blue-500/10 px-2 py-1 rounded">
                                       Variant {i + 1}
                                    </span>
                                    <Button variant="ghost" size="sm" className="h-8 text-xs font-semibold text-blue-400 hover:text-blue-300 gap-1.5" onClick={() => navigator.clipboard.writeText(`Subject: ${v.subject}\n\n${v.body}`)}>
                                       <Copy className="w-3.5 h-3.5" /> Copy
                                    </Button>
                                 </div>
                                 <div className="space-y-4">
                                    <div className="text-sm font-medium text-white bg-black/20 p-3 rounded-lg border border-white/5">
                                       Sub: {v.subject}
                                    </div>
                                    <div className="text-xs text-slate-300 leading-relaxed bg-black/30 p-4 rounded-lg">
                                       {v.body.split('\n').map((line: string, idx: number) => (
                                          <React.Fragment key={idx}>
                                             {line}
                                             {idx < v.body.split('\n').length - 1 && <br />}
                                          </React.Fragment>
                                       ))}
                                    </div>
                                    <div className="glass-accent rounded-lg p-3 text-[11px] flex gap-2 items-start text-slate-300">
                                       <Sparkles className="w-3.5 h-3.5 text-blue-400 shrink-0 mt-0.5" />
                                       <span className="italic">Signal: {v.insight}</span>
                                    </div>
                                 </div>
                              </div>
                           ))}
                        </div>
                     )}
                  </div>
               </div>
            </TabsContent>

            <TabsContent value="history" className="mt-0 outline-none">
               <div className="glass rounded-2xl min-h-[600px] p-6">
                 <h2 className="text-xl font-semibold text-white mb-6">Saved Generations</h2>
                 
                 {history.length === 0 ? (
                    <div className="text-center py-20 text-slate-500">
                       <FileText className="w-10 h-10 mx-auto mb-3 opacity-20" />
                       <p>No saved emails yet.</p>
                    </div>
                 ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                       {history.map((h, i) => (
                           <div key={i} className="glass rounded-xl p-5 hover:border-blue-500/30 transition-colors cursor-pointer group">
                              <div className="flex justify-between items-start mb-4">
                                 <div>
                                    <h4 className="font-medium text-white group-hover:text-blue-400 transition-colors">{h.prospectName}</h4>
                                    <p className="text-sm text-slate-500">{h.company}</p>
                                 </div>
                                 <Badge variant="outline" className="bg-slate-900 border-slate-800">{h.variants.length} variants</Badge>
                              </div>
                              <p className="text-xs text-slate-600">Saved {h.createdAt ? new Date(h.createdAt.toMillis()).toLocaleDateString() : 'recently'}</p>
                           </div>
                       ))}
                    </div>
                 )}
               </div>
            </TabsContent>
         </Tabs>
      </main>

      {/* Footer Instructions */}
      <footer className="mt-20 border-t border-white/10 bg-[#050608] py-12 px-4 text-slate-400">
         <div className="max-w-4xl mx-auto space-y-8">
            <div>
               <h3 className="text-white font-semibold flex items-center gap-2 mb-3"><ArrowRight className="w-4 h-4"/> How to run locally</h3>
               <div className="glass p-4 rounded-lg text-sm font-mono space-y-2">
                  <p>1. Clone the repository and run: <span className="text-blue-400">npm install</span></p>
                  <p>2. Create a .env file with your GEMINI_API_KEY from Google AI Studio</p>
                  <p>3. Run the dev server: <span className="text-blue-400">npm run dev</span></p>
               </div>
            </div>
            <div>
               <h3 className="text-white font-semibold flex items-center gap-2 mb-3"><ArrowRight className="w-4 h-4"/> How to deploy to Vercel</h3>
               <div className="glass p-4 rounded-lg text-sm font-mono space-y-2">
                  <p>1. Push your code to GitHub.</p>
                  <p>2. Import the project into Vercel.</p>
                  <p>3. Go to Settings {'>'} Environment Variables and add GEMINI_API_KEY.</p>
                  <p>4. Override the Build Command to: <span className="text-blue-400">npm run build</span></p>
                  <p>5. Click Deploy.</p>
               </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
               <div>
                  <h3 className="text-white font-semibold flex items-center gap-2 mb-3"><ArrowRight className="w-4 h-4"/> Connecting Supabase Later</h3>
                  <p className="text-sm leading-relaxed mb-2">To move away from Firebase, install <code className="bg-slate-800 px-1 rounded text-slate-300">@supabase/supabase-js</code> and create a client. Replace the <code className="bg-slate-800 px-1 rounded text-slate-300">firebase.ts</code> methods with Supabase <code className="bg-slate-800 px-1 rounded text-slate-300">.insert()</code> and <code className="bg-slate-800 px-1 rounded text-slate-300">.select()</code> operations.</p>
               </div>
               <div>
                  <h3 className="text-white font-semibold flex items-center gap-2 mb-3"><ArrowRight className="w-4 h-4"/> Adding Clerk Auth</h3>
                  <p className="text-sm leading-relaxed">For professional B2B auth, integrate Clerk. Wrap your <code className="bg-slate-800 px-1 rounded text-slate-300">&lt;App /&gt;</code> in <code className="bg-slate-800 px-1 rounded text-slate-300">&lt;ClerkProvider&gt;</code> and use <code className="bg-slate-800 px-1 rounded text-slate-300">&lt;SignedIn&gt;</code> / <code className="bg-slate-800 px-1 rounded text-slate-300">&lt;SignedOut&gt;</code> components to guard the routes.</p>
               </div>
            </div>
         </div>
      </footer>
    </div>
  );
}
