---
title: First run
sidebar_position: 8
---

1. Open Timon. On the very first launch, the window opens in the colours of the welcome screen and stays quiet until it is ready (a small spinner appears if it takes a while). On later launches, the desktop app shows a **Starting Timon…** screen with the current step while it starts. If the interface never answers, the screen says so. When there is no configuration file, the setup screen checks the machine and presents the initial configuration flow. On a fresh install, a welcome screen comes first. These screens follow your system's light or dark mode; the switch in the top-right corner changes it at once, and the account you create keeps that choice. Next to it on the welcome screen, a **3D** / **2D** switch picks how the mascots are drawn: the falling mascots change at once, **3D** is the default, and the account you create keeps that choice (it is the same setting as **Settings → Appearance → Mascot style**). In 3D, the mascots turn their heads as they tumble, towards where they fly or where you drag them, and nod as they land (not with reduced motion turned on). If your browser cannot draw in 3D (WebGL2 turned off or missing), the switch stays on **2D** and says why. Pick your language on the roller, each shown with its flag (the screen switches as soon as the roller stops on it, and the next screens follow), then click **Continue**. **Create your local account** comes next, on one screen: your first name (optional — your agents call you by it), your email and a password typed twice (at least 8 characters, nothing more required). The terms of use and the privacy policy are linked just above the button: creating the account accepts them. **Create my account** emails a 6-digit code to that address: type it and the account is created. **Resend** opens after 60 seconds, and **Change email** brings back the form as you filled it. This needs an internet connection; without one, create the account from a terminal (see [Without an internet connection](#without-an-internet-connection)). Timon only collects your email, in case you want to reset your password; the account you create stays local. If the web interface is reachable from the network (a server, a VPS), the form also asks for a one-time *Setup token*: run `timon setup-token` on that machine and paste the result.
2. Install missing required tools and authenticate your chosen CLI backend. If an action requires elevated rights, setup gives you the command to run yourself. When a CLI backend (Claude, Codex, Grok or Copilot) already works on your machine, setup does not show the backend list at all. Installed a tool yourself in a terminal? Click **Re-detect** in the **Prerequisites** panel — no need to close the window or restart Timon; setup also checks again when you switch back to its window, and reloading the page keeps the paths and choices you had entered.
3. Timon installs its background service on its own while you create your account and choose your AI. A **Preparing Timon** card in the bottom-right corner follows it: background service, local database, built-in browser, and the search for your AIs; it ends on **Timon is ready**. Windows asks for administrator approval and macOS may ask for your password while this happens: accept to let Timon keep working when its window is closed. The service runs while you are logged in; to keep Timon working after you log out, change it in **Settings › System › Installation** (see [Running in the background](background.md#choose-whether-timon-keeps-running-when-you-log-out)). If the service is refused, the card says why, gives the command to run yourself when there is one, and offers **Try again** and **Open the repair screen** (the former setup screen, where the service can also be installed with a button); the account and AI steps keep working meanwhile. Creating your agent waits for the service: in the desktop app, Timon then briefly shows **Restarting Timon…** while it moves onto the service, and continues with your main agent. Linux without systemd runs in the labelled portable mode: Timon works while the app is open.
4. Save the initial configuration. Free runs without a licence key, registration or activation, and includes every feature and plugin for one account, except replacing the whole interface with a third-party layout (White Label), which needs a licence that includes it. Creating your account asks for no key: enter one later in **Settings › Profile › License key**, only when you need additional user accounts.
5. Open **Agents**, select an available agent and send a small request in Chat, such as asking it to describe the files in its working directory.

On a server without a display, create the account from the terminal with `timon init` instead, then open the web interface to continue from the next step: see [Run Timon on a headless server](headless-server.md#2-create-your-account-first).

After you create your account, **Choose your AI** shows four AIs under the names you know, with the program Timon runs for each in small: **Claude** (Claude Code), **ChatGPT** (Codex), **GitHub Copilot** (Copilot CLI) and **Google Gemini** (Antigravity). Any other AI already on this computer is listed below them. Select **See more** for the rest, Ollama included. Your choice sets your main agent’s AI and model.

- **An AI is connected**: it is already selected. Click **Continue**, or select another one first.
- **An AI is installed but not connected**: click **Sign in** on its row.
- **No AI yet**: install one you have an account for, run a model on this computer with **Ollama**, or click **Continue without AI** and connect one later.

**Continue without AI** shows whenever no AI is selected, so you can finish setup first. Your agent does not answer until you connect an AI, in Settings › AI models › Providers or with **Choose another AI** on the welcome.

Some tools (Grok, GitHub Copilot, Pi) cannot tell Timon whether you are signed in. They are never selected for you: once you are signed in, click **Already signed in? Use …** under the row. opencode has nothing to sign in to first: once it is installed, click **Select**. The row then names the model your agent will use; you can change it later. If you already use **OpenCode 2.x**, Timon leaves it in place and cannot run your agent on it: choose another AI or [keep both versions](../usage/opencode.md#set-it-up).

**Ollama** is a row like the others. It can be selected once it is running, has a downloaded model that can chat (cloud and embedding models do not count) and the Codex CLI is installed: the row says what is missing. See [Ollama on this computer](../usage/add-a-provider.md#ollama-on-this-computer).

**Back** returns to the welcome screen, where you can still change the language: your account is already made, so its screen does not open again. When you come **Back** to this list from a later screen, the AI you picked is still selected. At the bottom, one line says that anonymous usage statistics are sent: they are on by default, and **Turn them off** switches them off at once, with a message saying where to turn them back on (Settings › System › Privacy). Nothing has to be ticked to continue; see [Privacy and what Timon sends](../usage/privacy.md#usage-statistics).

Next, **Who do you use Timon for?** is an optional question with three answers: **For me**, **For my team or company**, or **For my agency or my clients**. **Continue** goes on whether you answer or not. An installation that is already set up does not show this screen; you can answer, or change your answer, in **Settings › License** and **Settings › Profile**.

The agency answer carries a **Partner program** badge. Choosing it shows what agencies get (early access to the agency offers and a direct line to the team, and a place in the partner program) and an **Apply to the partner program** button. The button opens a side panel with the same form as on the website: agency name, first name, last name, email address (your account's, which you can change), phone (optional), country (preselected from your language when it points to one) and message (optional), then an unticked box to agree that Timon uses this information for your application. **Send the application** checks the form and sends it; the screen then reads **Application sent**. If the partner service cannot be reached, Timon keeps the application and sends it as soon as it can: setup goes on meanwhile. Nothing is sent unless you fill in the panel and tick the box yourself: see [the partner program application](../usage/privacy.md#the-partner-program-application).

If your session expires while you’re setting up your agent, Timon asks you to sign in again. Sign in with the same account in the same tab to return to your draft.

Under **What will it do?**, pick **Personal assistant**, **Code partner**, **Watch and research**, **Writer**, or keep **Custom** to describe your own task. Your choice gives your main agent working instructions and changes the accessory it holds. Every preset tells it to ask before sending, publishing or buying. The permission settings stay the same.

Edit the suggested name or use **Surprise me** to draw a new name, shape and colour together. Pick from seven shapes and eight colours below the live preview. Switching jobs keeps the name and any look you picked, and so does reloading the page in the same tab. Select **Bring … to life** to open the **TIMs** page. Later, the **Avatar** tab in the agent editor lets you choose eyes, accessories and a custom colour. Switch between 2D and 3D in **Settings → Appearance → Mascot style**.

On that list (and on the **Your AIs** step when setup opens it directly), each AI tool Timon works with has a row (Claude Code, Codex, Grok, Copilot CLI, opencode, Hermes, Pi, Antigravity), the same row as in Settings › AI models › Providers: its logo, its name and one status line (not downloaded, not connected, available on this computer, account connected). Each row has a single button. **Install and sign in** runs the vendor's official installer for you — no Node.js needed — and, once the tool is on your computer, starts its sign-in by itself. While it installs, which can take a few minutes, the row says so; if the install fails, the row says why and gives the command to paste into a terminal. If the installer succeeds but Timon still cannot find the program (on Windows, a PATH not refreshed yet), the row says so and gives its button back: restart Timon, or set the program's path on the provider's page. A tool with no installer Timon can run on your system links to its vendor's installation page. A tool already installed shows **Sign in**. Signing in copies the tool's sign-in command and shows it under the row (or types it in Timon's terminal when one is open): paste it into a new terminal, press Enter, sign in through your browser, then come back to Timon: it checks again on its own (or click **Refresh**). Claude needs no terminal: its **Sign in**, or the end of its install, opens a dialog with the sign-in page to open, then a field for the code that page shows (paste it with **Ctrl+V**, **Cmd+V** on macOS, or a right click › **Paste**); Timon keeps that sign-in in its own folder. When Claude Code is already signed in in a terminal, Timon uses that sign-in as it is. On macOS, fenced missions cannot renew that sign-in and it can end up revoked: create the long-lived token, or sign in from the app ([Troubleshooting](troubleshooting.md#macos-the-claude-sign-in-of-the-terminal-is-revoked)). A long-lived token, valid for a year, lets missions run without ever renewing the sign-in: create it later on Claude's page in Settings › AI models › Providers. Paths, versions, updates and security authorizations are not part of this step: they are on each provider's page in Settings › AI models › Providers (see [A provider's program](../usage/settings.md#a-providers-program)).

Once created, your main agent — your first TIM — welcomes you on the **TIMs** page: the list of your TIMs on the left, its conversation on the right, already open. One question is there as soon as the page opens, in the language you picked on the welcome screen: a card with three choices and a field for your own words. You can also answer in the message box. Timon asks this question itself, so no AI runs until you answer; your answer then shows in the conversation while your agent gets to work on it. It does not ask again what you just told Timon (your language, its name and look). If your choice is not enough to start (which email, which list), it asks for that one detail, then does the work. You read its first result while it writes it, once it has stopped thinking. The choices depend on what you chose the agent for:

- **Personal assistant**: plan your week, sort a jumbled to-do list or prepare a meeting. It answers with the plan, the sorted list or the agenda, priorities first.
- **Code partner**: the demo project, a folder on your computer, or a small web page if you have no project yet. It adds the project to Timon itself, reads it without changing anything, explains it and suggests one improvement. It makes that change only if you say yes. For the web page, it asks what it is about and in which folder to create it: nothing is created before you agree.
- **Watch and research**: artificial intelligence at work, the news of your line of work, your competitors, or any topic you type. It searches the web and gives you a first digest with links to its sources, then offers to do it every morning: a card in the conversation shows the routine, and it starts once you click **Turn on**. With **Not now**, it stays saved switched off in the **Triggers** page (see [Triggers](../usage/triggers.md#for-agents)). If the AI you chose has no web search, it says so at once and offers to work from a page or a text you give it, or to use another AI; it then offers no routine.
- **Writer**: a delicate email, a LinkedIn post or the minutes of a meeting. It gives you a first complete text.
- **Custom**, or an agent made without choosing: write an email, organise your week, or see what it can do. It starts on whatever you ask.

It writes its character (its *SOUL*) from the card you made, after that first result. You can also ask it for another TIM, for a team on a project, or for something at a set time: it creates nothing before your yes.

After that first result the rest of Timon opens, and your main agent stays in the same conversation: keep talking to it. Until then, other pages bring you back to this welcome. If you reload the page or come back to the **TIMs** page later, the question, or the conversation your answer started, is still there, in every tab, until you start another one with your main agent. In a browser, nothing needs a restart at this point, unless setup saved a setting that Timon reads only at startup (the path of a CLI typed on the setup page, for example): a banner at the top of the window then offers the restart once the welcome is over. The desktop app shows its own banner when it has to restart to finish setup. By default, Timon creates a dedicated working folder for the agent inside its workspace. If you already set a working folder, Timon keeps it. You can change its name, look, picture and instructions later from its page.

## If your AI does not answer

Your answer to the first question is kept. When the AI has to be installed or signed in to, the answer is sent by itself as soon as that is done; otherwise it leaves with **Try again**, or with the AI you pick instead.

Timon never replaces the AI you chose with another one. If it does not answer, the TIMs page says which AI failed, and why when Timon knows it: not signed in, usage limit reached, model no longer offered, service not responding, or program not found. **Try again** starts the same AI on the same model. **Choose another AI** opens the **Choose your AI** screen again, and its **Continue** brings you back to the welcome with the AI you picked there: your agent keeps its name, its look and its instructions. On that screen, the AI that failed says so and is not selected for you.

If the AI reaches its usage limit, even before its first reply, the card shows when you can try again if the provider gave a time. Timon may wait until then. Otherwise, **Try again** makes one new attempt immediately. If the limit still applies, the card comes back. Automatic work keeps its usual waiting period.

If the welcome was already underway, trying the same AI again continues that conversation. Simply returning to the page does not retry a blocked turn. Picking a different AI starts the welcome over and keeps your agent’s name, look and instructions.

Only if you chose no AI (**Continue without AI**) does Timon try the other AI tools installed on this computer by itself.

When the AI has to be signed in to or installed, its card is on that page too (every AI tool's card when Timon cannot tell which one failed). A card has one button. For Claude, **Sign in** opens the same dialog as setup: open the sign-in page, then paste the code it shows, no terminal needed. For the other tools, **Sign in** types the sign-in command in Timon's terminal or copies it, as during setup. The command itself stays in the card's **…** menu (**Show the sign-in command**), and only unfolds on its own when Timon could neither type nor copy it. On macOS, when the CLI only comes with the Claude or ChatGPT desktop app, the card reads **Desktop app — sign in**: nothing needs installing, **Sign in** signs in the copy the app ships, and the **…** menu offers **Install the standalone CLI** next to it. Where a tool was found on the computer is one more item of the same menu: **Show where it is installed**.

## Skip the welcome

**Skip the welcome**, just above the conversation, opens the rest of Timon at once: your main agent keeps the card you made, and its character can be written later from its page. A welcome you skipped is not reopened: the **TIMs** page then opens a new conversation with your main agent. When the conversation runs into trouble — its tools are refused, it is interrupted or stops, or the agent says nothing — a card takes its place, says what happened and puts **Skip the welcome** forward; when the conversation has stopped, it also offers **Restart the conversation**, which starts again from your first answer, and **Choose another AI**. If the TIMs page is not available on your install, the same welcome opens on the setup's repair screen instead.

The welcome starts automatically on a fresh installation, whether nightly backups are on or off. Once you finish the welcome, restarting Timon won't repeat it.

Watch the mission's activity and final response. For a custom agent, choose a real project directory and the backend/model from the available catalogue; see [Agents](../usage/agents.md).

## Without an internet connection

When the machine is offline, or Timon's email service does not answer, the account screen cannot send the code: it says why and shows the command to run instead. In a terminal on the same machine, as the account Timon runs under:

```bash
timon user create-admin
```

It asks for your first name, email and password (typed hidden, twice), creates the account without a code and does not touch the network. Then sign in to Timon with that email and password. The command only works before the first account exists; afterwards it points at `timon user reset-password`.

To script it, give the email and pipe the password; the password is never accepted as an argument, which would stay in your shell history:

```bash
printf '%s\n' "$TIMON_PASSWORD" | timon user create-admin --email you@example.com --name Ada --password-stdin
```

The email address stays unconfirmed, so **Forgot password** on the sign-in screen cannot send you a code yet. Confirm it later from your profile, once the machine is online: in **Profile**, under **Sign-in email**, **Confirm your address** › **Send the code**, then type the 6 digits you receive. Until then, recover a lost password with `timon user reset-password` (see [Troubleshooting](troubleshooting.md)).

## Confirm the setup

```bash
timon service status
timon doctor
timon backends
timon list
```

The first two diagnose installation; the latter two inspect available backends and agents. Match the CLI's target address to the instance you opened in the browser. See [Command-line interface](../usage/cli.md).

If the conversation does not start, inspect the mission's error before trying again. A missing CLI, missing authentication and an invalid working directory require different fixes; [Troubleshooting](troubleshooting.md) covers each.

To add user accounts, you need a pro licence and the Multi-user plugin: see [Several accounts](../usage/multi-user.md). Free does not require this step.
