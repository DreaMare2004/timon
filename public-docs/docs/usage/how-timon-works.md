---
title: How Timon works
sidebar_position: 1.5
description: See where Timon runs, how a conversation continues across turns and how Kanban takes a change from a worktree to your project.
---

Three diagrams show where the work runs, when an agent waits for you and how a change reaches your repository. Each diagram has a text explanation. See [Concepts](concepts.md) for definitions.

## The building blocks

![Desktop, web and CLI connect to a local daemon. Its plugins manage missions, tasks and tools. Provider profiles connect agents to a local program or a remote service.](/img/diagrams/architecture.svg)

- **Clients.** The [desktop app](../installation/overview.md) packages the web interface and daemon for Windows, macOS and Linux. You can also use a browser, including [on your phone](../installation/remote-access.md), or the [Timon CLI](cli.md). They use the same HTTP API. The web interface receives live updates.
- **Daemon.** The background service listens on loopback by default. Cordis plugins manage [missions](missions.md), dispatch [Kanban tasks](kanban.md) when their schedule and dependencies allow, and handle [triggers](triggers.md). With the [service running](../installation/background.md), you can close the window and work continues.
- **Extensions.** Host plugins run in the daemon. Client plugins fill slots in the interface with pages, widgets and other controls. Agents can use [MCP tools](agent-tools.md) to work with Timon (`timon`) and ask you questions (`timon_ask`), depending on the provider and permissions.
- **Providers.** A provider profile tells Timon how to run an agent. The daemon can start a CLI such as Claude Code or Codex, run an Agent Client Protocol (ACP) agent, or [connect to a remote agent](../plugins/providers.md#drive-a-remote-agent-with-no-local-process). A local CLI can use a [subscription](subscription-accounts.md) or a [compatible endpoint](add-a-provider.md).
- **Data.** The [Timon home](../installation/configuration.md#where-timon-keeps-its-files) holds the local database, configuration, agent files, skills and plugins. Project files stay in their own folders. A hosted model receives the context sent to it. See [Privacy](privacy.md).

## The life of a mission

![A mission starts, Timon prepares the agent and a turn runs. A question can pause the turn. A reply resumes it. After the turn ends, another message can start a new turn in the same conversation.](/img/diagrams/mission-lifecycle.svg)

1. **Start a mission.** Send a chat message or run `timon spawn`. A task, a trigger or [another agent](missions.md#your-conversations-and-automated-missions) can also start one.
2. **Prepare the context.** Timon loads the [agent's instructions, skills and memory](agents.md), selects its provider and sets up the available tools. A local agent works in its configured folder, or in a dedicated Git worktree for a coding task.
3. **Run a turn.** The chat shows the agent's output and tool calls. When a question or permission card appears, your answer lets the turn continue.
4. **Record the result.** A conversation can show **Turn done** while the agent process is still alive. For a delegated mission, the requesting agent receives the turn's outcome. A Kanban task reports its own completion or blockage separately.
5. **Continue or leave it idle.** A follow-up starts another turn. Timon can stop an idle process to free resources while keeping the conversation in your history. See [Mission states and resuming a session](missions.md#what-state-a-mission-is-in).

## The Kanban pipeline

![With changes in Git, full runs code, review, merge and optional docs. A review can send changes back for up to three coding rounds. The other built-ins skip automatic review. Job integration can keep a branch, merge it or open a pull request.](/img/diagrams/kanban-pipeline.svg)

A [pipeline](kanban.md#choose-the-pipeline) defines the steps for a task. When the chain starts, Timon saves a copy of the definition. Editing a pipeline later affects future runs.

### A Git task in the full pipeline

1. **Code.** The coder works on a branch in its own worktree. Automatic review needs a change to inspect. A task marked as merged, a task outside Git or a branch with no work to review skips that step.
2. **Review.** The reviewer reads the diff and returns a verdict. If the branch is already in its base but the merge has yet to be recorded, Timon can still find the coder's commits for review.
3. **Revise if needed.** A request for changes starts another coding round. The built-in limit is three rounds including the first. A third request for changes blocks the original task. An unreadable verdict blocks the review. See [How to resolve a blocked review](kanban.md#choose-the-pipeline).
4. **Merge.** A pass sends the branch to the merger for integration into its base. That base can be a job branch.
5. **Document.** If the project has a librarian, or a librarian belongs to no project, a documentation task follows the merge.

[Project roles](kanban.md#which-agent-and-model-run-a-task) determine who runs each step. The two other built-ins skip automatic review. In `code-self` the coder merges the branch and supplies the merge commit SHA. In `code-group` one final merge combines several coding tasks.

### How the job reaches the project

[Custom pipelines](kanban.md#custom-pipelines) can add a person's approval, a plugin step or a different review loop. A step can run once per task or once for the job.

The [integration setting](kanban.md#a-pipelines-integration) determines whether a task lands directly in the target or joins a job branch. Timon can keep that branch for later, merge it locally or open a [GitHub pull request](pull-requests.md). In the last case, you merge the pull request on GitHub.
