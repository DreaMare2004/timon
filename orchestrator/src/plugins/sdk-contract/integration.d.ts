// Generated from packages/sdk/src/contract/integration.ts by packages/sdk/scripts/gen-daemon-contract.mjs: do not edit.
/**
 * Integration contracts and public facades (apiVersion 3). Exporting these
 * types enables no capability; runtime operations require manifest permissions.
 * Keep this module free of daemon, database and validation-library imports.
 */
export type PluginJsonValue = null | boolean | number | string | PluginJsonValue[] | PluginJsonObject;
export type PluginJsonObject = {
    [key: string]: PluginJsonValue;
};
/** Structural contract: a Zod schema or a small handwritten parser can implement it. */
export type PluginIntegrationSchema = {
    parse(value: unknown): PluginJsonValue;
};
export type PluginIntegrationDefinition = {
    /** Local name, e.g. `issue.created`. The host adds the plugin id and version. */
    name: string;
    version: number;
};
export type PluginIntegrationDisposer = () => void | Promise<void>;
/** Resolved by the host, never accepted as authority from an inbound payload. */
export type PluginIntegrationIdentity = {
    readonly ownerUserId: string;
};
/** Stored connection configuration contains secret references, not credentials. */
export type PluginConnection = {
    readonly id: string;
    readonly pluginId: string;
    /** Qualified transport registration id: `<plugin>:<name>@<version>`. */
    readonly transport: string;
    readonly identity: PluginIntegrationIdentity;
    readonly config: PluginJsonObject;
    readonly secretRefs: Readonly<Record<string, string>>;
};
export type PluginConnectionInput = {
    transport: string;
    agent: string;
    config?: PluginJsonObject;
    secretRefs?: Record<string, string>;
    /** API 41: see `PluginMessagingConnection.idleMinutes`. */
    idleMinutes?: number;
};
export type PluginMessagingConnection = PluginConnection & {
    readonly agent: string;
    readonly enabled: boolean;
    readonly revision: number;
    /**
     * API 41: minutes without a message after which the next one of a followed
     * conversation opens a new mission. 0 = never. Absent: 30.
     */
    readonly idleMinutes?: number;
};
export type PluginConnectionPatch = {
    agent?: string;
    config?: PluginJsonObject;
    secretRefs?: Record<string, string>;
    enabled?: boolean;
    /** API 41. 0 to 43200 (30 days). */
    idleMinutes?: number;
};
export type PluginBusinessEventDefinition = PluginIntegrationDefinition & {
    payloadSchema: PluginIntegrationSchema;
};
export type PluginBusinessEventInput = {
    /** Stable external id, reused on retries. */
    id: string;
    payload: PluginJsonValue;
    occurredAt?: number;
};
export type PluginBusinessEvent = PluginBusinessEventInput & {
    /** Qualified event registration id, including its version. */
    type: string;
    occurredAt: number;
    identity: PluginIntegrationIdentity;
    connectionId?: string;
};
/**
 * A business event of another plugin, as a listener receives it: the payload
 * validated by the publisher's `payloadSchema`, in the account it was published
 * for. A copy per listener; the publisher's connection id is not passed on.
 */
