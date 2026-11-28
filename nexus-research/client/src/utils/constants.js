export const PROFILES = [{ id:'student', label:'Student', hint:'Concept explanations' },{ id:'academic', label:'Academic', hint:'Gaps + methods' },{ id:'industry', label:'Industry', hint:'Feasibility' }];
export const EXAMPLES = ['Federated learning for medical imaging privacy','Retrieval-augmented generation hallucination mitigation','Graph neural networks for drug discovery','Diffusion models for low-resource vision tasks'];
export function trunc(s, n=120) { return s && s.length > n ? s.slice(0,n)+'…' : s || ''; }
