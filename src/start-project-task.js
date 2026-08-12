import alfy from 'alfy';
import { apiCall } from './utils/helpers.js';
import { notify } from './utils/notifications.js';

const vars = process.env;
const { projectId, projectName, projectBillable, taskId, taskName } = vars;
const note = process.argv[2] || '';

const workspaceId = alfy.config.get('workspaceId');

const url = `https://api.track.toggl.com/api/v9/workspaces/${workspaceId}/time_entries`;

const body = {
    workspace_id: Number(workspaceId),
    project_id: Number(projectId),
    ...(taskId ? { task_id: Number(taskId) } : {}),
    start: new Date().toISOString(),
    duration: -1,
    created_with: 'alfred-toggl',
    description: note,
    // inherit the project's 'billable by default' setting, which Toggl only
    // applies in its own clients – entries created through the API default to
    // non-billable unless the flag is sent explicitly
    billable: projectBillable === 'true'
};

try {
    const response = await apiCall(url, 'POST', body);

    if (response.duration < 0) {
        notify(
            'Toggl timer started!',
            taskName ? `${projectName}, ${taskName}` : projectName
        );
    }
} catch (error) {
    if (error.message.includes('RequestError: getaddrinfo ENOTFOUND')) {
        notify(
            'Failed to start Toggl timer.',
            'Check your network connection and try again.'
        );
    } else {
        notify(error.message);
    }
}
