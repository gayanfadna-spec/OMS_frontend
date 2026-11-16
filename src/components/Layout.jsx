import { useContext, useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import AuthContext from '../context/AuthContext';
import api from '../api/axios';
import { toggleChristmasSnow, getChristmasSnowState } from './SnowEffect';
import {
    LayoutDashboard,
    PlusCircle,
    ShoppingCart,
    Users,
    Package,
    BarChart3,
    LogOut,
    Menu,
    UserPlus,
    AlertTriangle,
    Moon,
    Sun,
    History
} from 'lucide-react';

const Layout = () => {
    const { user, logout } = useContext(AuthContext);
    const navigate = useNavigate();
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [currentTime, setCurrentTime] = useState(new Date());
    const [theme, setTheme] = useState(localStorage.getItem('theme') || 'dark');
    const [snowOn, setSnowOn] = useState(getChristmasSnowState);

    const handleToggleSnow = () => {
        const next = toggleChristmasSnow();
        setSnowOn(next);
    };

    useEffect(() => {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('theme', theme);
    }, [theme]);


    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentTime(new Date());
        }, 1000);
        return () => clearInterval(timer);
    }, []);

    // Check for pending edits
    const [pendingEditsCount, setPendingEditsCount] = useState(0);

    useEffect(() => {
        const checkPendingEdits = async () => {
            if (user) {
                try {
                    const { data } = await api.get('/orders/pending-edits-count');
                    setPendingEditsCount(data.count);
                } catch (error) {
                    console.error("Failed to check pending edits", error);
                }
            }
        };

        checkPendingEdits();
        const interval = setInterval(checkPendingEdits, 5000); // Poll every 5s
        return () => clearInterval(interval);
    }, [user]);


    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const toggleTheme = () => {
        setTheme(theme === 'dark' ? 'light' : 'dark');
    };

    const navItems = [
        { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
        { label: 'New Order', path: '/order/new', icon: PlusCircle },
        { label: 'Orders', path: '/orders', icon: ShoppingCart },
        { label: 'Products', path: '/products', icon: Package },
        { label: 'Customers', path: '/customers', icon: Users },
    ];

    if (user?.role === 'Admin' || user?.role === 'Super Admin' || user?.role === 'Agent') {
        navItems.push(
            { label: 'Reports', path: '/reports', icon: BarChart3 }
        );
    }

    if (user?.role === 'Admin' || user?.role === 'Super Admin') {
        navItems.push(
            { label: user.role === 'Super Admin' ? 'Users' : 'Agents', path: '/agents/new', icon: UserPlus }
        );
    }

    if (user?.role === 'Super Admin') {
        navItems.push(
            { label: 'Actions', path: '/actions', icon: History }
        );
    }

    const formatDate = (date) => {
        return date.toLocaleDateString('en-US', {
            weekday: 'short',
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };

    const formatTime = (date) => {
        return date.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
    };

    // ... (rest of the component)

    return (
        <div style={{ display: 'flex', height: '100vh', background: 'var(--bg-dark)' }}>
            {/* Sidebar */}
            <aside style={{
                width: sidebarOpen ? '260px' : '0px',
                background: 'var(--bg-card)',
                borderRight: '1px solid var(--glass-border)',
                display: 'flex',
                flexDirection: 'column',
                transition: 'width 0.3s ease',
                overflow: 'hidden',
                flexShrink: 0
            }}>
                <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
                    <div style={{
                        position: 'absolute',
                        top: '50%',
                        left: '50%',
                        transform: 'translate(-50%, -50%)',
                        width: '120px',
                        height: '60px',
                        background: 'var(--primary)',
                        filter: 'blur(40px)',
                        opacity: theme === 'dark' ? 0.15 : 0.05,
                        borderRadius: '100%',
                        zIndex: 0,
                        pointerEvents: 'none'
                    }} />
                    <div style={{ position: 'relative', display: 'inline-block' }}>
                        {snowOn && (
                            <div style={{
                                position: 'absolute',
                                top: '-14px',
                                left: '8px',
                                fontSize: '1.4rem',
                                transform: 'rotate(-18deg)',
                                zIndex: 3,
                                userSelect: 'none',
                                pointerEvents: 'none'
                            }} title="Merry Christmas!">
                                🎅
                            </div>
                        )}
                        <img 
                            src="/logo.png" 
                            alt="Fadna OMS" 
                            style={{ 
                                maxWidth: '140px', 
                                height: 'auto', 
                                marginBottom: '0.5rem',
                                position: 'relative',
                                zIndex: 1,
                                filter: theme === 'dark' 
                                    ? 'drop-shadow(0 0 12px rgba(101, 189, 74, 0.4)) brightness(1.1)' 
                                    : 'drop-shadow(0 0 8px rgba(101, 189, 74, 0.2))',
                                transition: 'all 0.5s ease'
                            }} 
                        />
                    </div>
                    <div style={{ textAlign: 'center', color: 'var(--text-dim)', fontSize: '0.75rem', lineHeight: '1.4', position: 'relative', zIndex: 1 }}>
                        <div>{formatDate(currentTime)}</div>
                        <div style={{ fontWeight: 'bold', color: 'var(--primary)', fontSize: '0.9rem' }}>{formatTime(currentTime)}</div>
                    </div>
                </div>

                <nav style={{ flex: 1, padding: '1rem' }}>
                    {navItems.map((item) => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            style={({ isActive }) => ({
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.75rem',
                                padding: '0.75rem 1rem',
                                borderRadius: '0.5rem',
                                color: isActive ? 'white' : (item.label === 'Orders' && pendingEditsCount > 0) ? '#ef4444' : 'var(--text-dim)',
                                background: isActive ? 'var(--primary)' : (item.label === 'Orders' && pendingEditsCount > 0) ? 'rgba(239, 68, 68, 0.1)' : 'transparent',
                                marginBottom: '0.5rem',
                                transition: 'all 0.2s',
                                border: (item.label === 'Orders' && pendingEditsCount > 0 && !isActive) ? '1px solid #ef4444' : 'none'
                            })}
                        >
                            <item.icon size={20} />
                            <span>{item.label}</span>
                        </NavLink>
                    ))}
                </nav>

                <div style={{ padding: '1rem', borderTop: '1px solid var(--glass-border)' }}>
                    <div style={{ marginBottom: '1rem', padding: '0 0.5rem' }}>
                        <div style={{ fontSize: '0.875rem', fontWeight: 'bold' }}>{user?.name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>{user?.role}</div>
                    </div>
                    <button
                        onClick={handleLogout}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.75rem',
                            color: 'var(--danger)',
                            background: 'transparent',
                            padding: '0.5rem',
                            width: '100%'
                        }}
                    >
                        <LogOut size={20} />
                        <span>Sign Out</span>
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                {pendingEditsCount > 0 && (
                    <div style={{
                        background: '#ef4444',
                        color: 'white',
                        padding: '0.75rem 1rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.5rem',
                        fontWeight: 'bold',
                        animation: 'pulse 2s infinite'
                    }}>
                        <AlertTriangle size={24} />
                        <span>URGENT: You have {pendingEditsCount} pending edit request{pendingEditsCount > 1 ? 's' : ''}. Please check Orders immediately.</span>
                    </div>
                )}
                <header style={{
                    height: '64px',
                    borderBottom: '1px solid var(--glass-border)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0 1.5rem',
                    background: 'var(--bg-card)' // or transparent if we want glass effect on header
                }}>
                    <button onClick={() => setSidebarOpen(!sidebarOpen)} style={{ background: 'transparent', color: 'var(--text-dim)', display: 'flex' }}>
                        <Menu size={24} />
                    </button>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <button
                            onClick={handleToggleSnow}
                            style={{
                                background: snowOn ? 'rgba(180, 220, 255, 0.15)' : 'transparent',
                                border: snowOn ? '1px solid rgba(180, 220, 255, 0.35)' : '1px solid transparent',
                                color: snowOn ? '#60a5fa' : 'var(--text-dim)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                padding: '0.45rem',
                                borderRadius: '50%',
                                transition: 'all 0.2s',
                                fontSize: '1.05rem',
                                cursor: 'pointer'
                            }}
                            title={snowOn ? "Christmas Snow is ON (Click to turn off)" : "Christmas Snow is OFF (Click to turn on)"}
                        >
                            ❄️
                        </button>

                        <button
                            onClick={toggleTheme}
                            style={{
                                background: 'transparent',
                                color: 'var(--text-dim)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                padding: '0.5rem',
                                borderRadius: '50%',
                                transition: 'background-color 0.2s'
                            }}
                            title="Toggle Dark Mode"
                            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--glass-border)'}
                            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                        >
                            {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
                        </button>
                    </div>
                </header>
                <div style={{ flex: 1, overflow: 'auto', padding: '2rem' }}>
                    <Outlet />
                </div>
            </main>
        </div>
    );
};

export default Layout;
