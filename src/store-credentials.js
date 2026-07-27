import alfy from 'alfy';
import { notify } from './utils/notifications.js';
import { apiCallWithToken, storeToken, deleteToken } from './utils/helpers.js';

const token = process.env.token.trim();

// delete previous API token the user might have saved before
await deleteToken();

try {
    await storeToken(token);

    const user = await apiCallWithToken('https://api.track.toggl.com/api/v9/me', token);
    alfy.config.set('userId', user.id);
    alfy.config.set('workspaceId', user.default_workspace_id);

    notify(
        'All setup!',
        'Type ‘hvn’ to list projects and start a new timer.'
    );
} catch (error) {
    if (error.message.match(/already exists/)) {
        notify('Remove the previously saved Toggl API token from the Keychain and try again.');
    } else if (error.message.includes('403') || error.message.includes('Forbidden')) {
        notify('Invalid Toggl API token. Please check the token and try again.');
    } else {
        notify(error.message);
    }
}
