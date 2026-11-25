/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * @copyright (c) 2026 Microbytes / Seenly Social.
 * @notice The core backend services, algorithms, and databases are proprietary.
 * This client is designed to interface exclusively with the official Seenly infrastructure.
 */

import { generateOfflineAvatar } from '../components/demoData';

export const getAvatarUrl = (id, name) => {
  const seedName = name || 'User';
  return generateOfflineAvatar(seedName);
};
