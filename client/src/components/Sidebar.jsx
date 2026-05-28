import { NavLink } from 'react-router-dom';

const Icon = ({ d }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

const IconHome     = () => <Icon d="M3 11l9-8 9 8M5 10v10h14V10" />;
const IconList     = () => <Icon d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />;
const IconPlus     = () => <Icon d="M12 5v14M5 12h14" />;
const IconUpload   = () => <Icon d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M12 18v-6M9 15l3-3 3 3" />;
const IconChart    = () => <Icon d="M3 3v18h18M7 14l4-4 4 4 5-5" />;
const IconGear     = () => <Icon d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-3a7.4 7.4 0 0 0-.1-1.4l2-1.6-2-3.4-2.4.9a7 7 0 0 0-2.4-1.4L14 2h-4l-.5 2.6a7 7 0 0 0-2.4 1.4L4.7 5l-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.8l-2 1.6 2 3.4 2.4-.9a7 7 0 0 0 2.4 1.4L10 22h4l.5-2.6a7 7 0 0 0 2.4-1.4l2.4.9 2-3.4-2-1.6c.1-.4.1-.9.1-1.4Z" />;

const navItems = [
  { to: '/',             label: 'Dashboard',       Icon: IconHome,  end: true },
  { to: '/transactions', label: 'Transactions',    Icon: IconList },
  { to: '/add',          label: 'Add Transaction', Icon: IconPlus, accent: true },
  { to: '/upload',       label: 'Upload Statement',Icon: IconUpload },
  { to: '/pl',           label: 'P&L Statement',   Icon: IconChart },
  { to: '/settings',     label: 'Settings',        Icon: IconGear },
];

export default function Sidebar() {
  return (
    <aside className="w-60 shrink-0 bg-navy text-white flex flex-col h-screen sticky top-0">
      <div className="px-6 py-6 border-b border-white/10">
        <div className="text-xl font-bold tracking-tight">AgentBooks</div>
        <div className="text-xs text-white/60 mt-0.5">MREA P&amp;L Tracker</div>
      </div>
      <nav className="flex-1 py-4 px-2">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              [
                'flex items-center gap-3 px-4 py-2.5 rounded-md mx-1 my-0.5 text-sm transition-colors',
                isActive
                  ? 'bg-white/10 text-white font-semibold'
                  : 'text-white/70 hover:bg-white/5 hover:text-white',
                item.accent ? 'text-kwred-400 hover:text-white hover:bg-kwred/30' : '',
              ].join(' ')
            }
          >
            <item.Icon />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="px-6 py-4 border-t border-white/10 text-xs text-white/40">
        Built for KW Arizona Living Realty
      </div>
    </aside>
  );
}