export type PluginReceivedBusinessEvent = {
    /** The publisher's stable id: a retried publication repeats it, dedupe on it. */
    readonly id: string;
    /** Full name, `<plugin>:<name>@<version>`. */
    readonly type: string;
    readonly payload: PluginJsonValue;
    readonly occurredAt: number;
    readonly identity: PluginIntegrationIdentity;
};
/** Runs inside the event's account, one event at a time per listening plugin. */
export type PluginBusinessEventHandler = (event: PluginReceivedBusinessEvent) => void | Promise<void>;
export type PluginIntegrationCallContext = {
    readonly signal: AbortSignal;
    readonly identity: PluginIntegrationIdentity;
};
export type PluginWorkflowTriggerContext = PluginIntegrationCallContext & {
    readonly workflowId: string;
    readonly nodeId: string;
    readonly config: PluginJsonValue;
    /** The host stamps the workflow identity and enforces the overlap policy. */
    emit(event: PluginBusinessEventInput): Promise<void>;
};
export type PluginWorkflowTriggerDefinition = PluginIntegrationDefinition & {
    configSchema: PluginIntegrationSchema;
    /** Bounds setup, not the lifetime of the armed trigger. */
    timeoutMs?: number;
    start(context: PluginWorkflowTriggerContext): PluginIntegrationDisposer | Promise<PluginIntegrationDisposer>;
};
export type PluginWorkflowExecutorContext = PluginIntegrationCallContext & {
    readonly runId: string;
    readonly nodeId: string;
    readonly config: PluginJsonValue;
    readonly input: PluginJsonValue;
    /** Stable for retries of this node within this run; a new pass of a loop edge is a new operation with its own key. */
    readonly idempotencyKey: string;
};
export type PluginWorkflowExecutorResult = {
    output: PluginJsonValue;
    port: string;
};
export type PluginWorkflowExecutorDefinition = PluginIntegrationDefinition & {
    configSchema: PluginIntegrationSchema;
    outputPorts: readonly string[];
    timeoutMs?: number;
    execute(context: PluginWorkflowExecutorContext): PluginWorkflowExecutorResult | Promise<PluginWorkflowExecutorResult>;
};
export type PluginTransportContext = PluginIntegrationCallContext & {
    readonly connection: PluginConnection;
    /** Resolves only a secret granted to this plugin and declared by the connection. */
    secret(name: string): Promise<string | undefined>;
};
export type PluginTransportRequest = {
    /** Exact bytes: authenticate before decoding or returning a message. */
    readonly body: Uint8Array;
    readonly headers: Readonly<Record<string, string>>;
};
export type PluginInboundMessage = {
    /** Stable authenticated provider id, used for durable deduplication. */
    externalId: string;
    text: string;
    /** JSON persisted for the response; must not contain credentials. */
    replyContext: PluginJsonValue;
    /**
     * API 41. Same connection and same key: the message goes on in the same
     * mission, after the earlier ones. A thread, a topic, a direct chat; at most
     * 256 characters. Absent: one mission per message, as before.
     */
    conversationKey?: string;
    /** API 41. Who wrote it, by an id the platform authenticated. */
    sender?: PluginMessageSender;
    /** API 41. Where it was written. */
    place?: PluginMessagePlace;
    /**
     * API 41. At most 10 files and 18 MB in all, already downloaded. The host
     * writes them in the mission's folder under names of its own. With one, `text`
     * may be empty.
     */
    attachments?: readonly PluginInboundAttachment[];
};
/** `id`: at most 256 characters, unique and stable on the platform. `name` is only ever shown. */
export type PluginMessageSender = {
    id: string;
    name?: string;
};
/** `direct`: a chat between one person and the bot. Anything several people read is a `group`. */
export type PluginMessagePlace = {
    id: string;
    name?: string;
    kind: 'direct' | 'group';
};
/** `name` is shown to the agent, never used as a path. */
export type PluginInboundAttachment = {
    name: string;
    mime?: string;
    data: Uint8Array;
};
export type PluginTransportReply = {
    text: string;
    /**
     * API 41. After the text is complete, one separate send per file, with
     * empty text, its own key and a null checkpoint. The host reads the copy
     * shown by the agent. No path or source URL is supplied.
     */
    attachments?: readonly {
        name: string;
        mime: string;
        size: number;
        data: Uint8Array;
    }[];
    /**
     * API 42, only for a transport that declares `cards`. After the text and the
     * files, one separate send per card, with empty text, its own key and a null
     * checkpoint. `done: false` or a throw: the card is not sent again, and the
     * person gets its title in a short note.
     */
    card?: PluginReplyCard;
    replyContext: PluginJsonValue;
    idempotencyKey: string;
    /** Persisted progress for transports that send multiple fragments. */
    checkpoint: PluginJsonValue;
};
/**
 * An HTML card the agent showed with `ui_render` in this turn (API 42). `html`
 * is the page the agent wrote, with the vault's values masked and without the
 * `timon.*` bridge of the app: what the platform needs in its place is the
 * transport's to add. `title` is one line, to show beside the card.
 */
