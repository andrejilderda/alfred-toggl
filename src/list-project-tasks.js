import alfy from 'alfy';
import { alfredError } from './utils/errors.js';

const vars = process.env;
const { tasks } = vars;

try {
    const items = alfy
        .inputMatches(JSON.parse(tasks), 'name')
        .map(task => ({
            uid: task.id,
            title: task.name,
            subtitle: 'Start this task',
            variables: {
                taskId: task.id,
                taskName: task.name
            },
            icon: {
                path: 'src/icons/start.png'
            }
        }));

    alfy.output(items);
} catch (error) {
    alfredError(error, 'Failed to list project tasks.');
}
