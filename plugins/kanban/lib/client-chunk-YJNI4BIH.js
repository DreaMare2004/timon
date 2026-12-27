// src/forge-proposal-link.ts
var FORGE_PROPOSAL_PARAM = "forge-proposal";
var FORGE_PROJECT_PARAM = "forge-project";
var ID = /^[0-9a-f-]{36}$/i;
var SLUG = /^[a-z0-9][a-z0-9._-]*$/i;
function isProposalAddress(project, id) {
  return ID.test(id) && SLUG.test(project);
}
function openForgeProposal(project, id) {
  if (!isProposalAddress(project, id)) return;
  const url = new URL(window.location.href);
  url.searchParams.set(FORGE_PROPOSAL_PARAM, id);
  url.searchParams.set(FORGE_PROJECT_PARAM, project);
  window.history.pushState(null, "", `${url.pathname}${url.search}${url.hash}`);
}

export {
  FORGE_PROPOSAL_PARAM,
  FORGE_PROJECT_PARAM,
  isProposalAddress,
  openForgeProposal
};