export type PluginReplyCard = {
    /** 16 characters. Give it back to `sink.cardAction` when the person acts on this card. */
    readonly id: string;
    readonly title: string;
    readonly html: string;
    /** The page calls `timon.submit(object)` and waits for that answer. */
    readonly expectsReply: boolean;
    /** Initial height in pixels the agent asked for, or null. */
    readonly height: number | null;
};
/**
 * The HTML cards a transport can send (API 42), with the limits of its platform.
 * Timon keeps a card over one of them and tells the person its title instead.
 * What the transport adds to a page comes out of these numbers: declare less.
 */
export type PluginTransportCards = {
    /** UTF-8 bytes of the HTML. */
    maxHtmlBytes: number;
    /** Bytes of the HTML once compressed with zlib at level 9, when the platform bounds that too. */
    maxCompressedBytes?: number;
    /**
     * What an agent must know to write a card this platform can draw: its
     * sandbox, what a tap may hand over, where cards go. 2000 characters at most.
     * Given to the agent with each turn that comes through this transport.
     */
    guide?: string;
};
/**
 * A tap on a card Timon sent through this connection (API 42). `externalId` is
 * the platform's id of the tap, used to take it once. `data` is what the page
 * handed over, 1 to 4096 UTF-8 bytes: the agent reads it as data from an
 * untrusted third party. `sender` and `place` are those the platform
 * authenticated, never read from the page.
 */
export type PluginCardAction = {
    externalId: string;
    cardId: string;
    data: string;
    sender: PluginMessageSender;
    place?: PluginMessagePlace;
};
/**
 * `accepted`: written on disk, the agent will get it. `duplicate`: this
 * `externalId` was already taken. `forbidden`: this person may not act on this
 * card. `gone`: no such card in this conversation, or no longer.
 */
export type PluginCardResult = {
    readonly status: 'accepted' | 'duplicate';
    readonly receiptId: string;
} | {
    readonly status: 'forbidden' | 'gone';
};
export type PluginTransportDelivery = {
    done: boolean;
    checkpoint: PluginJsonValue;
};
/**
 * What became of a message handed to `sink.message` (API 41).
 * - `accepted`: written on disk, the agent will get it. Acknowledge it to the platform.
 * - `duplicate`: this `externalId` was already accepted.
 * - `claimed`: it was the one-use code; its sender is now the connection's owner.
 * - `refused`: nobody allowed this sender here. The text went nowhere and the
 *   request waits in Timon. `notify` is true at most once a day per person:
 *   answer them then, and only then, that their request was passed on.
 */
export type PluginInboundResult = {
    readonly status: 'accepted' | 'duplicate';
    readonly receiptId: string;
} | {
    readonly status: 'claimed';
} | {
    readonly status: 'refused';
    readonly notify: boolean;
};
/**
 * `code` of an error thrown by a sink (API 41). `rate_limited`, `unavailable`:
 * nothing was written, so do not acknowledge and offer the message again later.
 * `invalid`: it will never be accepted. `closed`: this listener was stopped.
 */
export type PluginSinkErrorCode = 'invalid' | 'rate_limited' | 'unavailable' | 'closed';
export type PluginListenerState = 'connecting' | 'online' | 'error';
/** One choice id, several for a `multiple` prompt, or the person's own words when `freeText` is true. */
export type PluginPromptChoice = string | readonly string[] | {
    readonly text: string;
};
/**
 * `accepted`: the answer counted. `forbidden`: this person may not answer it,
 * the prompt stays open. `gone`: already answered, expired or unknown.
 * `invalid`: not a choice of this prompt.
 */
