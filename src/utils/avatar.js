/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * @copyright (c) 2026 Microbytes / Seenly Social.
 * @notice The core backend services, algorithms, and databases are proprietary.
 * This client is designed to interface exclusively with the official Seenly infrastructure.
 */

export const getAvatarUrl = (id, name) => {
  const seedName = name || 'User';
  // Return a super clean, professional initial-based avatar
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(seedName)}&background=3A125E&color=fff&bold=true&size=128`;
};
