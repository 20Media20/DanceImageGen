import formidable from 'formidable';
import fs from 'fs';
import sharp from 'sharp';

export const config = { api: { bodyParser: false } };

const ALLOWED_SIZES = new Set(['1024x1024','1024x1536','1536x1024','auto']);

function ok(res, payload){
  res.setHeader('Content-Type','application/json');
  res.status(200).send(JSON.stringify(payload,null,2));
}
function fail(res, code, payload){
  res.setHeader('Content-Type','application/json');
  res.status(code).send(JSON.stringify(payload,null,2));
}

async function toPngBuffer(file){
  const data = await fs.promises.readFile(file.filepath);
  const png = await sharp(data).png().toBuffer();
  return png;
}

export default async function handler(req, res){
  const at = new Date().toISOString();
  if(req.method !== 'POST'){
    return fail(res, 405, { route:'/api/generate', at, error:'Method not allowed' });
  }
  const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
  if(!OPENAI_API_KEY){
    return fail(res, 500, { route:'/api/generate', at, error:'Missing OPENAI_API_KEY on server' });
  }

  try{
    const form = formidable({ multiples: false, maxFileSize: 25 * 1024 * 1024 });
    const { fields, files } = await new Promise((resolve, reject)=>{
      form.parse(req, (err, fields, files)=>{
        if(err) reject(err); else resolve({fields, files});
      });
    });

    const prompt = String(fields.prompt || '').slice(0, 4000);
    let size = String(fields.size || '1024x1024');
    const mode = String(fields.mode || 'generate');

    if(!ALLOWED_SIZES.has(size)) size = '1024x1024';

    const hasRef = !!files.reference;
    const hasLogo = !!files.logo;

    let upstreamResp, upstreamJson;
    const headers = { 'Authorization': `Bearer ${OPENAI_API_KEY}` };

    if(mode === 'edit' && (hasRef || hasLogo)){
      const parts = [];
      const boundary = '----formdata' + Math.random().toString(36).slice(2);
      function pushField(name, value){
        parts.push(`--${boundary}\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${value}\r\n`);
      }
      function pushFile(name, filename, mime, buffer){
        parts.push(`--${boundary}\r\nContent-Disposition: form-data; name="${name}"; filename="${filename}"\r\nContent-Type: ${mime}\r\n\r\n`);
        parts.push(buffer);
        parts.push('\r\n');
      }

      pushField('model','gpt-image-1');
      pushField('size', size);
      pushField('prompt', prompt + ' Use the provided images strictly as style/material references. Do not paste them directly; reinterpret and integrate their essence.');

      if(hasRef){
        const buf = await toPngBuffer(files.reference);
        pushFile('image[]', 'reference.png', 'image/png', buf);
      }
      if(hasLogo){
        const buf = await toPngBuffer(files.logo);
        pushFile('image[]', 'logo.png', 'image/png', buf);
      }

      parts.push(`--${boundary}--`);
      const body = Buffer.concat(parts.map(p=>Buffer.isBuffer(p)?p:Buffer.from(p)));

      upstreamResp = await fetch('https://api.openai.com/v1/images/edits', {
        method:'POST',
        headers: { ...headers, 'Content-Type': `multipart/form-data; boundary=${boundary}` },
        body
      });
      upstreamJson = await upstreamResp.json();
    } else {
      upstreamResp = await fetch('https://api.openai.com/v1/images/generations', {
        method:'POST',
        headers: { ...headers, 'Content-Type':'application/json' },
        body: JSON.stringify({
          model: 'gpt-image-1',
          prompt,
          size
        })
      });
      upstreamJson = await upstreamResp.json();
    }

    if(!upstreamResp.ok){
      return fail(res, upstreamResp.status, {
        route:'/api/generate',
        at,
        error: 'OpenAI API error',
        upstream: upstreamJson
      });
    }

    const urls = (upstreamJson?.data || []).map(d => d.url).filter(Boolean);
    return ok(res, { route:'/api/generate', at, images: urls, used:{ size, mode, hasRef, hasLogo } });

  }catch(err){
    return fail(res, 500, {
      route:'/api/generate',
      at,
      error: err?.message || 'Server error',
      stack: process.env.NODE_ENV === 'production' ? undefined : String(err?.stack)
    });
  }
}
