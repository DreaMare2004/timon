/*
 * timon-job-run: runs one program inside a Windows Job Object that ends every
 * process of the launch, whatever happens to it.
 *
 *   timon-job-run.exe -- <application> <command line>
 *   timon-job-run.exe --version
 *
 * <application> is the absolute path of the program (CreateProcess's
 * lpApplicationName: no search, no current folder first). <command line> is
 * the complete line the program receives, its own name first, exactly as the
 * daemon would have handed it to CreateProcess (orchestrator/src/host/
 * job-run.ts builds it).
 *
 * Why a launcher: a process must enter the job before it runs, or a child it
 * creates first escapes the job. Node cannot start a process suspended, so the
 * daemon cannot do it itself (docs/KILL-TREE.md).
 *
 *   1. a job with JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE and no breakaway allowed:
 *      CREATE_BREAKAWAY_FROM_JOB fails for every process inside;
 *   2. CreateProcess(CREATE_SUSPENDED), AssignProcessToJobObject, ResumeThread;
 *   3. wait for the program, TerminateJobObject for what it left running,
 *      exit with its exit code.
 *
 * Only this launcher holds the job's handle. Killed (`taskkill /F` at the
 * caller's deadline), or killed with the daemon (libuv keeps every child of
 * the daemon in its own kill-on-close job), its handle closes and Windows
 * ends every process of the job.
 *
 * Standard handles: the program inherits the launcher's, so its output goes
 * straight to the daemon's pipes. Nothing else the launcher holds is
 * inheritable.
 *
 * Exit codes of its own: 125 when the job could not be set up (nothing of the
 * program ran: the daemon may run it without the launcher), 127 when the
 * program could not be started. Both write one line starting with
 * "timon-job-run: " to stderr.
 */
#define WIN32_LEAN_AND_MEAN
#ifndef UNICODE
#define UNICODE
#endif
#ifndef _UNICODE
#define _UNICODE
#endif
#include <windows.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <wchar.h>

#define TIMON_JOB_RUN_VERSION "1"
#define EXIT_SETUP 125
#define EXIT_START 127

static void say(const char *step, DWORD error)
{
    fprintf(stderr, "timon-job-run: %s failed (error %lu)\n", step, (unsigned long)error);
    fflush(stderr);
}

static void usage(void)
{
    fprintf(stderr, "timon-job-run: usage: timon-job-run -- <application> <command line>\n");
    fflush(stderr);
}

static HANDLE create_job(void)
{
    HANDLE job = CreateJobObjectW(NULL, NULL);
    if (job == NULL) {
        say("CreateJobObject", GetLastError());
        return NULL;
    }
    JOBOBJECT_EXTENDED_LIMIT_INFORMATION limits;
    ZeroMemory(&limits, sizeof limits);
    /* No JOB_OBJECT_LIMIT_BREAKAWAY_OK nor SILENT_BREAKAWAY_OK: nothing leaves. */
    limits.BasicLimitInformation.LimitFlags = JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE;
    if (!SetInformationJobObject(job, JobObjectExtendedLimitInformation, &limits, sizeof limits)) {
        say("SetInformationJobObject", GetLastError());
        CloseHandle(job);
        return NULL;
    }
    return job;
}

int wmain(int argc, wchar_t **argv)
{
    if (argc == 2 && wcscmp(argv[1], L"--version") == 0) {
        printf("timon-job-run %s\n", TIMON_JOB_RUN_VERSION);
        return 0;
    }
    if (argc != 4 || wcscmp(argv[1], L"--") != 0 || argv[2][0] == L'\0' || argv[3][0] == L'\0') {
        usage();
        return EXIT_SETUP;
    }
    const wchar_t *application = argv[2];
    /* CreateProcessW may write into the command line: it gets its own copy. */
    size_t length = wcslen(argv[3]);
    wchar_t *command = (wchar_t *)calloc(length + 1, sizeof(wchar_t));
    if (command == NULL) {
        say("allocation", ERROR_NOT_ENOUGH_MEMORY);
        return EXIT_SETUP;
    }
    memcpy(command, argv[3], length * sizeof(wchar_t));

    HANDLE job = create_job();
    if (job == NULL) {
        free(command);
        return EXIT_SETUP;
    }

    STARTUPINFOW startup;
    ZeroMemory(&startup, sizeof startup);
    startup.cb = sizeof startup;
    startup.dwFlags = STARTF_USESTDHANDLES;
    startup.hStdInput = GetStdHandle(STD_INPUT_HANDLE);
    startup.hStdOutput = GetStdHandle(STD_OUTPUT_HANDLE);
    startup.hStdError = GetStdHandle(STD_ERROR_HANDLE);
    PROCESS_INFORMATION child;
    ZeroMemory(&child, sizeof child);

    if (!CreateProcessW(application, command, NULL, NULL, TRUE, CREATE_SUSPENDED, NULL, NULL, &startup, &child)) {
        say("CreateProcess", GetLastError());
        CloseHandle(job);
        free(command);
        return EXIT_START;
    }
    free(command);

    if (!AssignProcessToJobObject(job, child.hProcess)) {
        /* Still suspended: it has run nothing, and it never will. */
        say("AssignProcessToJobObject", GetLastError());
        TerminateProcess(child.hProcess, EXIT_SETUP);
        WaitForSingleObject(child.hProcess, INFINITE);
        CloseHandle(child.hThread);
        CloseHandle(child.hProcess);
        CloseHandle(job);
        return EXIT_SETUP;
    }
    if (ResumeThread(child.hThread) == (DWORD)-1) {
        say("ResumeThread", GetLastError());
        TerminateJobObject(job, EXIT_SETUP);
        CloseHandle(child.hThread);
        CloseHandle(child.hProcess);
        CloseHandle(job);
        return EXIT_SETUP;
    }
    CloseHandle(child.hThread);

    WaitForSingleObject(child.hProcess, INFINITE);
    DWORD code = 1;
    if (!GetExitCodeProcess(child.hProcess, &code)) code = 1;
    /* What the program left running ends with it. */
    TerminateJobObject(job, 1);
    CloseHandle(child.hProcess);
    CloseHandle(job);
    return (int)code;
}
