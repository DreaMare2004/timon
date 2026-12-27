/**
 * The workflows of the caller: their drafts, versions, runs, proposals and
 * triggers. Each route reads through what its viewer may see.
 */
import { randomUUID } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import type { Request, Router } from 'express';
import type { WorkflowRow, WorkflowRunNodeRow } from '../../../orchestrator/src/system-api/workflows.js';
import { timon } from './timon.js';

type WorkflowNodes = Array<{ id: string; type: string; config: Record<string, unknown> }>;
/** Mission, plugin and system tokens: none of them is a person at a screen. */
function callerIsAgent(req: Request): boolean { return req.auth?.kind === 'api-token'; }
/** What the caller may see of the workflows. */
const visibleTo = (req: Request) => timon.workflows.visibleTo(timon.identity.viewerFromRequest(req));
/** A stored draft or version that no longer parses holds no script a caller could keep. */
function storedNodes(raw: string | undefined): WorkflowNodes {
 try { const parsed = JSON.parse(raw ?? '{}') as { nodes?: unknown }; return Array.isArray(parsed.nodes) ? parsed.nodes.filter((node): node is WorkflowNodes[number] => !!node && typeof node === 'object' && typeof (node as { id?: unknown }).id === 'string' && typeof (node as { type?: unknown }).type === 'string').map((node) => ({ ...node, config: node.config ?? {} })) : []; } catch { return []; }
}
function publishedNodes(wf: WorkflowRow): WorkflowNodes {
 return wf.published_version ? storedNodes(timon.workflows.store.getWorkflowVersion(wf.id, wf.published_version)?.definition) : [];
}
/**
 * A script runs a program on the host: an agent never adds or changes one,
 * nor publishes or runs one a person has not published (TODO #685, the rule
 * of a trigger's script action). A script node kept as it was passes.
 */
class ScriptAuthorRefused extends Error {
 constructor(readonly nodes: string) { super(`${timon.workflows.SCRIPT_NODE_AGENT_REFUSAL} (${nodes})`); }
}
/** The nodes travel apart so the translated sentence can name them. */
function scriptAuthorRefusal(e: ScriptAuthorRefused) {
 return timon.kit.apiError('workflow_script_by_agent', e.message, { nodes: e.nodes });
}
function refuseAgentScripts(req: Request, next: WorkflowNodes, previous: WorkflowNodes): void {
 if (!callerIsAgent(req)) return;
 const changed = timon.workflows.changedScriptNodes(next, previous);
 if (changed.length) throw new ScriptAuthorRefused(changed.join(', '));
}
/**
 * A person's save approves only the script nodes they added or changed: a
 * node kept as it was keeps its approval, or stays without one. Saving the
 * rest of the draft (a label, a position) vouches for no file rewritten since.
 */
function pinTouchedScripts(workflow: WorkflowRow, nodes: WorkflowNodes, touched: ReadonlySet<string>): void {
 timon.workflows.pinWorkflowScripts(workflow, { loose: nodes.filter((node) => touched.has(node.id)), keep: [...nodes.filter((node) => !touched.has(node.id)), ...publishedNodes(workflow)] });
}
function workflowError(res: { status: (code: number) => { json: (body: unknown) => void } }, e: unknown): void {
 if (e instanceof ScriptAuthorRefused) { res.status(403).json(scriptAuthorRefusal(e)); return; }
 res.status(400).json(timon.workflows.describeWorkflowError(e));
}
/** An assigned agent must exist: the pilot is woken for every run and chat. */
function assignedAgent(value: unknown, required: boolean): string | undefined {
 if (value === undefined || value === null) { if (required) throw new Error('agent_name required'); return undefined; }
 if (typeof value !== 'string' || !value.trim()) throw new Error('agent_name required');
 if (!timon.agents.exists(value)) throw new Error(`agent ${value} not found`);
 return value;
}
/** Spans the run view gets at most, payloads left out: a run of a few thousand
 *  tool calls answered several megabytes at every refresh (TODO #547). */
