import alfy from 'alfy';
import { apiCall } from './utils/helpers.js';
import { notify } from './utils/notifications.js';

const vars = process.env;
const {
    action,
    goTo,
    taskId,
    taskNotes,
    taskTitle,
    taskName,
    requestMethod,
    taskHours,
    projectId,
    entryTaskId,
    entryStart,
    entryStop,
    entryDuration,
    entryBillable
} = vars;
const stopRestart = vars.stopRestart || '';

const workspaceId = alfy.config.get('workspaceId');
const baseUrl = `https://api.track.toggl.com/api/v9/workspaces/${workspaceId}/time_entries`;
const isRunning = Number(entryDuration) < 0;
// these are full PUTs/POSTs, so the flag has to be sent back or Toggl resets
// the entry to non-billable
const isBillable = entryBillable === 'true';

const buildBasePayload = () => ({
    workspace_id: Number(workspaceId),
    project_id: projectId ? Number(projectId) : null,
    task_id: entryTaskId ? Number(entryTaskId) : null,
    start: entryStart,
    duration: isRunning ? -1 : Number(entryDuration),
    description: taskNotes || '',
    created_with: 'alfred-toggl',
    billable: isBillable,
    ...(!isRunning && entryStop ? { stop: entryStop } : {})
});

const formatNote = () => {
    const prevNote = taskNotes || '';
    const newNote = process.argv[2];
    const bulletRegex = /^(\*|•|-|–)\s?/g;
    const match = newNote.match(bulletRegex);

    // Convert any bullets (dash and en-dashes to '– ' and asterisks and bullets to '• ')
    const bulletChar = !match
        ? ''
        : match[0].trim() === '*' || match[0].trim() === '•'
        ? '• '
        : '– ';

    const newNoteFormatted = newNote.replace(bulletRegex, bulletChar);

    const noteFormatted = !prevNote.length
        ? newNoteFormatted
        : bulletChar
        ? `${prevNote}\n${newNoteFormatted}`
        : `${prevNote}\n\n${newNoteFormatted}`;

    return noteFormatted.trim();
};

// bail when user is 'redirected' to other command
if (goTo) {
    process.exit(0);
}

try {
    if (requestMethod === 'DELETE') {
        await apiCall(`${baseUrl}/${taskId}`, 'DELETE');
        notify('Toggl timer deleted!');
    } else if (action === 'note') {
        const response = await apiCall(`${baseUrl}/${taskId}`, 'PUT', {
            ...buildBasePayload(),
            description: formatNote()
        });
        notify('Toggl note updated!', response.description);
    } else if (action === 'adjust-timer') {
        const durationSeconds = Math.round(Number(taskHours) * 3600);

        if (isRunning) {
            // keep the timer running: shift its start time so the elapsed
            // duration matches the requested hours, instead of stopping it
            const newStart = new Date(Date.now() - durationSeconds * 1000).toISOString();
            await apiCall(`${baseUrl}/${taskId}`, 'PUT', {
                ...buildBasePayload(),
                start: newStart,
                duration: -1
            });
            notify('Toggl timer adjusted!', `Hours: ${(durationSeconds / 3600).toFixed(2)} (still running)`);
        } else {
            const stop = new Date(Date.parse(entryStart) + durationSeconds * 1000).toISOString();
            const response = await apiCall(`${baseUrl}/${taskId}`, 'PUT', {
                ...buildBasePayload(),
                duration: durationSeconds,
                stop
            });
            notify('Toggl timer adjusted!', `Hours: ${(response.duration / 3600).toFixed(2)}`);
        }
    } else if (stopRestart === 'stop') {
        await apiCall(`${baseUrl}/${taskId}/stop`, 'PATCH');
        notify('Toggl timer stopped!', `${taskTitle || ''}${taskName ? ', ' + taskName : ''}`);
    } else if (stopRestart === 'restart') {
        await apiCall(baseUrl, 'POST', {
            workspace_id: Number(workspaceId),
            project_id: projectId ? Number(projectId) : null,
            task_id: entryTaskId ? Number(entryTaskId) : null,
            start: new Date().toISOString(),
            duration: -1,
            created_with: 'alfred-toggl',
            description: taskNotes || '',
            billable: isBillable
        });
        notify('Toggl timer started!', `${taskTitle || ''}${taskName ? ', ' + taskName : ''}`);
    } else {
        notify('Toggl timer updated!');
    }
} catch (error) {
    notify(
        'Failed to update task.',
        'Check your network connection and try again.'
    );
}
