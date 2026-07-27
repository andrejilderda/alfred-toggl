import alfy from 'alfy';
import { promisify } from 'util';
import { exec as execCallback, execFile as execFileCallback } from 'child_process';

const exec = promisify(execCallback);
const execFile = promisify(execFileCallback);

const KEYCHAIN_SERVICE = 'com.andrejilderda.toggl';
const KEYCHAIN_ACCOUNT = 'apitoken';

export const execute = async (command) => {
    const { stdout } = await exec(command);
    return stdout;
};

export const storeToken = async (token) => {
    await execFile('security', [
        'add-generic-password',
        '-a', KEYCHAIN_ACCOUNT,
        '-s', KEYCHAIN_SERVICE,
        '-w', token,
    ]);
};

export const deleteToken = async () => {
    await execFile('security', [
        'delete-generic-password',
        '-a', KEYCHAIN_ACCOUNT,
        '-s', KEYCHAIN_SERVICE,
    ]).catch(() => {});
};

const getToken = async () => {
    const { stdout } = await execFile('security', [
        'find-generic-password',
        '-a', KEYCHAIN_ACCOUNT,
        '-s', KEYCHAIN_SERVICE,
        '-w',
    ]);
    return stdout.trim();
};

/**
 * calls the Toggl API and returns a promise with the JSON result
 *
 * @param {string} url
 * @param {string} method HTTP request method
 * @param {object} [body] JSON body for POST/PUT requests
 * @returns {promise}
 */
export const apiCall = async (url, method, body) => {
    const token = await getToken();
    const basicAuth = Buffer.from(`${token}:api_token`).toString('base64');

    return alfy.fetch(url, {
        method,
        headers: {
            'Authorization': `Basic ${basicAuth}`,
            'Content-Type': 'application/json',
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
    });
};

/**
 * calls the Toggl API using a raw token, used before the token is stored/confirmed
 *
 * @param {string} url
 * @param {string} token
 * @returns {promise}
 */
export const apiCallWithToken = async (url, token) => {
    const basicAuth = Buffer.from(`${token}:api_token`).toString('base64');

    return alfy.fetch(url, {
        headers: {
            'Authorization': `Basic ${basicAuth}`,
        },
    });
};

// pretty print JSON
export const prettyJSON = (json) => JSON.stringify(json, null, '\t');