export type PluginPromptOutcome = 'accepted' | 'forbidden' | 'gone' | 'invalid';
/** What a listener reports to the host (API 41). Every method throws `closed` once the host stopped the listener. */
export type PluginTransportSink = {
    /** Resolves once the message is durable: same deduplication, limits and checks as the HTTP route. */
    message(message: PluginInboundMessage): Promise<PluginInboundResult>;
    /**
     * `connecting` while the transport reconnects on its own. `error` ends this
     * listener: the host closes it and calls `listen` again after a growing delay.
     * `reason` is shown in Timon, masked: never a credential.
     */
    status(state: PluginListenerState, reason?: string): void;
    /** Answers a prompt received by `onQuestion`. */
    answer(promptId: string, choice: PluginPromptChoice, senderId: string): Promise<PluginPromptOutcome>;
    /**
     * Stops the turn under way in a conversation, for the person whose message
     * opened it or the connection's owner. False when there is nothing they may stop.
     */
    stop(conversationKey: string, senderId: string): Promise<boolean>;
    /**
     * API 42. Hands over a tap on a card of this connection. Only the connection's
     * owner, or the person whose message the card answered while they are still
     * allowed there, gets through; the tap then goes on in the mission that showed
     * the card. It is never an answer to a question or a permission, and allows
     * nothing. Same errors as `message`.
     */
    cardAction(action: PluginCardAction): Promise<PluginCardResult>;
    /**
     * Makes this person the connection's owner without the code, when the
     * platform itself proves they opened the link shown in Timon. False unless
     * someone started a claim in Timon that is still open; it is spent by the call.
     */
    claimOwner(sender: PluginMessageSender): Promise<boolean>;
};
/** Where a hook of a reply's life applies (API 41). */
export type PluginReplyTarget = {
    readonly replyContext: PluginJsonValue;
    readonly conversationKey: string | null;
};
/** `waiting`: the agent waits for an answer only Timon can take. */
export type PluginReplyProgress = PluginReplyTarget & {
    readonly state: 'working' | 'waiting';
    /** What the agent wrote so far in this turn, masked, 4 000 characters at most; null before its first words. */
    readonly text: string | null;
};
export type PluginReplyStatus = 'done' | 'failed' | 'stopped';
/**
 * Something the agent asks (API 41). A `permission` reaches the transport only
 * when the connection's owner wrote the message being answered, and only the
 * owner may answer it. A `question` takes the answer of the person who wrote
 * the message, or of the owner. Anything else stays in Timon.
 */
