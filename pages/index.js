import { useState, useMemo } from 'react';
import Image from 'next/image';
import { buildPrompt } from '../lib/presets';

const SIZES = [
  {label:'Square (1024×1024)', value:'1024x1024'},
  {label:'Portrait (1024×1536)', value:'1024x1536'},
  {label:'Landscape (1536×1024)', value:'1536x1024'},
];

const PRESETS = ['Vintage','Modern','Classic','Futuristic','Colourful'];

export default function Home(){
  const [showName, setShowName] = useState('A Night at the Theatre');
  const [keywords, setKeywords] = useState('ballet, jazz, tap, spotlight, stage curtains');
  const [theme, setTheme] = useState('theatre');
  const [preset, setPreset] = useState('Classic');
  const [size, setSize] = useState(SIZES[0].value);
  const [logo, setLogo] = useState(null);
  const [refImg, setRefImg] = useState(null);
  const [includeLogo, setIncludeLogo] = useState(false);
  const [loading, setLoading] = useState(false);
  const [images, setImages] = useState([]);
  const [log, setLog] = useState("");
  const [error, setError] = useState("");

  const prompt = useMemo(()=>buildPrompt({showName, keywords, theme, preset, includeLogo}),[showName,keywords,theme,preset,includeLogo]);

  function handleFile(setter){
    return (e)=>{
      const f = e.target.files?.[0];
      if(!f) return;
      setter(f);
    };
  }

  async function generate(){
    setLoading(true);
    setError("");
    setImages([]);
    const fd = new FormData();
    fd.append('prompt', prompt);
    fd.append('size', size);
    fd.append('mode', (refImg || includeLogo) ? 'edit' : 'generate');
    if(refImg) fd.append('reference', refImg);
    if(includeLogo && logo) fd.append('logo', logo);
    try{
      const res = await fetch('/api/generate',{ method:'POST', body: fd });
      const text = await res.text();
      setLog(text);
      let data;
      try{ data = JSON.parse(text) }catch(e){ /* not JSON, keep raw in log */ }
      if(!res.ok){
        setError(data?.error || 'Generation failed');
        setLoading(false);
        return;
      }
      const urls = data?.images || [];
      setImages(urls);
    }catch(err){
      setError(err?.message || 'Network error');
    }finally{
      setLoading(false);
    }
  }

  return (
    <div className="container">
      <h1>Dance Show Artwork Studio</h1>
      <p className="sub">Create poster, leaflet and social images from your show name, theme and style. Optional: add your logo and a reference image for style guidance. Outputs in common formats.</p>

      <div className="grid">
        <div className="card">
          <div className="row">
            <div style={{flex:1}}>
              <label>Show name</label>
              <input className="input" value={showName} onChange={e=>setShowName(e.target.value)} placeholder="e.g. Spring Spectacular" />
            </div>
            <div style={{width:220}}>
              <label>Style preset</label>
              <select className="input" value={preset} onChange={e=>setPreset(e.target.value)}>
                {PRESETS.map(p=>(<option key={p} value={p}>{p}</option>))}
              </select>
            </div>
          </div>

          <div className="row" style={{marginTop:12}}>
            <div style={{flex:1}}>
              <label>Keywords</label>
              <input className="input" value={keywords} onChange={e=>setKeywords(e.target.value)} placeholder="ballet, jazz, tap, spotlight..." />
            </div>
            <div style={{width:220}}>
              <label>Theme</label>
              <input className="input" value={theme} onChange={e=>setTheme(e.target.value)} placeholder="theatre, Broadway, neon..." />
            </div>
          </div>

          <div className="row" style={{marginTop:12}}>
            <div style={{width:240}}>
              <label>Output size</label>
              <select className="input" value={size} onChange={e=>setSize(e.target.value)}>
                {SIZES.map(s=>(<option key={s.value} value={s.value}>{s.label}</option>))}
              </select>
            </div>
            <div className="row" style={{gap:8}}>
              <input id="inclogo" type="checkbox" checked={includeLogo} onChange={e=>setIncludeLogo(e.target.checked)} />
              <label htmlFor="inclogo">Integrate logo into artwork (optional)</label>
            </div>
          </div>

          <div className="row" style={{marginTop:12}}>
            <div style={{flex:1}}>
              <label>Upload logo (PNG/JPG/JPEG/WEBP) – optional</label>
              <input className="input" type="file" accept=".png,.jpg,.jpeg,.webp" onChange={handleFile(setLogo)} />
            </div>
            <div style={{flex:1}}>
              <label>Reference image for style (PNG/JPG/JPEG/WEBP) – optional</label>
              <input className="input" type="file" accept=".png,.jpg,.jpeg,.webp" onChange={handleFile(setRefImg)} />
            </div>
          </div>

          <div className="row" style={{marginTop:16, justifyContent:'space-between'}}>
            <span className="badge">Accepted formats: PNG, JPG, JPEG, WEBP</span>
            <div className="row" style={{gap:10}}>
              <button onClick={generate} disabled={loading}>{loading? 'Generating…':'Generate artwork'}</button>
            </div>
          </div>
        </div>

        <div className="card">
          <label>Prompt preview</label>
          <textarea className="input" rows={6} value={prompt} readOnly />
          <div className="footer">
            <div><strong>Error log (please send to team@20.media):</strong></div>
            {error ? <div className="error-box" style={{margin:'8px 0'}}>{error}</div> : null}
            <pre className="debug" aria-label="debug">{log}</pre>
          </div>
        </div>
      </div>

      <div className="card" style={{marginTop:16}}>
        <div className="row" style={{justifyContent:'space-between', alignItems:'center'}}>
          <h3 style={{margin:0}}>Generated images</h3>
          <span className="badge">{images.length} result(s)</span>
        </div>
        <div className="output" style={{marginTop:12}}>
          {images.map((url,i)=>(
            <a key={i} href={url} target="_blank" rel="noreferrer">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} className="thumb" alt={`generated ${i+1}`} />
            </a>
          ))}
        </div>
      </div>
    </div>
  )
}
