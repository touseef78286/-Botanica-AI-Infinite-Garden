
import React, { useState, useEffect, useRef } from 'react';
import { AppTab, Message, GeneratedImage } from './types';
import GardenCanvas from './components/GardenCanvas';
import KeySelection from './components/KeySelection';
import { generateProImage, editImageWithFlash, generateVeoVideo, fastChat, generateSpeech } from './services/gemini';

const NavIcon: React.FC<{ active: boolean; children: React.ReactNode; onClick: () => void; label: string }> = ({ active, children, onClick, label }) => (
  <button 
    onClick={onClick}
    title={label}
    className={`p-3 rounded-2xl transition-all flex flex-col items-center justify-center gap-1 group ${active ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20' : 'text-zinc-500 hover:bg-zinc-800 hover:text-zinc-300'}`}
  >
    {children}
    <span className={`text-[10px] font-bold uppercase tracking-tighter transition-opacity duration-300 ${active ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
      {label}
    </span>
  </button>
);

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AppTab>(AppTab.GARDEN);
  const [needsKey, setNeedsKey] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  
  const [proPrompt, setProPrompt] = useState('');
  const [proSize, setProSize] = useState<"1K" | "2K" | "4K">("1K");
  const [generatedImages, setGeneratedImages] = useState<GeneratedImage[]>([]);
  
  const [editImage, setEditImage] = useState<string | null>(null);
  const [editPrompt, setEditPrompt] = useState('');
  
  const [veoImage, setVeoImage] = useState<string | null>(null);
  const [veoPrompt, setVeoPrompt] = useState('');
  const [veoResult, setVeoResult] = useState<string | null>(null);

  const [chatInput, setChatInput] = useState('');
  const [chatHistory, setChatHistory] = useState<Message[]>([]);
  
  const audioContextRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    checkKey();
  }, []);

  const checkKey = async () => {
    // @ts-ignore
    const hasKey = await window.aistudio?.hasSelectedApiKey();
    setNeedsKey(!hasKey);
  };

  const playAudio = async (base64: string) => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    const ctx = audioContextRef.current;
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    
    // The Gemini TTS returns raw PCM 24000Hz 1 channel
    const dataInt16 = new Int16Array(bytes.buffer);
    const buffer = ctx.createBuffer(1, dataInt16.length, 24000);
    const channelData = buffer.getChannelData(0);
    for (let i = 0; i < dataInt16.length; i++) {
      channelData[i] = dataInt16[i] / 32768.0;
    }
    
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start();
  };

  const handleProGenerate = async () => {
    if (!proPrompt) return;
    setIsLoading(true);
    try {
      const url = await generateProImage(proPrompt, proSize);
      setGeneratedImages(prev => [{ url, timestamp: Date.now() }, ...prev]);
    } catch (e: any) {
      console.error(e);
      if (e.message?.includes("Requested entity was not found")) checkKey();
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = async () => {
    if (!editImage || !editPrompt) return;
    setIsLoading(true);
    try {
      const result = await editImageWithFlash(editImage, editPrompt);
      setEditImage(result);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleVeo = async () => {
    if (!veoImage) return;
    setIsLoading(true);
    try {
      const videoUrl = await generateVeoVideo(veoImage, veoPrompt, "16:9");
      setVeoResult(videoUrl);
    } catch (e: any) {
      console.error(e);
      if (e.message?.includes("Requested entity was not found")) checkKey();
    } finally {
      setIsLoading(false);
    }
  };

  const handleChat = async () => {
    if (!chatInput) return;
    const userMsg: Message = { role: 'user', text: chatInput };
    setChatHistory(prev => [...prev, userMsg]);
    setChatInput('');
    setIsLoading(true);
    try {
      const response = await fastChat(chatInput);
      const assistantText = response || 'The forest is silent...';
      setChatHistory(prev => [...prev, { role: 'model', text: assistantText }]);
      
      // Auto-speak the response
      const audioData = await generateSpeech(assistantText);
      if (audioData) playAudio(audioData);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, setter: (s: string) => void) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setter(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="flex h-screen bg-black text-white font-sans overflow-hidden selection:bg-indigo-500/30">
      {needsKey && (activeTab === AppTab.GENERATE || activeTab === AppTab.VIDEO) && (
        <KeySelection onSuccess={() => setNeedsKey(false)} />
      )}

      {/* Sidebar Navigation */}
      <aside className="w-24 bg-zinc-950 border-r border-zinc-900 flex flex-col items-center py-10 gap-8 z-50">
        <div className="w-12 h-12 bg-gradient-to-tr from-emerald-400 via-indigo-600 to-purple-500 rounded-2xl mb-4 shadow-2xl shadow-indigo-500/20 rotate-3"></div>
        <NavIcon active={activeTab === AppTab.GARDEN} onClick={() => setActiveTab(AppTab.GARDEN)} label="Garden">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" /></svg>
        </NavIcon>
        <NavIcon active={activeTab === AppTab.GENERATE} onClick={() => setActiveTab(AppTab.GENERATE)} label="Draft">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
        </NavIcon>
        <NavIcon active={activeTab === AppTab.EDIT} onClick={() => setActiveTab(AppTab.EDIT)} label="Refine">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
        </NavIcon>
        <NavIcon active={activeTab === AppTab.VIDEO} onClick={() => setActiveTab(AppTab.VIDEO)} label="Motion">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
        </NavIcon>
        <NavIcon active={activeTab === AppTab.CHAT} onClick={() => setActiveTab(AppTab.CHAT)} label="Whisper">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" /></svg>
        </NavIcon>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 relative">
        
        {/* Garden Tab */}
        <div className={`absolute inset-0 transition-opacity duration-700 ${activeTab === AppTab.GARDEN ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
          <GardenCanvas />
        </div>

        {/* Generate Tab */}
        <div className={`absolute inset-0 bg-zinc-950 p-12 overflow-y-auto transition-opacity duration-700 ${activeTab === AppTab.GENERATE ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
          <div className="max-w-5xl mx-auto">
            <header className="mb-12">
              <h2 className="text-4xl font-light tracking-tight text-white/90">Botanical <span className="text-indigo-500 font-bold">Draftsman</span></h2>
              <p className="text-zinc-500 mt-2">Generate high-fidelity floral artwork using Gemini 3 Pro Vision.</p>
            </header>
            
            <div className="bg-zinc-900/40 p-8 rounded-[40px] border border-zinc-800/60 mb-12 backdrop-blur-xl">
              <textarea 
                placeholder="A futuristic orchid blooming in a crystalline void, bioluminescent petals, hyper-realistic, 8k..."
                className="w-full bg-transparent border-none focus:ring-0 text-2xl text-zinc-100 placeholder:text-zinc-700 resize-none h-40 font-light"
                value={proPrompt}
                onChange={(e) => setProPrompt(e.target.value)}
              />
              <div className="flex items-center justify-between mt-8 border-t border-zinc-800/50 pt-8">
                <div className="flex gap-3">
                  {(["1K", "2K", "4K"] as const).map(size => (
                    <button 
                      key={size}
                      onClick={() => setProSize(size)}
                      className={`px-5 py-2 rounded-2xl text-xs font-black tracking-widest transition-all ${proSize === size ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20' : 'bg-zinc-800/50 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-300'}`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
                <button 
                  onClick={handleProGenerate}
                  disabled={isLoading || !proPrompt}
                  className="px-10 py-4 bg-indigo-600 rounded-3xl font-bold hover:bg-indigo-500 disabled:opacity-50 transition-all shadow-2xl shadow-indigo-500/40 transform hover:-translate-y-0.5 active:translate-y-0"
                >
                  {isLoading ? (
                    <span className="flex items-center gap-2">
                      <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                      DRAFTING...
                    </span>
                  ) : 'GENERATE ARTWORK'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {generatedImages.map((img) => (
                <div key={img.timestamp} className="group relative aspect-square rounded-[32px] overflow-hidden border border-zinc-800/50 bg-zinc-900/50 hover:border-indigo-500/50 transition-all">
                  <img src={img.url} alt="Botanical AI Art" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex items-end justify-between p-6">
                    <button className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-xl text-xs font-bold hover:bg-white/20" onClick={() => window.open(img.url)}>
                      DOWNLOAD
                    </button>
                    <span className="text-[10px] text-zinc-400 font-mono">{new Date(img.timestamp).toLocaleTimeString()}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Refine Tab */}
        <div className={`absolute inset-0 bg-zinc-950 p-12 overflow-y-auto transition-opacity duration-700 ${activeTab === AppTab.EDIT ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
          <div className="max-w-5xl mx-auto h-full flex flex-col">
            <header className="mb-12">
              <h2 className="text-4xl font-light tracking-tight text-white/90">Texture <span className="text-emerald-500 font-bold">Refiner</span></h2>
              <p className="text-zinc-500 mt-2">Modify botanical imagery with precise text instructions.</p>
            </header>
            
            <div className="flex-1 flex flex-col md:flex-row gap-12 min-h-0">
              <div className="flex-1 bg-zinc-900/40 rounded-[40px] border border-zinc-800/60 flex items-center justify-center relative overflow-hidden backdrop-blur-xl">
                {editImage ? (
                  <>
                    <img src={editImage} className="max-w-full max-h-full object-contain p-8" alt="Source" />
                    <button onClick={() => setEditImage(null)} className="absolute top-6 right-6 p-3 bg-black/60 backdrop-blur-md rounded-2xl hover:bg-red-500/80 transition-all">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                  </>
                ) : (
                  <label className="cursor-pointer text-center group w-full h-full flex flex-col items-center justify-center p-12">
                    <div className="w-24 h-24 bg-zinc-800/50 rounded-3xl flex items-center justify-center mb-6 group-hover:bg-zinc-700/50 transition-all group-hover:scale-105">
                      <svg className="w-10 h-10 text-zinc-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                    </div>
                    <span className="text-zinc-500 font-bold tracking-widest text-xs uppercase">Import Subject</span>
                    <input type="file" className="hidden" accept="image/*" onChange={(e) => handleFileUpload(e, setEditImage)} />
                  </label>
                )}
              </div>
              
              <div className="w-full md:w-96 flex flex-col gap-6">
                <div className="bg-zinc-900/40 p-6 rounded-[32px] border border-zinc-800/60">
                  <h4 className="text-[10px] font-black tracking-[0.2em] text-zinc-600 uppercase mb-4">Modification Prompt</h4>
                  <textarea 
                    placeholder="e.g. 'Add glistening morning dew drops to the petals and make the center glow with a golden light'"
                    className="w-full bg-transparent border-none focus:ring-0 text-sm h-48 resize-none text-zinc-300 placeholder:text-zinc-700"
                    value={editPrompt}
                    onChange={(e) => setEditPrompt(e.target.value)}
                  />
                </div>
                <button 
                  disabled={!editImage || !editPrompt || isLoading}
                  onClick={handleEdit}
                  className="w-full py-5 bg-emerald-600 rounded-[24px] font-black text-xs tracking-widest hover:bg-emerald-500 disabled:opacity-50 transition-all shadow-xl shadow-emerald-900/20"
                >
                  {isLoading ? 'CALCULATING TEXTURES...' : 'PROCESS REFINEMENT'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Video Tab */}
        <div className={`absolute inset-0 bg-zinc-950 p-12 overflow-y-auto transition-opacity duration-700 ${activeTab === AppTab.VIDEO ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
          <div className="max-w-5xl mx-auto h-full flex flex-col">
            <header className="mb-12">
              <h2 className="text-4xl font-light tracking-tight text-white/90">Cinema <span className="text-purple-500 font-bold">Synth</span></h2>
              <p className="text-zinc-500 mt-2">Bring botanical art to life using the Veo 3.1 Synthesis Engine.</p>
            </header>
            
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-12 flex-1 min-h-0">
              <div className="flex flex-col gap-8">
                <div className="bg-zinc-900/40 rounded-[40px] border border-zinc-800/60 flex items-center justify-center aspect-video relative overflow-hidden backdrop-blur-xl">
                  {veoImage ? (
                    <>
                      <img src={veoImage} className="w-full h-full object-cover" alt="Keyframe" />
                      <button onClick={() => setVeoImage(null)} className="absolute top-6 right-6 p-3 bg-black/60 backdrop-blur-md rounded-2xl">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                      </button>
                    </>
                  ) : (
                    <label className="cursor-pointer text-center group w-full h-full flex flex-col items-center justify-center">
                      <div className="w-20 h-20 bg-zinc-800/50 rounded-3xl flex items-center justify-center mb-6 group-hover:bg-zinc-700/50">
                        <svg className="w-8 h-8 text-zinc-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg>
                      </div>
                      <span className="text-zinc-500 text-xs font-bold tracking-widest uppercase">Base Animation Frame</span>
                      <input type="file" className="hidden" onChange={(e) => handleFileUpload(e, setVeoImage)} />
                    </label>
                  )}
                </div>
                <div className="bg-zinc-900/40 p-6 rounded-[32px] border border-zinc-800/60">
                   <h4 className="text-[10px] font-black tracking-[0.2em] text-zinc-600 uppercase mb-4">Motion Trajectory</h4>
                  <textarea 
                    placeholder="Describe the cinematic sequence: 'Slow camera tilt upward as the flower gently unfolds its petals, golden dust particles drifting in the air, sunset lighting...'"
                    className="w-full bg-transparent border-none focus:ring-0 text-sm h-32 resize-none text-zinc-300 placeholder:text-zinc-700"
                    value={veoPrompt}
                    onChange={(e) => setVeoPrompt(e.target.value)}
                  />
                </div>
                <button 
                  disabled={!veoImage || isLoading}
                  onClick={handleVeo}
                  className="w-full py-6 bg-purple-600 rounded-[28px] font-black text-xs tracking-[0.2em] hover:bg-purple-500 transition-all shadow-2xl shadow-purple-900/30 disabled:opacity-50"
                >
                  {isLoading ? 'RENDER SEQUENCE IN PROGRESS...' : 'START CINEMATIC SYNTHESIS'}
                </button>
              </div>

              <div className="bg-black/40 rounded-[40px] border border-zinc-800/60 flex items-center justify-center aspect-video overflow-hidden backdrop-blur-md">
                {veoResult ? (
                  <video src={veoResult} controls autoPlay loop className="w-full h-full object-contain" />
                ) : (
                  <div className="text-zinc-800 text-center flex flex-col items-center gap-6">
                    <div className="w-20 h-20 border-2 border-zinc-900 border-dashed rounded-full flex items-center justify-center">
                       <svg className="w-8 h-8 opacity-20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" /></svg>
                    </div>
                    <p className="text-xs uppercase tracking-widest font-bold">Output Monitor</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Chat Tab */}
        <div className={`absolute inset-0 bg-zinc-950 flex flex-col transition-opacity duration-700 ${activeTab === AppTab.CHAT ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
          <div className="flex-1 overflow-y-auto px-12 py-12 flex flex-col gap-8 scrollbar-hide">
            <div className="max-w-4xl mx-auto w-full">
              <header className="mb-12 text-center">
                <h2 className="text-4xl font-light tracking-tight text-white/90">Ethereal <span className="text-indigo-400 font-bold italic">Whisper</span></h2>
                <p className="text-zinc-600 mt-2 text-sm uppercase tracking-widest">Connect with the spirit of the garden</p>
              </header>
              
              {chatHistory.length === 0 && (
                <div className="bg-zinc-900/30 p-12 rounded-[50px] border border-zinc-800/40 text-center backdrop-blur-md">
                  <div className="w-16 h-16 bg-indigo-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
                    <svg className="w-8 h-8 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" /></svg>
                  </div>
                  <p className="text-zinc-500 text-lg font-light italic leading-relaxed">
                    "Nature does not hurry, yet everything is accomplished."<br/>
                    Ask me about the species in our garden, or for a poetic botanical reflection.
                  </p>
                </div>
              )}
              
              <div className="space-y-8">
                {chatHistory.map((msg, i) => (
                  <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[85%] px-8 py-5 rounded-[32px] text-lg font-light leading-relaxed transition-all shadow-2xl ${msg.role === 'user' ? 'bg-indigo-600 text-white shadow-indigo-900/20' : 'bg-zinc-900/60 border border-zinc-800/60 text-zinc-300'}`}>
                      {msg.text}
                    </div>
                  </div>
                ))}
                {isLoading && (
                  <div className="flex justify-start">
                    <div className="bg-zinc-900/40 border border-zinc-800/40 px-8 py-5 rounded-[32px] flex items-center gap-3">
                      <div className="flex gap-1">
                        <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce"></div>
                        <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:-0.1s]"></div>
                        <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:-0.2s]"></div>
                      </div>
                      <span className="text-zinc-500 text-sm font-bold tracking-widest uppercase">The forest is responding...</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
          
          <div className="p-12 bg-gradient-to-t from-black via-black to-transparent">
            <div className="max-w-4xl mx-auto flex gap-6">
              <input 
                type="text" 
                placeholder="Whisper your inquiry..."
                className="flex-1 bg-zinc-900/60 border border-zinc-800/60 rounded-full px-10 py-6 text-xl outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all backdrop-blur-md placeholder:text-zinc-700"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleChat()}
              />
              <button 
                onClick={handleChat}
                disabled={!chatInput || isLoading}
                className="w-20 h-20 bg-indigo-600 rounded-full flex items-center justify-center hover:bg-indigo-500 disabled:opacity-50 transition-all shadow-2xl shadow-indigo-600/30 transform hover:scale-105"
              >
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
              </button>
            </div>
          </div>
        </div>

      </main>
    </div>
  );
};

export default App;
