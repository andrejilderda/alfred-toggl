import alfy from 'alfy';

import { alfredError } from './utils/errors.js';
import { apiCall } from './utils/helpers.js';
import { getToday, getTomorrow, roundTime, formatTime, entryHours } from './utils/time.js';

const today = getToday();
const tomorrow = getTomorrow();
const workspaceId = alfy.config.get('workspaceId') || '';

// end_date is exclusive, so use tomorrow's date to include all of today's entries
const url = `https://api.track.toggl.com/api/v9/me/time_entries?start_date=${today}&end_date=${tomorrow}&meta=true`;

const action = process.argv[3] || ''; // toggle|note|adjust
const actionPrefix = action === 'note' ? 'Add note: ' : '';

try {
    const timeEntries = await apiCall(url, 'GET');

    const items = timeEntries.map(entry => {
        const isRunning = entry.duration < 0;
        const hours = roundTime(entryHours(entry));
        const notes = `${entry.description ? ' - ' + entry.description : ' '}`;
        const timeRange = `${formatTime(entry.start)}–${isRunning ? 'now' : formatTime(entry.stop)}`;
        const variables = {
            action: action,
            taskId: entry.id,
            taskTitle: entry.project_name || '(No project)',
            taskName: entry.task_name || '',
            taskNotes: entry.description ? entry.description : '',
            taskClientName: entry.client_name || '',
            taskHours: hours,
            projectId: entry.project_id || '',
            entryTaskId: entry.task_id || '',
            entryStart: entry.start,
            entryStop: entry.stop || '',
            entryDuration: entry.duration,
            entryBillable: entry.billable ? 'true' : '',
            stopRestart: `${isRunning ? 'stop' : 'restart'}`,
            requestMethod: 'PATCH'
        };

        let item = {
            title: `${actionPrefix}${entry.project_name || '(No project)'}`,
            subtitle: `${entry.client_name || ''}, ${entry.task_name || ''} · ${timeRange} (${hours} hours${notes})`,
            variables: {
                ...variables
            },
            icon: {
                path: `${isRunning ? 'src/icons/stop.png' : 'src/icons/start.png'}`
            },
            mods: {}
        };

        if (isRunning) item.uid = '0';

        if (action === 'note') {
            item.icon = {
                path: `${isRunning ? 'src/icons/note-active.png' : 'src/icons/note-inactive.png'}`
            };
        }

        if (action === 'toggle') {
            item.mods.alt = {
                subtitle: 'Delete this task...',
                variables: {
                    taskId: entry.id,
                    requestMethod: 'DELETE'
                },
                icon: {
                    path: 'src/icons/remove.png'
                }
            };
        }

        if (action === 'note') {
            item.mods.alt = {
                subtitle: `Overwrite note...`,
                variables: {
                    overwriteNote: 'true',
                    ...variables,
                    taskNotes: ''
                }
            };
        }

        return item;
    });

    const totalTimeToday = timeEntries.reduce((acc, entry) => acc + entryHours(entry), 0);

    if (!timeEntries.length) {
        items.push({
            uid: 123456789,
            title: `No timers yet today. Start one?`,
            subtitle: `Press 'Enter' to select a new timer...`,
            autocomplete: 'hnew',
            valid: true,
            icon: { path: 'src/icons/start-new.png' },
            variables: {
                goTo: 'newTask'
            }
        });
    }

    items.push({
        title: `Total: ${roundTime(totalTimeToday)}`,
        valid: false,
        icon: { path: 'src/icons/total.png' }
    });

    alfy.output(items);
} catch (error) {
    alfredError(error, `Failed to list today's timers.`);
}
