import alfy from 'alfy';
import { alfredError } from './utils/errors.js';
import { apiCall } from './utils/helpers.js';
import { getToday, getTomorrow, roundTime, entryHours } from './utils/time.js';

const today = getToday();
const tomorrow = getTomorrow();

const url = `https://api.track.toggl.com/api/v9/me/time_entries?start_date=${today}&end_date=${tomorrow}&meta=true`;

try {
    const timeEntries = await apiCall(url, 'GET');

    const byProject = timeEntries.reduce((acc, entry) => {
        const key = entry.project_id || 'none';

        if (!acc[key]) {
            acc[key] = {
                projectName: entry.project_name || '(No project)',
                clientName: entry.client_name || '',
                hours: 0,
                isRunning: false
            };
        }

        acc[key].hours += entryHours(entry);
        if (entry.duration < 0) acc[key].isRunning = true;

        return acc;
    }, {});

    const items = Object.values(byProject)
        .sort((a, b) => b.hours - a.hours)
        .map(project => ({
            title: project.projectName,
            subtitle: `${project.clientName ? project.clientName + ' · ' : ''}${roundTime(project.hours)} hours${project.isRunning ? ' (running)' : ''}`,
            valid: false,
            icon: {
                path: project.isRunning ? 'src/icons/stop.png' : 'src/icons/start.png'
            }
        }));

    if (!items.length) {
        items.push({
            title: 'No timers yet today.',
            valid: false,
            icon: { path: 'src/icons/total.png' }
        });
    }

    const totalHours = timeEntries.reduce((acc, entry) => acc + entryHours(entry), 0);

    items.push({
        title: `Total: ${roundTime(totalHours)}`,
        valid: false,
        icon: { path: 'src/icons/total.png' }
    });

    alfy.output(items);
} catch (error) {
    alfredError(error, `Failed to list today's summary.`);
}
