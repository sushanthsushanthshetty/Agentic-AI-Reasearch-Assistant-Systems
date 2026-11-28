import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Brain,
  Database,
  ShieldCheck,
  FileDown,
  ArrowRight,
  Check,
  ChevronDown,
  Compass,
  FileText,
  Search,
} from 'lucide-react';
import { LogoMark } from '../components/layout/shell';
import { StatusPill } from '../components/ui/StatusPill';
import { ResearchBrief } from '../components/ui/ResearchBrief';
import { LedgerRow } from '../components/ui/LedgerRow';
import { NetworkGraph } from '../components/motion/NetworkGraph';

export default function LandingPage() {
  // Live Demo typing & pipeline state
  const demoQuery = 'Mechanisms of immune escape in solid tumors';
  const [typedText, setTypedText] = useState('');
  const [activeStep, setActiveStep] = useState(0);
  const [openFaq, setOpenFaq] = useState(null);

  // Stage-driven Hero Network Graph
  const heroNodes = [
    {
      id: 'node-1',
      label: 'Query',
      status: activeStep === 0 ? 'active' : 'verified',
    },
    {
      id: 'node-2',
      label: 'arXiv & Scholar',
      status:
        activeStep === 0
          ? 'pending'
          : activeStep === 1
          ? 'pending'
          : activeStep === 2
          ? 'active'
          : 'verified',
    },
    {
      id: 'node-3',
      label: 'Crossref',
      status:
        activeStep === 0
          ? 'pending'
          : activeStep === 1
          ? 'pending'
          : activeStep === 2
          ? 'active'
          : 'verified',
    },
    {
      id: 'node-4',
      label: 'Citation audit',
      status:
        activeStep < 3
          ? 'pending'
          : activeStep === 3
          ? 'active'
          : 'verified',
    },
    {
      id: 'node-5',
      label: 'Grounded synthesis',
      status:
        activeStep < 4
          ? 'pending'
          : activeStep === 4
          ? 'active'
          : 'verified',
    },
  ];

  const heroEdges = [
    { from: 'node-1', to: 'node-2', active: activeStep === 1 },
    { from: 'node-1', to: 'node-3', active: activeStep === 1 },
    { from: 'node-2', to: 'node-4', active: activeStep === 3 },
    { from: 'node-3', to: 'node-4', active: activeStep === 3 },
    { from: 'node-4', to: 'node-5', active: activeStep === 4 },
  ];

  // Check prefers-reduced-motion
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    if (prefersReduced) {
      setTypedText(demoQuery);
      setActiveStep(5);
      return;
    }

    let isMounted = true;
    let charIdx = 0;
    let stepTimer = null;

    // Typewriter loop
    const typeInterval = setInterval(() => {
      if (!isMounted) return;
      if (charIdx <= demoQuery.length) {
        setTypedText(demoQuery.slice(0, charIdx));
        charIdx++;
      } else {
        clearInterval(typeInterval);
        // Advance pipeline steps
        let currentS = 0;
        stepTimer = setInterval(() => {
          if (!isMounted) return;
          if (currentS <= 5) {
            setActiveStep(currentS);
            currentS++;
          } else {
            clearInterval(stepTimer);
            // Reset after 4s pause
            setTimeout(() => {
              if (!isMounted) return;
              charIdx = 0;
              setActiveStep(0);
            }, 4000);
          }
        }, 800);
      }
    }, 45);

    return () => {
      isMounted = false;
      clearInterval(typeInterval);
      if (stepTimer) clearInterval(stepTimer);
    };
  }, [prefersReduced]);

  const pipelineSteps = [
    'Query interpreted',
    'Planning subtasks',
    'Retrieving sources',
    'Extracting knowledge',
    'Verifying citations',
    'Done',
  ];

  const sampleBrief = {
    summary:
      'Tumor cells evade T-cell mediated cytotoxicity through multiple coordinated pathways, predominantly the upregulation of immune checkpoint ligands (PD-L1) and downregulation of human leukocyte antigen class I (HLA-I) expression [1]. Recent spatial profiling reveals that localized metabolic hypoxia inside the tumor microenvironment accelerates T-cell exhaustion independently of checkpoint blockade [2].',
    gapAnalysis:
      'Current clinical studies predominantly assess systemic checkpoint markers in blood rather than localized tumor-infiltrating lymphocyte density [3].',
    methodologyComparison:
      'Single-cell RNA sequencing versus multiplex spatial immunohistochemistry: scRNA-seq captures broad phenotypic diversity, whereas spatial IHC maintains critical tumor-stromal border architecture.',
    profileInsight:
      'High-yield research direction: Investigate dual checkpoint-metabolic inhibitors that simultaneously reverse extracellular acidosis and reactivate cytotoxic T-cells.',
  };

  const sampleCitations = [
    {
      index: 1,
      title: 'Loss of HLA class I expression in resistant solid lesions',
      doi: '10.1038/nature12373',
      verified: true,
    },
    {
      index: 2,
      title: 'Metabolic reprogramming and T-cell exhaustion mechanisms',
      doi: '10.1016/j.cell.2021.04.015',
      verified: true,
    },
    {
      index: 3,
      title: 'Spatial architecture of checkpoint ligands in tissue biopsies',
      doi: '10.1126/science.abg1234',
      verified: false,
    },
  ];

  const faqs = [
    {
      q: 'Which academic literature sources does Nexus query?',
      a: 'Nexus connects concurrently to arXiv, Semantic Scholar, Crossref, and OpenAlex. It retrieves peer-reviewed journal papers and preprints, deduplicating records by DOI and title.',
    },
    {
      q: 'How does citation verification work?',
      a: 'Every cited work is resolved against the Crossref API to confirm publication existence, matching authors, and venue. Retraction indices in OpenAlex are scanned automatically to flag compromised literature.',
    },
    {
      q: 'Is Nexus Research free to use for academics?',
      a: 'Yes. External literature retrieval relies on free public academic APIs (arXiv, Crossref, Semantic Scholar, OpenAlex). No API keys are required for literature retrieval or simulated syntheses.',
    },
    {
      q: 'What is simulated data mode?',
      a: 'When an external LLM provider API key is not configured, Nexus runs in mock-agent mode. Syntheses and steps are simulated from verified bibliographic fixtures, and every simulated record is prominently labeled with a teal badge.',
    },
  ];

  return (
    <div className="min-h-screen bg-paper p-3 md:p-6 lg:p-8 flex flex-col justify-center items-center">
      {/* Main Single Rounded Frame */}
      <div className="w-full max-w-[1380px] bg-surface rounded-frame border-[1.5px] border-ink overflow-hidden relative z-10 flex flex-col shadow-sm">
        {/* Header */}
        <header className="flex items-center justify-between px-6 py-5 border-b border-rule">
          <Link to="/" className="flex items-center gap-2.5 font-display font-medium text-lg text-ink tracking-tight">
            <LogoMark className="w-5 h-5 text-accent-text" />
            <span>Nexus Research</span>
          </Link>
          <nav className="flex items-center gap-5 text-sm">
            <a href="#features" className="text-muted hover:text-ink transition hidden sm:inline-block">Features</a>
            <a href="#how" className="text-muted hover:text-ink transition hidden sm:inline-block">How it works</a>
            <a href="#integrity" className="text-muted hover:text-ink transition hidden sm:inline-block">Integrity</a>
            <Link to="/auth" className="text-body hover:text-ink transition font-medium">Sign in</Link>
            <Link
              to="/auth"
              className="rounded-pill bg-accent px-5 py-2.5 text-sm font-semibold text-accent-on hover:bg-accent-text transition flex items-center"
            >
              Start research <ArrowRight size={15} className="ml-1.5" />
            </Link>
          </nav>
        </header>

        {/* 1. Hero Section with Live Demo Panel */}
        <div className="p-6 md:p-12 lg:p-16 border-b border-rule">
          <div className="grid lg:grid-cols-12 gap-10 items-center">
            {/* Left Column */}
            <div className="lg:col-span-7 max-w-xl">
              <motion.h1
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="font-display font-medium text-4xl sm:text-5xl lg:text-6xl leading-[1.1] tracking-tight text-ink"
              >
                Research without <span className="text-accent-text">limits.</span>
              </motion.h1>
              <p className="text-body text-base md:text-lg mt-5 leading-relaxed">
                Ask any research question in plain language. Nexus plans subtasks, retrieves literature from arXiv, Semantic Scholar, and Crossref, and synthesizes cited research tailored to your role.
              </p>
              <div className="flex flex-wrap gap-3 mt-8">
                <Link
                  to="/auth"
                  className="rounded-pill bg-accent px-6 py-3.5 text-sm font-semibold text-accent-on hover:bg-accent-text transition flex items-center gap-2 shadow-sm"
                >
                  Start research <ArrowRight size={16} />
                </Link>
                <Link
                  to="/research"
                  className="rounded-pill border border-rule-strong px-6 py-3.5 text-sm font-semibold text-ink bg-transparent hover:bg-wash transition"
                >
                  View live workspace
                </Link>
              </div>
            </div>

            {/* Right Column: Live Demo Card */}
            <div className="lg:col-span-5">
              <div className="bg-paper border border-rule rounded-card p-5 shadow-sm">
                <div className="flex items-center justify-between pb-3 border-b border-rule mb-3">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-rule-strong" />
                    <span className="w-2.5 h-2.5 rounded-full bg-rule-strong" />
                    <span className="w-2.5 h-2.5 rounded-full bg-rule-strong" />
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusPill status="simulated" label="Simulated" />
                    <span className="text-[11px] font-mono text-muted">pipeline.run</span>
                  </div>
                </div>

                {/* Simulated Input Query Box */}
                <div className="bg-surface border border-rule rounded-input p-3 mb-3">
                  <div className="text-[11px] text-muted font-medium mb-1 flex items-center justify-between">
                    <span>Research question</span>
                    <span className="w-1.5 h-1.5 rounded-full bg-accent animate-ping" />
                  </div>
                  <div className="text-sm font-medium text-ink min-h-[42px] leading-snug">
                    {typedText}
                    <span className="inline-block w-1.5 h-3.5 bg-accent ml-0.5 align-middle animate-pulse" />
                  </div>
                </div>

                {/* Hero Network Graph Visualization */}
                <div className="bg-surface border border-rule rounded-card p-2 mb-3 flex items-center justify-center overflow-hidden">
                  <NetworkGraph
                    nodes={heroNodes}
                    edges={heroEdges}
                    variant="hero"
                    playing={true}
                  />
                </div>

                {/* Pipeline Step Progress Rail */}
                <div className="space-y-2 bg-surface border border-rule rounded-card p-3.5">
                  <div className="text-[11px] font-semibold text-muted mb-2">
                    Execution rail
                  </div>
                  {pipelineSteps.map((step, idx) => {
                    const isDone = activeStep >= idx + 1;
                    const isCurrent = activeStep === idx;
                    return (
                      <div
                        key={step}
                        className={`flex items-center justify-between py-1 px-2 rounded text-xs transition-colors duration-200 ${
                          isDone
                            ? 'text-body font-medium'
                            : isCurrent
                            ? 'text-accent-text font-semibold bg-accent-wash/60'
                            : 'text-muted/60'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] shrink-0 ${
                              isDone
                                ? 'bg-success text-success-on'
                                : isCurrent
                                ? 'border-2 border-accent bg-surface text-accent'
                                : 'border border-rule-strong bg-transparent text-muted'
                            }`}
                          >
                            {isDone ? <Check size={10} strokeWidth={3} /> : idx + 1}
                          </span>
                          <span>{step}</span>
                        </div>
                        {isDone && <span className="text-[11px] text-success-text">verified</span>}
                        {isCurrent && <span className="text-[11px] text-accent-text animate-pulse">active</span>}
                      </div>
                    );
                  })}
                </div>

                <div className="text-[11px] text-muted text-center mt-3">
                  Example run, simulated data
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 2. Source Strip */}
        <div className="px-6 py-4 border-b border-rule bg-wash/50 flex flex-wrap items-center justify-center sm:justify-start gap-4 md:gap-8 text-xs text-muted">
          <span className="font-semibold text-body">Searches:</span>
          <span className="font-medium hover:text-ink transition cursor-default">arXiv.org</span>
          <span className="text-rule-strong">/</span>
          <span className="font-medium hover:text-ink transition cursor-default">Semantic Scholar</span>
          <span className="text-rule-strong">/</span>
          <span className="font-medium hover:text-ink transition cursor-default">Crossref Works</span>
          <span className="text-rule-strong">/</span>
          <span className="font-medium hover:text-ink transition cursor-default">OpenAlex</span>
        </div>

        {/* 3. How It Works (Four Numbered Columns) */}
        <section id="how" className="p-6 md:p-12 lg:p-16 border-b border-rule">
          <div className="max-w-2xl mb-8">
            <span className="text-xs font-semibold text-accent-text block mb-1">
              Workflow
            </span>
            <h2 className="font-display font-medium text-2xl md:text-3xl text-ink tracking-tight">
              From inquiry to verified synthesis
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                num: '01',
                title: 'Plan',
                desc: 'LLM decomposes high-level questions into searchable subtasks and targeted search queries.',
                icon: Brain,
              },
              {
                num: '02',
                title: 'Retrieve',
                desc: 'Multi-source queries pull preprints and peer-reviewed papers with deduplication by DOI.',
                icon: Database,
              },
              {
                num: '03',
                title: 'Verify',
                desc: 'Every cited DOI resolves directly against Crossref registries and OpenAlex retraction data.',
                icon: ShieldCheck,
                link: '/integrity',
              },
              {
                num: '04',
                title: 'Synthesize',
                desc: 'Extracted methodologies, gap analyses, and grounded citations tailored to student, academic, or industry roles.',
                icon: FileText,
              },
            ].map((col) => {
              const Icon = col.icon;
              return (
                <div key={col.num} className="p-5 bg-surface border border-rule rounded-card flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="w-9 h-9 rounded-full bg-accent-wash flex items-center justify-center text-accent">
                        <Icon size={18} strokeWidth={1.8} />
                      </div>
                      <span className="font-mono text-xs font-semibold text-muted">{col.num}</span>
                    </div>
                    <h3 className="font-display font-medium text-lg text-ink mb-1.5">{col.title}</h3>
                    <p className="text-xs text-muted leading-relaxed">{col.desc}</p>
                  </div>
                  {col.link && (
                    <Link
                      to={col.link}
                      className="mt-4 text-xs font-medium text-accent-text hover:underline inline-flex items-center gap-1"
                    >
                      Visit Integrity Hub <ArrowRight size={13} />
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* 4. Bento Feature Grid */}
        <section id="features" className="p-6 md:p-12 lg:p-16 border-b border-rule bg-wash/20">
          <div className="max-w-2xl mb-8">
            <span className="text-xs font-semibold text-accent-text block mb-1">
              Architecture
            </span>
            <h2 className="font-display font-medium text-2xl md:text-3xl text-ink tracking-tight">
              Engineered for academic precision
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-5">
            {/* Tall Card: Research Integrity with Mock DOI Result Ledger */}
            <div className="md:row-span-2 bg-surface border border-rule rounded-card p-6 flex flex-col justify-between">
              <div>
                <div className="w-9 h-9 rounded-full bg-accent-wash flex items-center justify-center text-accent mb-4">
                  <ShieldCheck size={20} strokeWidth={1.8} />
                </div>
                <h3 className="font-display font-medium text-xl text-ink mb-2">Research integrity</h3>
                <p className="text-xs text-muted leading-relaxed mb-5">
                  Automated DOI validation and retraction cross-referencing prevents hallucinated citations before output reaches your desk.
                </p>

                {/* Mock DOI result ledger inside */}
                <div className="border border-rule rounded-card overflow-hidden bg-paper divide-y divide-rule text-xs">
                  <div className="p-2.5 bg-wash/80 font-medium text-[11px] text-muted flex justify-between">
                    <span>Registry check</span>
                    <span>Status</span>
                  </div>
                  <div className="p-2.5 flex items-center justify-between">
                    <div>
                      <div className="font-medium text-ink truncate max-w-[160px]">Deep residual learning</div>
                      <div className="text-[10px] text-muted font-mono">10.1109/CVPR.2016.90</div>
                    </div>
                    <StatusPill status="verified" label="Verified" />
                  </div>
                  <div className="p-2.5 flex items-center justify-between">
                    <div>
                      <div className="font-medium text-ink truncate max-w-[160px]">Preprint draft sample</div>
                      <div className="text-[10px] text-muted font-mono">arXiv:2401.09912</div>
                    </div>
                    <StatusPill status="unknown" label="Unknown" />
                  </div>
                  <div className="p-2.5 flex items-center justify-between">
                    <div>
                      <div className="font-medium text-ink truncate max-w-[160px] line-through">Compromised paper</div>
                      <div className="text-[10px] text-muted font-mono">10.1038/s41586-retracted</div>
                    </div>
                    <StatusPill status="retracted" label="Retracted" />
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-rule text-[11px] text-muted">
                Direct integration with Crossref and OpenAlex indices.
              </div>
            </div>

            {/* Short Card 1: Agentic Planning */}
            <div className="bg-surface border border-rule rounded-card p-6 flex flex-col justify-between">
              <div>
                <div className="w-9 h-9 rounded-full bg-accent-wash flex items-center justify-center text-accent mb-4">
                  <Brain size={20} strokeWidth={1.8} />
                </div>
                <h3 className="font-display font-medium text-lg text-ink mb-2">Agentic planning</h3>
                <p className="text-xs text-muted leading-relaxed">
                  Queries are split into structured tasks: terminology extraction, database searches, and synthesis passes.
                </p>
              </div>
            </div>

            {/* Short Card 2: Multi-Source Retrieval */}
            <div className="bg-surface border border-rule rounded-card p-6 flex flex-col justify-between">
              <div>
                <div className="w-9 h-9 rounded-full bg-accent-wash flex items-center justify-center text-accent mb-4">
                  <Database size={20} strokeWidth={1.8} />
                </div>
                <h3 className="font-display font-medium text-lg text-ink mb-2">Multi-source retrieval</h3>
                <p className="text-xs text-muted leading-relaxed">
                  Concurrently federates queries across arXiv and Semantic Scholar with TF-IDF keyword relevance scoring.
                </p>
              </div>
            </div>

            {/* Wide/Short Card 3: Export Formats */}
            <div className="md:col-span-2 bg-surface border border-rule rounded-card p-6 flex flex-col justify-between">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="w-9 h-9 rounded-full bg-accent-wash flex items-center justify-center text-accent mb-4">
                    <FileDown size={20} strokeWidth={1.8} />
                  </div>
                  <h3 className="font-display font-medium text-lg text-ink mb-1.5">Export to Markdown and BibTeX</h3>
                  <p className="text-xs text-muted leading-relaxed max-w-md">
                    Download full research briefs in standard GitHub-flavored Markdown or export curated bibliography records for Mendeley, Zotero, or Overleaf.
                  </p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <span className="px-3 py-1.5 rounded border border-rule text-xs font-mono bg-paper text-body">
                    .bib
                  </span>
                  <span className="px-3 py-1.5 rounded border border-rule text-xs font-mono bg-paper text-body">
                    .md
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5. Integrity Explainer Block */}
        <section id="integrity" className="p-6 md:p-12 lg:p-16 border-b border-rule">
          <div className="grid lg:grid-cols-2 gap-10 items-center">
            <div>
              <span className="text-xs font-semibold text-accent-text block mb-1">
                Zero hallucinations
              </span>
              <h2 className="font-display font-medium text-3xl md:text-4xl text-ink tracking-tight leading-tight">
                Every citation is checked before you see it.
              </h2>
              <p className="text-muted text-sm mt-3 leading-relaxed">
                Generative models often fabricate plausible titles and fake DOIs. Nexus runs an active verification pipeline that cross-checks registries before surfacing claims.
              </p>

              <div className="space-y-3.5 mt-6">
                {[
                  { title: 'DOI resolves', desc: 'Direct HTTP resolution against Crossref schema.' },
                  { title: 'Metadata matches', desc: 'Author names, publication year, and container titles are matched.' },
                  { title: 'Retraction status', desc: 'Active scanning of OpenAlex retraction records.' },
                ].map((b) => (
                  <div key={b.title} className="flex items-start gap-3">
                    <span className="p-1 rounded-full bg-success-wash text-success-text shrink-0 mt-0.5">
                      <Check size={13} strokeWidth={2.5} />
                    </span>
                    <div>
                      <div className="text-sm font-semibold text-ink">{b.title}</div>
                      <div className="text-xs text-muted">{b.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Mock Citation Ledger */}
            <div className="bg-surface border border-rule rounded-card overflow-hidden shadow-sm">
              <div className="px-4 py-3 border-b border-rule bg-wash/60 font-semibold text-xs text-ink">
                Citation verification ledger
              </div>
              <div className="divide-y divide-rule">
                <LedgerRow
                  index="[1]"
                  title="Deep Residual Learning for Image Recognition"
                  meta="He et al. · CVPR 2016 · doi: 10.1109/CVPR.2016.90"
                  status={<StatusPill status="verified" label="Verified" />}
                />
                <LedgerRow
                  index="[2]"
                  title="Attention Is All You Need (Preprint review)"
                  meta="Vaswani et al. · arXiv 2017 · doi: 10.48550/arXiv.1706.03762"
                  status={<StatusPill status="unknown" label="Unknown" />}
                />
                <LedgerRow
                  index="[3]"
                  title="Fabricated Mechanisms in Solid State Evasion"
                  meta="Smith et al. · Retracted from Journal of Science · doi: 10.1016/retracted.2021"
                  status={<StatusPill status="retracted" label="Retracted" />}
                />
              </div>
            </div>
          </div>
        </section>

        {/* 6. Example Brief Block */}
        <section className="p-6 md:p-12 lg:p-16 border-b border-rule bg-wash/30">
          <div className="max-w-2xl mb-6">
            <span className="text-xs font-semibold text-accent-text block mb-1">
              Sample output
            </span>
            <h2 className="font-display font-medium text-2xl md:text-3xl text-ink tracking-tight">
              Structured research brief
            </h2>
            <p className="text-xs text-muted mt-1">
              Below is a generated synthesis demonstrating grounded summaries, citations, and simulated data indicators.
            </p>
          </div>

          <div className="max-w-4xl mx-auto">
            <ResearchBrief
              synthesis={sampleBrief}
              citations={sampleCitations}
              isMock={true}
            />
          </div>
        </section>

        {/* 7. FAQ (Accordion) */}
        <section className="p-6 md:p-12 lg:p-16 border-b border-rule">
          <div className="max-w-2xl mx-auto">
            <div className="text-center mb-8">
              <h2 className="font-display font-medium text-2xl md:text-3xl text-ink tracking-tight">
                Frequently asked questions
              </h2>
              <p className="text-xs text-muted mt-1">
                Everything you need to know about Nexus literature workflows.
              </p>
            </div>

            <div className="divide-y divide-rule border-y border-rule">
              {faqs.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={faq.q} className="py-4">
                    <button
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full flex items-center justify-between text-left text-sm font-medium text-ink hover:text-accent-text transition"
                    >
                      <span>{faq.q}</span>
                      <ChevronDown
                        size={16}
                        className={`text-accent transition-transform duration-200 shrink-0 ml-3 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="mt-2 text-xs text-muted leading-relaxed pr-6">
                        {faq.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 8. Final Call to Action */}
        <div className="p-8 md:p-16 text-center bg-accent-wash/60 border-b border-rule">
          <h2 className="font-display font-medium text-3xl md:text-4xl text-ink tracking-tight">
            Start with one question.
          </h2>
          <p className="text-sm text-body mt-2 max-w-md mx-auto">
            Accelerate your academic literature reviews with grounded citations and transparent methodology analysis.
          </p>
          <div className="mt-6 flex justify-center">
            <Link
              to="/auth"
              className="rounded-pill bg-accent px-7 py-3 text-sm font-semibold text-accent-on hover:bg-accent-text transition flex items-center gap-2 shadow-sm"
            >
              Start research now <ArrowRight size={16} />
            </Link>
          </div>
        </div>

        {/* 9. Footer */}
        <footer className="p-6 md:p-8 bg-surface flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted">
          <div className="flex items-center gap-4">
            <Link to="/" className="font-display font-semibold text-ink">Nexus Research</Link>
            <span>·</span>
            <Link to="/auth" className="hover:text-ink transition">Sign in</Link>
            <span>·</span>
            <Link to="/research" className="hover:text-ink transition">Workspace</Link>
            <span>·</span>
            <Link to="/integrity" className="hover:text-ink transition">Integrity</Link>
          </div>
          <div>Simulated data is labeled wherever it appears.</div>
        </footer>
      </div>
    </div>
  );
}