export type PluginTransportPrompt = PluginReplyTarget & {
    /** Opaque, 16 characters, good for one answer. */
    readonly id: string;
    readonly kind: 'question' | 'permission';
    /** Masked. */
    readonly text: string;
    /** Ids of at most 8 characters, so that `id` and a choice fit in a button. Empty: only free text. */
    readonly choices: readonly {
        readonly id: string;
        readonly label: string;
        readonly description?: string;
    }[];
    readonly multiple: boolean;
    readonly freeText: boolean;
    readonly expiresAt: number | null;
};
export type PluginTransportPlaces = {
    readonly places: readonly PluginMessagePlace[];
    /** Give it back to read the next page. */
    readonly cursor?: string;
};
/** A message an agent sends on its own (API 41). `text` is Markdown, already masked. */
export type PluginTransportPost = {
    placeId: string;
    text: string;
    idempotencyKey: string;
};
export type PluginTransportDefinition = PluginIntegrationDefinition & {
    configSchema: PluginIntegrationSchema;
    timeoutMs?: number;
    /**
     * API 41. Accept file steps in send. Return done only after delivery.
     * A refusal, interrupted attempt or incomplete step gets a text notice
     * instead of a retry. With `listen`, a file waits until the listener is
     * online. A file step has two minutes, or `timeoutMs` when it is longer.
     * Without this flag the notice accompanies the text.
     */
    sendsAttachments?: boolean;
    /**
     * API 42. Accept card steps in `send`: the HTML cards an agent shows while it
     * answers a message of this transport. Absent: cards stay in Timon, as
     * before. Taps come back through `sink.cardAction`, so they need `listen`.
     */
    cards?: PluginTransportCards;
    /**
     * Throw on failed authentication; null acknowledges an authenticated ignored
     * event. Optional from API 41 when `listen` exists: the connection then has no
     * inbound HTTP route.
     */
    receive?(context: PluginTransportContext, request: PluginTransportRequest): PluginInboundMessage | null | Promise<PluginInboundMessage | null>;
    /** One bounded send step. The host persists its checkpoint before continuing. */
    send(context: PluginTransportContext, reply: PluginTransportReply): PluginTransportDelivery | Promise<PluginTransportDelivery>;
    /**
     * API 41. Opens the outgoing connection that receives this connection's
     * messages, and returns what closes it. `timeoutMs` bounds the opening only;
     * `context.signal` aborts when the host stops the listener. The host never
     * runs two of them for one connection, provided the disposer waits for the
     * end of what it closes.
     */
    listen?(context: PluginTransportContext, sink: PluginTransportSink): PluginIntegrationDisposer | Promise<PluginIntegrationDisposer>;
    /**
     * API 41. Who decides which people reach the agent. `host`: Timon, with the
     * connection's owner, its places and its requests; everyone else is refused.
     * `transport`: this code already did. Default: `host` with `listen`,
     * `transport` without.
     */
    access?: 'host' | 'transport';
    /** API 41. The message is durable and waits for the agent. The four hooks are best effort: a failure is logged, never retried. */
    onAccepted?(context: PluginTransportContext, target: PluginReplyTarget): void | Promise<void>;
    /** API 41. Every few seconds while the agent works. */
    onProgress?(context: PluginTransportContext, progress: PluginReplyProgress): void | Promise<void>;
    /** API 41. The reply was sent, or given up (`failed`). */
    onFinished?(context: PluginTransportContext, result: PluginReplyTarget & {
        readonly status: PluginReplyStatus;
    }): void | Promise<void>;
    /** API 41. Needs `questions:answer`. */
    onQuestion?(context: PluginTransportContext, prompt: PluginTransportPrompt): void | Promise<void>;
    /** API 41. The places the bot can write to, for the owner to choose from in Timon. */
    places?(context: PluginTransportContext, options: {
        cursor?: string;
    }): PluginTransportPlaces | Promise<PluginTransportPlaces>;
    /** API 41. Writes in a place the owner opened to agents. */
    post?(context: PluginTransportContext, post: PluginTransportPost): {
        messageId?: string;
    } | Promise<{
        messageId?: string;
    }>;
};
/** Whether a connection receives (API 41). `off`: disabled, or its transport is not loaded or does not listen. */
export type PluginConnectionStatus = {
    readonly state: 'off' | PluginListenerState;
    /** Masked. */
    readonly reason: string | null;
    readonly since: number;
    /** When the host tries again; null unless `state` is `error`. */
    readonly retryAt: number | null;
};
/** A place the owner opened in Timon (API 41). */
export type PluginConnectionPlace = PluginMessagePlace & {
    /** `listed`: only the people allowed there. `everyone`: anyone who can write there. */
    readonly members: 'listed' | 'everyone';
    /** Agents may write there on their own (`connection_post`). */
    readonly post: boolean;
};
/** Someone allowed to talk to the agent in one place, or asking to be. */
export type PluginConnectionPerson = {
    readonly id: string;
    readonly name: string | null;
    readonly place: PluginMessagePlace;
    readonly at: number;
};
export type PluginConnectionAccess = {
    /** The platform identity of the account that owns the connection; null until claimed. */
    readonly owner: {
        readonly id: string;
        readonly name: string | null;
    } | null;
    readonly places: readonly PluginConnectionPlace[];
    readonly people: readonly PluginConnectionPerson[];
    readonly requests: readonly PluginConnectionPerson[];
    /** Turned down: they ask no more until allowed or forgotten. */
    readonly refused: readonly PluginConnectionPerson[];
};
/** Additive public facades, available from apiVersion 3. */
export type PluginBusinessEvents = {
    register(definition: PluginBusinessEventDefinition): () => void;
    /** An explicit owner requires events:publish:users. Requests can only name their own account. */
    publish(type: string, input: PluginBusinessEventInput, options?: {
        connectionId?: string;
        ownerUserId?: string;
    }): Promise<string[]>;
    /**
     * Listens to a business event of another plugin, by its full name, which the
     * manifest lists in `listens`. `events:listen`. Works before the publisher
     * registers the event. Returns the function that stops listening.
     */
    on(type: string, handler: PluginBusinessEventHandler): () => void;
};
export type PluginWorkflows = {
    registerTrigger(definition: PluginWorkflowTriggerDefinition): () => void;
    registerExecutor(definition: PluginWorkflowExecutorDefinition): () => void;
};
export type PluginTransports = {
    register(definition: PluginTransportDefinition): () => void;
};
/**
 * API 39. A contract one plugin owns and others implement, e.g. an `exporter`
 * contract with one plugin per file format. The host names it
 * `<owner>:<name>@<version>`: an implementer names the owner, and the owner
 * never has to name an implementer.
 */
