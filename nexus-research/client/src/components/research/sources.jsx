import { useState } from 'react';
import { motion } from 'framer-motion';
import { Badge } from '../ui/kit';
import { trunc } from '../../utils/constants';
export function SourceCard({ paper, index }) {
  const [open, setOpen] = useState(false);
  return <motion.div initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{delay:Math.min(index*0.06,0.5)}} className="bg-surface-raised border border-surface-border rounded-lg p-4 hover:-translate-y-0.5 hover:shadow-elevated transition">
    <div className="text-sm font-semibold leading-snug" title={paper.title}>{trunc(paper.title,110)}</div>
    <div className="text-2xs text-ink-muted mt-1">{(paper.authors||[]).slice(0,3).join(', ')}{(paper.authors||[]).length>3?' et al.':''} · {paper.venue} {paper.year}</div>
    <p className="text-xs text-ink-muted mt-2">{open?paper.abstract:trunc(paper.abstract,180)} <button className="text-primary-400" onClick={()=>setOpen(!open)}>{open?'less':'more'}</button></p>
    <div className="mt-2 h-1.5 bg-surface-muted rounded-full"><div className="h-full rounded-full bg-primary-500" style={{width:`${paper.relevanceScore||0}%`}}/></div>
    <div className="flex gap-1.5 mt-2 flex-wrap items-center">
      <span className="text-[11px] px-2 py-0.5 rounded-full border border-rule text-muted">{paper.source}</span>
      <span className="text-[11px] px-2 py-0.5 rounded-full bg-accent-wash text-accent-text font-medium">{paper.relevanceScore}% relevant</span>
      {paper.doi && <span className="text-[11px] px-2 py-0.5 rounded-full border border-rule-strong text-body font-mono">DOI</span>}
      {paper.citationCount > 0 && <span className="text-[11px] px-2 py-0.5 rounded-full border border-rule text-muted">Cited {paper.citationCount}</span>}
    </div>
    <div className="flex gap-2 mt-3 text-xs">{paper.url && <a className="text-primary-400 hover:underline" href={paper.url} target="_blank" rel="noreferrer">Open source</a>}{paper.doi && <a className="text-primary-400 hover:underline" href={`https://doi.org/${paper.doi}`} target="_blank" rel="noreferrer">DOI</a>}</div>
  </motion.div>;
}
export function CitationTag({ n, paper }) {
  const [s,setS]=useState(false);
  return <span className="relative inline-block"><sup onMouseEnter={()=>setS(true)} onMouseLeave={()=>setS(false)} className="ml-0.5 px-1 rounded bg-primary-500/20 text-primary-300 text-2xs cursor-pointer">[{n}]</sup>{s && <span className="absolute z-20 bottom-full mb-1 left-0 w-64 bg-surface-overlay border border-surface-border rounded-lg p-3 text-xs shadow-elevated">{paper?.title}<br/><span className="text-ink-muted">{(paper?.authors||[]).slice(0,3).join(', ')} {paper?.year}</span></span>}</span>;
}
