import fs from 'fs';
import path from 'path';
import os from 'os';

const HERMES_DIR = path.resolve(process.env.HERMES_DIR || path.join(os.homedir(), '.hermes'));
const PROFILES_DIR = path.resolve(process.env.HERMES_PROFILES_DIR || path.join(HERMES_DIR, 'profiles'));

/**
 * Check if central gateway is active by reading gateway_state.json
 */
export function readGatewayState() {
  const statePath = path.join(HERMES_DIR, 'gateway_state.json');
  try {
    const raw = fs.readFileSync(statePath, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * Check if a specific profile has recent activity (< 24h)
 */
export function hasRecentActivity(profileName) {
  const logDir = path.join(PROFILES_DIR, profileName, 'logs');
  try {
    if (!fs.existsSync(logDir)) return false;
    const files = fs.readdirSync(logDir).filter(f => f.endsWith('.log'));
    if (files.length === 0) return false;
    const latest = files.sort().pop();
    const stats = fs.statSync(path.join(logDir, latest));
    const ageMs = Date.now() - stats.mtimeMs;
    return ageMs < 24 * 60 * 60 * 1000; // 24h
  } catch {
    return false;
  }
}

/**
 * Check if a profile has any sessions in state.db
 */
export function hasSessions(profileName) {
  const dbPath = path.join(PROFILES_DIR, profileName, 'state.db');
  try {
    const stats = fs.statSync(dbPath);
    return stats.size > 4096; // More than just an empty DB header
  } catch {
    return false;
  }
}

/**
 * Check if a profile has config.yaml (profile exists and is configured)
 */
export function profileExists(profileName) {
  const configPath = path.join(PROFILES_DIR, profileName, 'config.yaml');
  try {
    return fs.existsSync(configPath);
  } catch {
    return false;
  }
}

/**
 * Get online status for all profiles
 * Uses gateway_state.json if available (centralized gateway),
 * otherwise falls back to per-profile activity detection.
 */
export function getAgentsWithStatus(profileNames) {
  const gatewayState = readGatewayState();
  const gatewayRunning = gatewayState?.gateway_state === 'running';

  return profileNames.map(name => {
    const exists = profileExists(name);
    if (!exists) return null;

    const active = hasRecentActivity(name) || hasSessions(name);
    const online = gatewayRunning || active; // Gateway running = all profiles online
    const status = active ? 'active' : (gatewayRunning ? 'available' : 'offline');

    return { name, online, status, model: 'free-contas', provider: 'custom' };
  }).filter(Boolean);
}

/**
 * Quick check: is the central gateway active?
 */
export function isGatewayActive() {
  const state = readGatewayState();
  return state?.gateway_state === 'running';
}