export type PluginContractDefinition = PluginIntegrationDefinition & {
    /** What an implementer can be asked to do: 1 to 64 distinct names, e.g. `['describe', 'export']`. */
    operations: readonly string[];
    /** Validates every request, before the implementer sees it. */
    requestSchema: PluginIntegrationSchema;
    /** Validates every reply, before the owner sees it. */
    replySchema: PluginIntegrationSchema;
    /** Ceiling of each call, 1 to 300000 ms. Default 30000. */
    timeoutMs?: number;
    /** Calls one implementer may serve at the same time, 1 to 16. Default 4. One more is refused with `busy`. */
    concurrency?: number;
};
/** What the host tells an implementer about a call. `identity` is the account the call acts for. */
export type PluginContractCallContext = PluginIntegrationCallContext & {
    /** Full contract name, `<owner>:<name>@<version>`. */
    readonly contract: string;
    /** Always the contract's owner: stamped by the host, never read from the request. */
    readonly callerPluginId: string;
    /** One of the contract's `operations`. */
    readonly operation: string;
};
/** Runs inside the account the call acts for. Stop when `context.signal` aborts: the reply is dropped by then. */
export type PluginContractHandler = (context: PluginContractCallContext, request: PluginJsonValue) => PluginJsonValue | Promise<PluginJsonValue>;
/** An implementer the account of the call may use. */
export type PluginContractImplementer = {
    readonly pluginId: string;
    /** The `label` of its manifest. */
    readonly label: string | null;
    /** `false` while it serves as many calls as the contract allows: a call now would be refused with `busy`. */
    readonly ready: boolean;
};
/**
 * The `code` of a refused or failed contract call.
 *
 * - `invalid`: the contract name, the operation, an option or the request does not pass;
 * - `not_found`: the contract is not defined, or this implementer does not implement it now;
 * - `forbidden`: the caller does not own the contract, the account is missing, or it may not use both plugins;
 * - `timeout`: no reply in time;
 * - `unloaded`: one of the two plugins stopped during the call;
 * - `busy`: the implementer already serves as many calls as the contract allows;
 * - `failed`: the implementer threw, or its reply does not pass `replySchema`. The
 *   implementer's own message stays in Timon's log.
 */
export type PluginContractErrorCode = 'invalid' | 'not_found' | 'forbidden' | 'timeout' | 'unloaded' | 'busy' | 'failed';
/**
 * API 39. Calls from the plugin that owns a contract to one implementer it
 * chose. Requests and replies are JSON within 256 KiB and 32 levels, and never
 * reach business events, workflows or triggers. Put no secret in them: each
 * plugin keeps its own.
 */