export const RUN_SPANS_DEFAULT=2000;
export const RUN_SPANS_MAX=5000;
function runSpans(runId:string,raw:unknown):{spans:unknown[];spans_total:number;spans_truncated:boolean}{
 const asked=Number(raw);
 const limit=Number.isInteger(asked)&&asked>0?Math.min(asked,RUN_SPANS_MAX):RUN_SPANS_DEFAULT;
 const page=timon.workflows.store.listSpanSummariesByRun(runId,limit);
 return {spans:page.spans,spans_total:page.total,spans_truncated:page.truncated};
}
export function registerRoutes(app:Router):void{
 // The gallery paints each card with its last run: one query per workflow is
 // cheap here (a handful of rows), and it spares the client N round trips.
 app.get('/api/workflows',(req,res)=>{const scope=visibleTo(req);res.json({workflows:scope.listWorkflows().map((workflow)=>{const runs=scope.listWorkflowRuns(workflow.id);const last=runs[0];return {...workflow,run_count:runs.length,last_run:last?{id:last.id,status:last.status,started_at:last.started_at,ended_at:last.ended_at}:null};})});});
 // Recent runs across every visible workflow, newest first (cockpit widget).
 app.get('/api/workflows/runs',(req,res)=>{const scope=visibleTo(req);const limit=Math.min(100,Math.max(1,Number(req.query.limit)||20));const names=new Map(scope.listWorkflows().map((workflow)=>[workflow.id,{slug:workflow.slug,name:workflow.name}]));const runs=[...names.keys()].flatMap((id)=>scope.listWorkflowRuns(id)).sort((a,b)=>b.started_at-a.started_at).slice(0,limit).map((run)=>({...run,context:undefined,workflow:names.get(run.workflow_id)??null}));res.json({runs});});
 app.post('/api/workflows/import/pipeline/:id',(req,res)=>{if(callerIsAgent(req)){res.status(403).json(timon.kit.apiError('workflow_pipeline_import_by_agent',`${timon.workflows.SCRIPT_NODE_AGENT_REFUSAL} (a pipeline imports as a script node)`));return;}try{const body=req.body as {agent_name?:unknown};const workflow=timon.workflows.importPipeline(req.params.id,timon.identity.viewerFromRequest(req)?.id??null,assignedAgent(body?.agent_name,false),timon.identity.viewerFromRequest(req));timon.workflows.pinWorkflowScripts(workflow,{loose:storedNodes(workflow.draft)});res.status(201).json({workflow});}catch(e){res.status(400).json(timon.kit.apiError('workflow_import_failed', (e as Error).message, { detail: (e as Error).message }));}});
 app.post('/api/workflows/import/agent/:name',(req,res)=>{try{res.status(201).json({workflow:timon.workflows.importAgent(req.params.name,timon.identity.viewerFromRequest(req)?.id??null)});}catch(e){res.status(400).json(timon.kit.apiError('workflow_import_failed', (e as Error).message, { detail: (e as Error).message }));}});
 app.post('/api/workflows/import/routine/:id',(req,res)=>{try{res.status(201).json({workflow:timon.workflows.convertRoutine(req.params.id,timon.identity.viewerFromRequest(req)?.id??null)});}catch(e){res.status(400).json(timon.kit.apiError('workflow_import_failed', (e as Error).message, { detail: (e as Error).message }));}});
 app.post('/api/workflows/:id/proposals',(req,res)=>{try{const missionId=req.auth?.missionId;if(!missionId){res.status(401).json(timon.kit.apiError('mission_token_required','mission token required'));return;}const card=timon.workflows.splitCardMessage(req.body);if(!card.ok){res.status(400).json(timon.kit.apiError('workflow_proposal_refused',card.defect,{detail:card.defect}));return;}const body=card.rest;res.status(201).json({proposal:timon.workflows.proposeWorkflow(req.params.id,missionId,body.definition,body.rationale,card.message)});}catch(e){const msg=(e as Error).message;res.status(msg.includes('not found')?404:400).json(timon.kit.apiError('workflow_proposal_refused',msg,{detail:msg}));}});
 app.get('/api/workflows/:id/proposals',(req,res)=>{const workflow=visibleTo(req).getWorkflow(req.params.id);if(!workflow){res.status(404).json(timon.kit.apiError('not_found', 'not found'));return;}res.json({proposals:timon.workflows.listWorkflowProposals(workflow.id)});});
 app.post('/api/workflows/:id/proposals/:pid/accept',(req,res)=>{const wf=visibleTo(req).getWorkflow(req.params.id);if(!wf){res.status(404).json(timon.kit.apiError('not_found', 'not found'));return;}try{let touched=new Set<string>();const workflow=timon.workflows.acceptWorkflowProposal(wf.id,req.params.pid,(definition,current)=>{const before=storedNodes(current.draft);refuseAgentScripts(req,definition.nodes,before);touched=new Set(timon.workflows.changedScriptNodes(definition.nodes,before));});if(!callerIsAgent(req))pinTouchedScripts(workflow,storedNodes(workflow.draft),touched);res.json({workflow});}catch(e){if(e instanceof ScriptAuthorRefused){res.status(403).json(scriptAuthorRefusal(e));return;}const msg=(e as Error).message;res.status(msg.includes('not found')?404:400).json(timon.kit.apiError('workflow_proposal_refused',msg,{detail:msg}));}});
 app.post('/api/workflows/:id/proposals/:pid/reject',(req,res)=>{const wf=visibleTo(req).getWorkflow(req.params.id);if(!wf){res.status(404).json(timon.kit.apiError('not_found', 'not found'));return;}try{timon.workflows.rejectWorkflowProposal(wf.id,req.params.pid);res.json({ok:true});}catch(e){const msg=(e as Error).message;res.status(msg.includes('not found')?404:400).json(timon.kit.apiError('workflow_proposal_refused',msg,{detail:msg}));}});
 // The client must discover this registry instead of carrying a second,
 // inevitably stale list of workflow nodes and ports.
 app.get('/api/workflows/node-types',(req,res)=>{const viewer=timon.identity.viewerFromRequest(req);res.json({nodeTypes:timon.workflows.workflowNodeSpecs().filter((spec)=>{const ref=timon.workflows.pluginNodeReference(spec.type);return !ref||timon.workflows.thirdPartyPluginVisible(viewer,ref.pluginId);}).map((spec)=>({type:spec.type,ports:spec.ports,config:timon.workflows.nodeConfigJsonSchema(spec)}))});});
 app.post('/api/workflows',(req,res)=>{try{const b=req.body as Record<string,unknown>;const draft=timon.workflows.parseWorkflowDraft(b.draft);refuseAgentScripts(req,draft.nodes,[]);const now=Date.now();const row={id:randomUUID(),slug:String(b.slug??''),name:String(b.name??''),description:typeof b.description==='string'?b.description:null,project:typeof b.project==='string'?b.project:null,owner_user_id:timon.identity.viewerFromRequest(req)?.id??null,draft:JSON.stringify(draft),published_version:null,enabled:1,created_at:now,updated_at:now,agent_name:assignedAgent(b.agent_name,true)!};if(!/^[a-z0-9._-]{1,64}$/.test(row.slug)||!row.name)throw new Error('valid slug and name required');timon.workflows.store.insertWorkflow(row);if(!callerIsAgent(req))timon.workflows.pinWorkflowScripts(row,{loose:draft.nodes});res.status(201).json({workflow:row});}catch(e){res.status(e instanceof ScriptAuthorRefused?403:400).json(timon.workflows.describeWorkflowError(e));}});
 // A run executes a frozen version: the client must draw THAT definition, not
 // the current draft (PRD §12.7), so the version travels with the run.
 app.get('/api/workflows/runs/:runId',(req,res)=>{const run=visibleTo(req).getWorkflowRun(req.params.runId);if(!run){res.status(404).json(timon.kit.apiError('not_found', 'not found'));return;}const workflow=timon.workflows.store.getWorkflow(run.workflow_id);const version=timon.workflows.store.getWorkflowVersion(run.workflow_id,run.version);let definition:unknown=null;try{definition=version?JSON.parse(version.definition):null;}catch{definition=null;}res.json({run,workflow:workflow?{id:workflow.id,slug:workflow.slug,name:workflow.name,published_version:workflow.published_version}:null,definition,nodes:timon.workflows.store.listWorkflowRunNodes(run.id),...runSpans(run.id,req.query.spans_limit)});});
 // The payloads of one span of the run, read when it is opened: the run view carries none.
 app.get('/api/workflows/runs/:runId/spans/:spanId',(req,res)=>{const run=visibleTo(req).getWorkflowRun(req.params.runId);const span=run?timon.workflows.store.getRunSpan(run.id,req.params.spanId):undefined;if(!span){res.status(404).json(timon.kit.apiError('not_found', 'not found'));return;}res.json({span});});
 app.post('/api/workflows/runs/:runId/cancel',(req,res)=>{if(!visibleTo(req).getWorkflowRun(req.params.runId)){res.status(404).json(timon.kit.apiError('not_found', 'not found'));return;}const cancelled=timon.workflows.cancelRun(req.params.runId);const after=timon.workflows.store.getWorkflowRun(req.params.runId);if(cancelled&&after)timon.automations.emitAutomationEvent({kind:'workflow_run_cancelled',run:after,origin:timon.automations.automationOriginOf(req)});res.json({ok:cancelled});});
 app.post('/api/workflows/runs/:runId/nodes/:nodeId/done',(req,res)=>{const missionId=req.auth?.missionId;if(!missionId){res.status(401).json(timon.kit.apiError('mission_token_required','mission token required'));return;}const row=timon.workflows.store.listWorkflowRunNodes(req.params.runId).filter((item)=>item.node_id===req.params.nodeId).reduce<WorkflowRunNodeRow|undefined>((latest,item)=>!latest||item.attempt>latest.attempt?item:latest,undefined);if(!row||row.mission_id!==missionId){res.status(403).json(timon.kit.apiError('workflow_node_not_owned','mission token does not own this workflow node'));return;}const body=req.body as {output?:unknown;route?:unknown};if(typeof body.route!=='undefined'&&typeof body.route!=='string'){res.status(400).json(timon.kit.apiError('workflow_route_invalid','route must be a string'));return;}if(!timon.workflows.completeWorkflowNode(req.params.runId,req.params.nodeId,body.output??{},body.route??'done')){res.status(409).json(timon.kit.apiError('workflow_node_inactive','workflow node is no longer active'));return;}res.json({ok:true});});
 app.get('/api/workflows/:id/runs',(req,res)=>{const scope=visibleTo(req);const wf=scope.getWorkflow(req.params.id);if(!wf){res.status(404).json(timon.kit.apiError('not_found', 'not found'));return;}res.json({runs:scope.listWorkflowRuns(wf.id)});});
 app.post('/api/workflows/:id/publish',(req,res)=>{try{const wf=visibleTo(req).getWorkflow(req.params.id);if(!wf){res.status(404).json(timon.kit.apiError('not_found', 'not found'));return;}timon.workflows.ensureWorkflowCoordinator(wf);const definition=timon.workflows.parseWorkflowDefinition(JSON.parse(wf.draft));refuseAgentScripts(req,definition.nodes,publishedNodes(wf));timon.workflows.assertScriptNodesAllowed(definition.nodes,wf.owner_user_id);timon.workflows.assertHttpNodesAllowed(definition.nodes,wf.owner_user_id);timon.workflows.checkWorkflowTriggers(wf,definition);if(!callerIsAgent(req))timon.workflows.pinWorkflowScripts(wf,{strict:definition.nodes,keep:publishedNodes(wf)});timon.workflows.provisionInlineWorkflowAgents(wf.slug,definition);const version=timon.workflows.store.nextWorkflowVersion(wf.id);timon.workflows.store.insertWorkflowVersion({workflow_id:wf.id,version,definition:JSON.stringify(definition),published_at:Date.now(),published_by:null});timon.workflows.armWorkflowTriggers(wf.id);res.json({version});}catch(e){workflowError(res,e);}});
 app.post('/api/workflows/:id/run',(req,res)=>{try{const wf=visibleTo(req).getWorkflow(req.params.id);if(!wf){res.status(404).json(timon.kit.apiError('not_found', 'not found'));return;}const b=req.body as {input?:unknown;draft?:boolean};const published=publishedNodes(wf);const running=b.draft?storedNodes(wf.draft):published;refuseAgentScripts(req,running,published);timon.workflows.assertScriptNodesAllowed(running,wf.owner_user_id);timon.workflows.assertHttpNodesAllowed(running,wf.owner_user_id);const run=timon.workflows.startRun(wf.id,{trigger:{kind:'api'},input:b.input,draft:b.draft});timon.automations.emitAutomationEvent({kind:'workflow_run_started',run,origin:timon.automations.automationOriginOf(req)});res.status(201).json({run});}catch(e){workflowError(res,e);}});
 // The local File dispatcher retries a lost reply using the same reserved run id.
 app.put('/api/workflows/:id/run/:runId', (req, res) => {
  try {
   const viewer = timon.identity.viewerFromRequest(req);
   if (req.auth?.kind !== 'daemon-token' || !viewer?.isSuperadmin) {
    res.status(404).json(timon.kit.apiError('not_found', 'not found'));
    return;
   }
   const wf = timon.workflows.visibleTo(viewer).getWorkflow(req.params.id);
   if (!wf) {
    res.status(404).json(timon.kit.apiError('not_found', 'not found'));
    return;
   }
   const runId = req.params.runId;
   const body = timon.kit.z.object({ version: timon.kit.z.number().int().positive(), input: timon.kit.z.record(timon.kit.z.string(), timon.kit.z.unknown()) }).safeParse(req.body);
   if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(runId) || !body.success) {
    throw new Error('invalid workflow reservation');
   }
   const { input, version } = body.data;
   const trigger = { kind: 'api', request_id: runId };
   const existing = timon.workflows.store.getWorkflowRun(runId);
   if (existing) {
    if (existing.workflow_id !== wf.id || existing.owner_user_id !== wf.owner_user_id || existing.version !== version
        || !isDeepStrictEqual(JSON.parse(existing.trigger), trigger)
        || !isDeepStrictEqual(JSON.parse(existing.input ?? 'null'), input)) {
     res.status(409).json(timon.workflows.describeWorkflowError(new Error('workflow reservation already used')));
     return;
    }
    res.json({ run: existing });
    return;
   }
   if (wf.published_version !== version || wf.enabled !== 1) {
    res.status(409).json(timon.workflows.describeWorkflowError(new Error('workflow publication changed')));
    return;
   }
   const published = publishedNodes(wf);
   timon.workflows.assertScriptNodesAllowed(published, wf.owner_user_id);
   timon.workflows.assertHttpNodesAllowed(published, wf.owner_user_id);
   const run = timon.workflows.startRun(wf.id, { trigger, input, reservedRunId: runId });
   timon.automations.emitAutomationEvent({ kind: 'workflow_run_started', run, origin: timon.automations.automationOriginOf(req) });
   res.status(201).json({ run });
  } catch (e) {
   workflowError(res, e);
  }
 });
 // What a script node runs is approved by a person saving or publishing the
 // workflow; this approves the files as they are now, after a run was refused
 // because one changed. Never a mission's to give, not even for its owner's
 // workflow: refused before the lookup, so it learns nothing about the ids.
 app.post('/api/workflows/:id/approve-script',(req,res)=>{
  if(!req.auth){res.status(401).json({error:'unauthorized'});return;}
  if(callerIsAgent(req)){res.status(403).json(timon.kit.apiError('workflow_approve_by_agent','an agent cannot approve a script: the user does it'));return;}
  const viewer=timon.identity.viewerFromRequest(req);
  const wf=timon.workflows.visibleTo(viewer).getWorkflow(req.params.id);
  if(!wf){res.status(404).json(timon.kit.apiError('not_found', 'not found'));return;}
  const draft=storedNodes(wf.draft);const published=publishedNodes(wf);
  if(![...draft,...published].some((node)=>node.type==='script')){res.status(400).json(timon.kit.apiError('workflow_runs_no_script','this workflow runs no script'));return;}
  // Approving is vouching that it may run: the approver must be allowed to
  // run a script, and so must the owner the run acts as.
  const denied=timon.workflows.scriptNodeDenied(viewer?.id??null)??timon.workflows.scriptNodeDenied(wf.owner_user_id);
  if(denied){res.status(403).json(timon.kit.apiError('workflow_script_denied',denied,{detail:denied}));return;}
  try{
   // The published version is what runs: it must be approvable. A draft is work in progress.
   const pins=timon.workflows.pinWorkflowScripts(wf,published.length?{strict:published,loose:draft}:{strict:draft});
   timon.identity.auditRequest(req,'workflow.script.approve',wf.id);
   res.json({workflow:{id:wf.id,slug:wf.slug},approved:pins.map((pin)=>({command:pin.command,cwd:pin.cwd,files:pin.files.map((file)=>file.path)}))});
  }catch(e){res.status(400).json(timon.workflows.describeWorkflowError(e));}
 });
 app.post('/api/workflows/:id/chat-agent',(req,res)=>{
  const workflow=visibleTo(req).getWorkflow(req.params.id);
  if(!workflow){res.status(404).json(timon.kit.apiError('not_found', 'not found'));return;}
  try { res.json({agent:timon.workflows.ensureWorkflowCoordinator(workflow)}); }
  catch(error){res.status(400).json(timon.kit.apiError('workflow_chat_agent_failed', (error as Error).message, { detail: (error as Error).message }));}
 });
 app.get('/api/workflows/:id',(req,res)=>{const workflow=visibleTo(req).getWorkflow(req.params.id);if(!workflow){res.status(404).json(timon.kit.apiError('not_found', 'not found'));return;}res.json({workflow});});
 // `native`: the native triggers whose `workflow` action starts this workflow (TODO #216).
 // `triggers`: the native trigger behind each published façade node; `native`: every native trigger whose `workflow` action starts this workflow (façades included).
 app.get('/api/workflows/:id/triggers',(req,res)=>{const wf=visibleTo(req).getWorkflow(req.params.id);if(!wf){res.status(404).json(timon.kit.apiError('not_found', 'not found'));return;}res.json({triggers:timon.workflows.workflowNodeTriggers(wf.id),native:timon.workflows.nativeBindings(wf.id)});});
 app.get('/api/workflows/:id/entry-nodes',(req,res)=>{const wf=visibleTo(req).getWorkflow(req.params.id);if(!wf){res.status(404).json(timon.kit.apiError('not_found', 'not found'));return;}res.json({nodes:timon.workflows.entryNodes(wf.id)});});
 app.get('/api/human/:id',(req,res)=>{const run=visibleTo(req).getWorkflowRun(req.params.id);if(!run){res.status(404).json(timon.kit.apiError('not_found', 'not found'));return;}res.json({run,nodes:timon.workflows.store.listWorkflowRunNodes(run.id).filter(n=>n.status==='waiting')});});
 app.post('/api/human/:id/answer',(req,res)=>{if(!visibleTo(req).getWorkflowRun(req.params.id)){res.status(404).json(timon.kit.apiError('not_found', 'not found'));return;}const b=req.body as {node_id?:unknown;answer?:unknown};if(typeof b.node_id!=='string'||typeof b.answer!=='string'||!timon.workflows.answerWorkflowHuman(req.params.id,b.node_id,b.answer)){res.status(409).json(timon.kit.apiError('workflow_human_not_waiting','human node is no longer waiting'));return;}res.json({ok:true});});
 app.put('/api/workflows/:id',(req,res)=>{try{const owned=visibleTo(req).getWorkflow(req.params.id);if(!owned){res.status(404).json(timon.kit.apiError('not_found', 'not found'));return;}const b=req.body as Record<string,unknown>;const draft=b.draft===undefined?undefined:timon.workflows.parseWorkflowDraft(b.draft);const before=storedNodes(owned.draft);if(draft)refuseAgentScripts(req,draft.nodes,before);const touched=new Set(draft?timon.workflows.changedScriptNodes(draft.nodes,before):[]);const workflow=timon.workflows.store.updateWorkflow(owned.id,{name:typeof b.name==='string'?b.name:undefined,description:typeof b.description==='string'?b.description:undefined,draft:b.draft===undefined?undefined:JSON.stringify(b.draft),enabled:typeof b.enabled==='boolean'?(b.enabled?1:0):undefined,agent_name:assignedAgent(b.agent_name,false)});if(!workflow){res.status(404).json(timon.kit.apiError('not_found', 'not found'));return;}if(draft&&!callerIsAgent(req))pinTouchedScripts(workflow,draft.nodes,touched);if(workflow.enabled===0)timon.workflows.disarmWorkflowTriggers(workflow.id);else if(typeof b.enabled==='boolean')timon.workflows.armWorkflowTriggers(workflow.id);res.json({workflow});}catch(e){res.status(e instanceof ScriptAuthorRefused?403:400).json(timon.workflows.describeWorkflowError(e));}});
 app.delete('/api/workflows/:id',(req,res)=>{const workflow=visibleTo(req).getWorkflow(req.params.id);if(!workflow){res.status(404).json(timon.kit.apiError('not_found', 'not found'));return;}const definitions=[timon.workflows.parseStoredWorkflowDraft(JSON.parse(workflow.draft)),...Array.from({length:timon.workflows.store.nextWorkflowVersion(workflow.id)-1},(_,index)=>timon.workflows.store.getWorkflowVersion(workflow.id,index+1)).filter((version):version is NonNullable<typeof version>=>!!version).map((version)=>timon.workflows.parseStoredWorkflowDefinition(JSON.parse(version.definition)))];for(const run of timon.workflows.store.listWorkflowRuns(workflow.id))timon.workflows.cancelRun(run.id);timon.workflows.removeWorkflowCoordinator(workflow.id);timon.workflows.removeInlineWorkflowAgents(workflow.slug,definitions);timon.workflows.dropWorkflowTriggers(workflow.id);timon.workflows.deleteWorkflowScriptPins(workflow.id);timon.workflows.store.deleteWorkflow(workflow.id);res.json({ok:true});});
}
