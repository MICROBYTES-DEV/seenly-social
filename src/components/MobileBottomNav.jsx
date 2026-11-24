/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * @copyright (c) 2026 Microbytes / Seenly Social.
 * @notice The core backend services, algorithms, and databases are proprietary.
 * This client is designed to interface exclusively with the official Seenly infrastructure.
 */

export const MobileBottomNav = ({ items, activeKey, onNavigate }) => {
  return (
    <nav className="mobile-nav" aria-label="Primary mobile navigation">
      {items.map((item) => (
        <a
          key={item.key}
          href={item.path}
          className={`mobile-nav-item ${activeKey === item.key ? 'active' : ''}`}
          onClick={(e) => { e.preventDefault(); onNavigate(item.path); }}
          aria-current={activeKey === item.key ? 'page' : undefined}
          style={{ textDecoration: 'none', color: 'inherit' }}
        >
          <span className="mobile-nav-icon-wrap">
            <span className="mobile-nav-icon">{item.icon}</span>
          </span>
          <span className="mobile-nav-label">{item.label}</span>
        </a>
      ))}
    </nav>
  );
};