export type PluginContracts = {
    /** Owner side, `contracts:define`. Returns the function that withdraws the contract, which stops its calls. */
    define(definition: PluginContractDefinition): () => void;
    /**
     * Owner side. The implementers the account may use: the account of the
     * request, or `ownerUserId` in a job (`contracts:call:users`).
     */
    implementers(contract: string, options?: {
        ownerUserId?: string;
    }): Promise<PluginContractImplementer[]>;
    /**
     * Owner side. Calls exactly the `implementer` named, never another one in its
     * place. The account must be active and allowed to use both plugins. A job
     * names it in `ownerUserId` (`contracts:call:users`); a request can only name
     * its own. A failure throws an error with a `PluginContractErrorCode` in
     * `code`; aborting `signal` rejects with the signal's own reason.
     * `timeoutMs` can only shorten the contract's.
     */
    call(contract: string, implementer: string, operation: string, request: PluginJsonValue, options?: {
        ownerUserId?: string;
        timeoutMs?: number;
        signal?: AbortSignal;
    }): Promise<PluginJsonValue>;
    /**
     * Implementer side, `contracts:implement`: signed plugins, or unsigned ones in
     * developer mode. The manifest lists the contract in `implements`. Works
     * before the owner defines it. Returns the function that stops implementing it.
     */
    implement(contract: string, handler: PluginContractHandler): () => void;
    /**
     * Owner side. Called after an implementer of the contract appears, goes or
     * reloads, outside any request: call `implementers` again. Returns the
     * function that stops listening.
     */
    onImplementersChange(contract: string, listener: () => void): () => void;
};
export type PluginConnections = {
    create(input: PluginConnectionInput): Promise<PluginMessagingConnection>;
    get(id: string): Promise<PluginMessagingConnection | undefined>;
    list(): Promise<PluginMessagingConnection[]>;
    update(id: string, patch: PluginConnectionPatch): Promise<PluginMessagingConnection>;
    /** Relative daemon path; the transport authenticates requests to this endpoint. */
    inboundPath(id: string): Promise<string>;
    /**
     * Declare a connection type users fill in themselves (URL + config + vault
     * secrets), with no messaging transport. `connections:register`, apiVersion 7.
     */
    registerType(definition: PluginConnectionTypeDefinition): () => void;
    /**
     * The connections of this plugin's types that one account registered.
     * `connections:users:read`; inside a request, only the caller's own.
     */
    forUser(ownerUserId: string): Promise<PluginUserConnection[]>;
    /** A secret of an approved, enabled connection of that account, or `undefined`. */
    userSecret(ownerUserId: string, connectionId: string, name: string): Promise<string | undefined>;
    /**
     * Create an approved, enabled connection of a type this plugin registered.
     * API 33, sensitive `connections:users:write`. Built-in and signed plugins
     * can use all three writes, as can unsigned plugins loaded in developer mode.
     * Each write requires a superadmin's browser session and affects only that account.
     * The returned connection lists secret names only.
     */
    createOwn(type: string, input: PluginUserConnectionInput): Promise<PluginUserConnection>;
    /** Edit one of this account's connections of a currently registered type of this plugin. */
    updateOwn(id: string, patch: PluginUserConnectionPatch): Promise<PluginUserConnection>;
    /** Delete the connection and its vault keys, under the same rules as `updateOwn`. */
    removeOwn(id: string): Promise<void>;
    /**
     * Read-only follow-up of one of this plugin's messaging connections: queue
     * counts and the receipts in trouble. `connections:read`, apiVersion 14. Only
     * the current owner's connection (the plugin's own in a job); another one
     * reads as "not found". Replaying stays in Timon's settings.
     */
    receipts(connectionId: string, options?: PluginConnectionReceiptsOptions): Promise<PluginConnectionReceipts>;
    /** API 41, `connections:read`. Whether the connection receives. */
    status(connectionId: string): Promise<PluginConnectionStatus>;
    /**
     * API 41, `connections:read`. Who may talk to the agent through it. Read
     * only: the owner is claimed, and people and places are allowed, by a person
     * in Timon (`useMessagingConnections` in the browser).
     */
    access(connectionId: string): Promise<PluginConnectionAccess>;
    /** API 41, `connections:write`. Stops the connection and forgets its people, places, conversations and receipts. */
    remove(connectionId: string): Promise<void>;
};
export type PluginIntegrationReceiptStatus = 'failed' | 'retrying';
export type PluginConnectionReceiptsOptions = {
    /** Only one kind of trouble. Absent: both, failed first. */
    status?: PluginIntegrationReceiptStatus;
    /** 1 to 200, default 50. */
    limit?: number;
};
/** Receipts not delivered yet: waiting their first try, retrying, out of retries. */
export type PluginIntegrationReceiptCounts = {
    readonly queued: number;
    readonly retrying: number;
    readonly failed: number;
};
/**
 * A receipt as its owner may see it. Never the raw message, the reply, the
 * reply context or the delivery checkpoint: only a masked text preview.
 */
