const PROFILES = {
  student: {
    label: 'Student Researcher',
    system: 'Explain concepts clearly, define jargon, highlight key takeaways for a student.',
    insightTitle: 'Key Concepts Explained',
  },
  academic: {
    label: 'Academic Researcher',
    system: 'Focus on research gaps, methodology comparison, open questions and future work.',
    insightTitle: 'Research Gaps Identified',
  },
  industry: {
    label: 'Industry Analyst',
    system: 'Focus on implementation feasibility, tooling, costs, risks and practical evidence.',
    insightTitle: 'Implementation Feasibility',
  },
};

function profileContext(profile) { return PROFILES[profile] || PROFILES.student; }

module.exports = { PROFILES, profileContext };
