import alfy from 'alfy';
import { alfredError } from './utils/errors.js';
import { apiCall } from './utils/helpers.js';

const url = 'https://api.track.toggl.com/api/v9/me?with_related_data=true';

const clientNameById = (clients, clientId) =>
    clients.find(client => client.id === clientId)?.name || '';

const formatOutput = (clients, tasksByProject) => project => {
    const projectTasks = tasksByProject[project.id] || [];

    return {
        uid: project.id,
        title: `${project.name}, ${clientNameById(clients, project.client_id)}`,
        subtitle: projectTasks.length ? 'View available tasks' : 'Start this project',
        variables: {
            projectId: project.id,
            projectName: project.name,
            projectBillable: project.billable ? 'true' : '',
            tasks: JSON.stringify(projectTasks)
        },
        icon: {
            path: 'src/icons/start-new.png'
        }
    };
};

try {
    const { projects = [], clients = [], tasks = [] } = await apiCall(url, 'GET');

    const tasksByProject = tasks
        .filter(task => task.active)
        .reduce((acc, task) => {
            (acc[task.project_id] ||= []).push(task);
            return acc;
        }, {});

    const items = alfy.inputMatches(projects, 'name')
        .filter(project => project.active)
        .map(formatOutput(clients, tasksByProject));

    alfy.output(items);
} catch (error) {
    alfredError(error, 'Failed to list projects.');
}