export type PluginIntegrationReceipt = {
    readonly id: string;
    /** The provider's id, with anything that looks like a credential masked. */
    readonly externalId: string;
    /** `inbox`: the mission is not created yet; `reply`: the answer is not delivered yet. */
    readonly stage: 'inbox' | 'reply';
    readonly status: PluginIntegrationReceiptStatus;
    readonly attempts: number;
    /** Scrubbed reason of the last failure. */
    readonly lastError: string | null;
    readonly missionId: string | null;
    /** First 200 characters of the message text, masked. */
    readonly preview: string;
    readonly createdAt: number;
    /** Next retry while retrying; `null` once failed. */
    readonly nextAt: number | null;
    readonly failedAt: number | null;
};
export type PluginConnectionReceipts = {
    readonly counts: PluginIntegrationReceiptCounts;
    /** Newest first, failed ones before retrying ones. */
    readonly receipts: PluginIntegrationReceipt[];
};
/** A field the generic connection form asks for; the value lands in `config`. */
export type PluginConnectionField = {
    key: string;
    label: string;
    required?: boolean;
    placeholder?: string;
};
/** A secret the generic form asks for. The value goes to the vault, never to `config`. */
export type PluginConnectionSecretField = {
    name: string;
    label: string;
    required?: boolean;
};
export type PluginConnectionApproval = 'pending' | 'approved' | 'rejected';
/** API 33. The owner always comes from the current browser session. */
export type PluginUserConnectionInput = {
    /** Optional check for a deferred pairing. A different signed-in account is refused. */
    ownerUserId?: string;
    label: string;
    url: string;
    allowPrivateNetwork?: boolean;
    config?: PluginJsonObject;
    secrets?: Record<string, string>;
};
export type PluginUserConnectionPatch = {
    label?: string;
    url?: string;
    allowPrivateNetwork?: boolean;
    /** Replaces the configuration as a whole. */
    config?: PluginJsonObject;
    /** Omit a key to keep it. Use null to clear an optional key. */
    secrets?: Record<string, string | null>;
    enabled?: boolean;
};
/** A per-user connection (apiVersion 7). Holds secret NAMES, never their values. */
export type PluginUserConnection = {
    readonly id: string;
    readonly pluginId: string;
    /** Qualified type id: `<plugin>:<name>@<version>`. */
    readonly type: string;
    readonly identity: PluginIntegrationIdentity;
    readonly label: string;
    readonly url: string;
    /** Loopback, LAN and Tailscale addresses are refused unless this is true. */
    readonly allowPrivateNetwork: boolean;
    readonly config: PluginJsonObject;
    /** Names of the secrets deposited for this connection. */
    readonly secrets: readonly string[];
    /** Only an approved connection opens its origin to `ctx.fetch`. */
    readonly approval: PluginConnectionApproval;
    readonly enabled: boolean;
    readonly revision: number;
};
export type PluginConnectionTestContext = PluginIntegrationCallContext & {
    readonly connection: PluginUserConnection;
    secret(name: string): Promise<string | undefined>;
    /** `fetch` limited to this connection's origin, through the daemon's SSRF guard. */
    fetch: typeof globalThis.fetch;
};
export type PluginConnectionTestResult = {
    ok: boolean;
    message?: string;
};
export type PluginConnectionTypeDefinition = PluginIntegrationDefinition & {
    label: string;
    description?: string;
    /** Validates `config`; a Zod schema fits. */
    configSchema: PluginIntegrationSchema;
    fields?: readonly PluginConnectionField[];
    secrets?: readonly PluginConnectionSecretField[];
    timeoutMs?: number;
    /** The "Test" button. Absent: the daemon checks the URL answers over HTTP. */
    test?(context: PluginConnectionTestContext): PluginConnectionTestResult | Promise<PluginConnectionTestResult>;
};
