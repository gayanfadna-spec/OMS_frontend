import { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import AuthContext from '../context/AuthContext';
import {
    History,
    Search,
    Trash2,
    Calendar,
    Eye,
    XCircle,
    Download,
    DollarSign,
    User,
    Phone,
    MapPin,
    Package,
    Clock,
    AlertTriangle
} from 'lucide-react';

const Actions = () => {
    const { user } = useContext(AuthContext);
    const navigate = useNavigate();
    const [actions, setActions] = useState([]);
    const [stats, setStats] = useState({ totalDeleted: 0, todayDeleted: 0, totalDeletedValue: 0 });
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [activeDatePreset, setActiveDatePreset] = useState('ALL');
    const [selectedAction, setSelectedAction] = useState(null);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalRecords, setTotalRecords] = useState(0);

    const fetchStats = async () => {
        try {
            const { data } = await api.get('/actions/stats');
            setStats(data);
        } catch (err) {
            console.error('Failed to fetch action stats', err);
        }
    };

    const fetchActions = async (pageNumber = 1) => {
        try {
            setLoading(true);
            let url = `/actions?page=${pageNumber}&limit=50`;
            if (searchTerm.trim()) {
                url += `&search=${encodeURIComponent(searchTerm.trim())}`;
            }
            if (startDate && endDate) {
                url += `&startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}`;
            }

            const { data } = await api.get(url);
            setActions(data.actions || []);
            setTotalPages(data.pages || 1);
            setTotalRecords(data.total || 0);
            setPage(data.page || 1);
        } catch (err) {
            console.error('Failed to fetch actions', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (user && user.role === 'Super Admin') {
            fetchStats();
        }
    }, [user]);

    useEffect(() => {
        if (user && user.role !== 'Super Admin') return;
        const timer = setTimeout(() => {
            fetchActions(1);
        }, 350);
        return () => clearTimeout(timer);
    }, [searchTerm, startDate, endDate, user]);

    const handleSetDatePreset = (preset) => {
        const now = new Date();
        const pad = (n) => String(n).padStart(2, '0');
        const formatDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

        setActiveDatePreset(preset);
        if (preset === 'ALL') {
            setStartDate('');
            setEndDate('');
        } else if (preset === 'TODAY') {
            const todayStr = formatDate(now);
            setStartDate(todayStr);
            setEndDate(todayStr);
        } else if (preset === 'YESTERDAY') {
            const yesterday = new Date(now);
            yesterday.setDate(yesterday.getDate() - 1);
            const yestStr = formatDate(yesterday);
            setStartDate(yestStr);
            setEndDate(yestStr);
        } else if (preset === 'LAST_7_DAYS') {
            const weekAgo = new Date(now);
            weekAgo.setDate(weekAgo.getDate() - 7);
            setStartDate(formatDate(weekAgo));
            setEndDate(formatDate(now));
        } else if (preset === 'THIS_MONTH') {
            const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
            setStartDate(formatDate(firstDay));
            setEndDate(formatDate(now));
        }
    };

    const handleExportCSV = () => {
        if (!actions || actions.length === 0) {
            alert('No actions to export');
            return;
        }

        const headers = [
            'Order Code',
            'Order ID',
            'Customer Name',
            'Customer Phone',
            'City',
            'Items',
            'Final Amount',
            'Status',
            'Deleted By',
            'Deleted By Role',
            'Deleted At',
            'Original Order Date'
        ];

        const rows = actions.map(a => [
            `"${a.orderShortCode || ''}"`,
            `"${a.orderId || ''}"`,
            `"${a.customerName || ''}"`,
            `"${a.customerPhone || ''}"`,
            `"${a.customerCity || ''}"`,
            `"${(a.items || []).map(i => `${i.quantity}x ${i.productName}`).join('; ')}"`,
            `"${a.finalAmount || 0}"`,
            `"${a.status || ''}"`,
            `"${a.performerName || ''}"`,
            `"${a.performerRole || ''}"`,
            `"${new Date(a.createdAt).toLocaleString()}"`,
            `"${a.orderCreatedAt ? new Date(a.orderCreatedAt).toLocaleString() : ''}"`
        ]);

        const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `order-deletions-audit-${new Date().toISOString().slice(0, 10)}.csv`;
        link.click();
    };

    if (user && user.role !== 'Super Admin') {
        return (
            <div className="container" style={{ textAlign: 'center', padding: '4rem 1rem' }}>
                <div style={{
                    maxWidth: '450px',
                    margin: '0 auto',
                    background: 'var(--bg-card)',
                    border: '1px solid var(--glass-border)',
                    borderRadius: '1rem',
                    padding: '2.5rem 2rem'
                }}>
                    <div style={{
                        width: '56px', height: '56px', borderRadius: '50%',
                        background: 'rgba(239, 68, 68, 0.15)', color: '#ef4444',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        margin: '0 auto 1.25rem'
                    }}>
                        <AlertTriangle size={28} />
                    </div>
                    <h2 style={{ margin: '0 0 0.5rem', fontSize: '1.4rem' }}>Access Denied</h2>
                    <p style={{ color: 'var(--text-dim)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
                        The Actions & Audit Log section is restricted exclusively to <strong>Super Admin</strong>.
                    </p>
                    <button
                        onClick={() => navigate('/dashboard')}
                        className="btn btn-primary"
                        style={{ width: '100%' }}
                    >
                        Back to Dashboard
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="container" style={{ paddingBottom: '3rem' }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                    <h1 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                        <History size={26} style={{ color: 'var(--primary)' }} />
                        Actions
                    </h1>
                    <p style={{ margin: '0.35rem 0 0', color: 'var(--text-dim)', fontSize: '0.9rem' }}>
                        Audit trail of deleted orders and administrative actions
                    </p>
                </div>

                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                    <button
                        onClick={handleExportCSV}
                        className="btn btn-primary"
                        style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem' }}
                    >
                        <Download size={16} /> Export CSV
                    </button>
                </div>
            </div>

            {/* Metric Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
                <div className="card glass" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.25rem' }}>
                    <div style={{
                        width: '48px', height: '48px', borderRadius: '0.75rem',
                        background: 'rgba(239, 68, 68, 0.15)', color: '#ef4444',
                        display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}>
                        <Trash2 size={24} />
                    </div>
                    <div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)', fontWeight: 600 }}>Total Deleted Orders</div>
                        <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{stats.totalDeleted || 0}</div>
                    </div>
                </div>

                <div className="card glass" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.25rem' }}>
                    <div style={{
                        width: '48px', height: '48px', borderRadius: '0.75rem',
                        background: 'rgba(234, 179, 8, 0.15)', color: '#eab308',
                        display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}>
                        <Clock size={24} />
                    </div>
                    <div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)', fontWeight: 600 }}>Deleted Today</div>
                        <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{stats.todayDeleted || 0}</div>
                    </div>
                </div>

                <div className="card glass" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.25rem' }}>
                    <div style={{
                        width: '48px', height: '48px', borderRadius: '0.75rem',
                        background: 'rgba(59, 130, 246, 0.15)', color: '#3b82f6',
                        display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}>
                        <DollarSign size={24} />
                    </div>
                    <div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)', fontWeight: 600 }}>Total Value of Deletions</div>
                        <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>Rs. {Number(stats.totalDeletedValue || 0).toFixed(2)}</div>
                    </div>
                </div>
            </div>

            {/* Search and Filters Toolbar */}
            <div style={{
                background: 'var(--bg-card)',
                borderRadius: '0.75rem',
                border: '1px solid var(--glass-border)',
                padding: '0.85rem 1rem',
                marginBottom: '1.25rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.75rem'
            }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                    <div style={{ position: 'relative', flex: '1 1 320px' }}>
                        <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }} />
                        <input
                            type="text"
                            className="input-field"
                            placeholder="Search by order code, customer, phone, deleted by, item..."
                            style={{ paddingLeft: '2.5rem', paddingRight: searchTerm ? '2.5rem' : '1rem', width: '100%' }}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                        {searchTerm && (
                            <button
                                type="button"
                                onClick={() => setSearchTerm('')}
                                style={{
                                    position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)',
                                    background: 'transparent', border: 'none', color: 'var(--text-dim)', cursor: 'pointer'
                                }}
                            >
                                <XCircle size={16} />
                            </button>
                        )}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <input
                            type="date"
                            className="input-field"
                            value={startDate}
                            onChange={(e) => { setStartDate(e.target.value); setActiveDatePreset(''); }}
                            style={{ padding: '0.35rem 0.6rem', fontSize: '0.85rem', width: 'auto' }}
                            title="From Deletion Date"
                        />
                        <span style={{ color: 'var(--text-dim)', fontSize: '0.85rem' }}>to</span>
                        <input
                            type="date"
                            className="input-field"
                            value={endDate}
                            onChange={(e) => { setEndDate(e.target.value); setActiveDatePreset(''); }}
                            style={{ padding: '0.35rem 0.6rem', fontSize: '0.85rem', width: 'auto' }}
                            title="To Deletion Date"
                        />
                        {(startDate || endDate) && (
                            <button
                                onClick={() => handleSetDatePreset('ALL')}
                                style={{
                                    background: 'transparent', border: 'none', color: 'var(--danger)',
                                    cursor: 'pointer', fontSize: '0.8rem', padding: '0.25rem 0.5rem'
                                }}
                            >
                                Reset
                            </button>
                        )}
                    </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', paddingTop: '0.25rem' }}>
                    <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-dim)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                        <Calendar size={13} /> Quick Filter:
                    </span>
                    {[
                        { label: 'All Time', id: 'ALL' },
                        { label: 'Today', id: 'TODAY' },
                        { label: 'Yesterday', id: 'YESTERDAY' },
                        { label: 'Last 7 Days', id: 'LAST_7_DAYS' },
                        { label: 'This Month', id: 'THIS_MONTH' }
                    ].map(p => {
                        const isActive = (!startDate && !endDate && p.id === 'ALL') || activeDatePreset === p.id;
                        return (
                            <button
                                key={p.id}
                                onClick={() => handleSetDatePreset(p.id)}
                                style={{
                                    padding: '0.25rem 0.65rem',
                                    borderRadius: '9999px',
                                    fontSize: '0.75rem',
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                    background: isActive ? 'var(--primary)' : 'transparent',
                                    color: isActive ? '#fff' : 'var(--text-dim)',
                                    border: isActive ? 'none' : '1px solid var(--glass-border)',
                                    transition: 'all 0.2s'
                                }}
                            >
                                {p.label}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Actions Table */}
            <div className="card glass" style={{ padding: 0, overflow: 'hidden' }}>
                <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '900px' }}>
                        <thead>
                            <tr style={{ borderBottom: '1px solid var(--glass-border)', textAlign: 'left', background: 'rgba(255,255,255,0.02)' }}>
                                <th style={{ padding: '1rem', color: 'var(--text-dim)', fontWeight: 500, fontSize: '0.85rem' }}>Action</th>
                                <th style={{ padding: '1rem', color: 'var(--text-dim)', fontWeight: 500, fontSize: '0.85rem' }}>Order Code</th>
                                <th style={{ padding: '1rem', color: 'var(--text-dim)', fontWeight: 500, fontSize: '0.85rem' }}>Customer</th>
                                <th style={{ padding: '1rem', color: 'var(--text-dim)', fontWeight: 500, fontSize: '0.85rem' }}>Items</th>
                                <th style={{ padding: '1rem', color: 'var(--text-dim)', fontWeight: 500, fontSize: '0.85rem' }}>Amount</th>
                                <th style={{ padding: '1rem', color: 'var(--text-dim)', fontWeight: 500, fontSize: '0.85rem' }}>Deleted By</th>
                                <th style={{ padding: '1rem', color: 'var(--text-dim)', fontWeight: 500, fontSize: '0.85rem' }}>Deletion Time</th>
                                <th style={{ padding: '1rem', color: 'var(--text-dim)', fontWeight: 500, fontSize: '0.85rem', textAlign: 'center' }}>Details</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan="8" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-dim)' }}>
                                        Loading action records...
                                    </td>
                                </tr>
                            ) : actions.length === 0 ? (
                                <tr>
                                    <td colSpan="8" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-dim)' }}>
                                        No order deletion records found.
                                    </td>
                                </tr>
                            ) : (
                                actions.map(act => (
                                    <tr
                                        key={act._id}
                                        style={{ borderBottom: '1px solid var(--glass-border)', cursor: 'pointer' }}
                                        onClick={() => setSelectedAction(act)}
                                    >
                                        <td style={{ padding: '1rem' }}>
                                            <span style={{
                                                fontSize: '0.75rem',
                                                padding: '0.2rem 0.55rem',
                                                borderRadius: '9999px',
                                                fontWeight: 700,
                                                background: 'rgba(239, 68, 68, 0.15)',
                                                color: '#ef4444',
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: '0.3rem'
                                            }}>
                                                <Trash2 size={12} /> Deleted
                                            </span>
                                        </td>
                                        <td style={{ padding: '1rem', fontFamily: 'monospace' }}>
                                            <span style={{
                                                fontWeight: 'bold',
                                                color: 'var(--primary)',
                                                background: 'rgba(101, 189, 74, 0.12)',
                                                padding: '0.2rem 0.5rem',
                                                borderRadius: '0.35rem',
                                                border: '1px solid rgba(101, 189, 74, 0.3)',
                                                fontSize: '0.85rem'
                                            }}>
                                                {act.orderShortCode || `#${(act.orderId || '').slice(-6).toUpperCase()}`}
                                            </span>
                                            {act.remark && (
                                                <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', marginTop: '0.25rem', maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                    {act.remark}
                                                </div>
                                            )}
                                        </td>
                                        <td style={{ padding: '1rem' }}>
                                            <div style={{ fontWeight: 600 }}>{act.customerName || 'Unknown'}</div>
                                            <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>{act.customerPhone}</div>
                                            {act.customerCity && (
                                                <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>{act.customerCity}</div>
                                            )}
                                        </td>
                                        <td style={{ padding: '1rem', fontSize: '0.85rem' }}>
                                            {(act.items || []).map((it, idx) => (
                                                <div key={idx} style={{ whiteSpace: 'nowrap' }}>
                                                    <strong>{it.quantity}x</strong> {it.productName}
                                                </div>
                                            ))}
                                        </td>
                                        <td style={{ padding: '1rem', fontWeight: 600 }}>
                                            Rs. {Number(act.finalAmount || 0).toFixed(2)}
                                            <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', fontWeight: 'normal' }}>
                                                {act.paymentStatus || 'COD'}
                                            </div>
                                        </td>
                                        <td style={{ padding: '1rem' }}>
                                            <div style={{ fontWeight: 600 }}>{act.performerName}</div>
                                            <span style={{
                                                fontSize: '0.7rem',
                                                padding: '0.1rem 0.4rem',
                                                borderRadius: '4px',
                                                background: 'rgba(255, 255, 255, 0.1)',
                                                color: 'var(--text-dim)'
                                            }}>
                                                {act.performerRole || 'User'}
                                            </span>
                                        </td>
                                        <td style={{ padding: '1rem', fontSize: '0.8rem', color: 'var(--text-dim)' }}>
                                            <div>{new Date(act.createdAt).toLocaleDateString()}</div>
                                            <div style={{ fontSize: '0.75rem' }}>{new Date(act.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                                        </td>
                                        <td style={{ padding: '1rem', textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
                                            <button
                                                onClick={() => setSelectedAction(act)}
                                                className="btn"
                                                style={{ padding: '0.35rem', background: 'transparent', color: 'var(--primary)' }}
                                                title="View Full Deleted Order Details"
                                            >
                                                <Eye size={18} />
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', marginTop: '1.5rem' }}>
                    <button
                        className="btn"
                        style={{ background: 'var(--bg-card)', color: 'var(--text-main)', padding: '0.4rem 0.8rem' }}
                        disabled={page <= 1}
                        onClick={() => fetchActions(page - 1)}
                    >
                        Previous
                    </button>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-dim)' }}>
                        Page {page} of {totalPages} ({totalRecords} records)
                    </span>
                    <button
                        className="btn"
                        style={{ background: 'var(--bg-card)', color: 'var(--text-main)', padding: '0.4rem 0.8rem' }}
                        disabled={page >= totalPages}
                        onClick={() => fetchActions(page + 1)}
                    >
                        Next
                    </button>
                </div>
            )}

            {/* Detailed Snapshot Modal */}
            {selectedAction && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                    background: 'rgba(0, 0, 0, 0.75)', backdropFilter: 'blur(5px)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    zIndex: 1000, padding: '1rem'
                }} onClick={() => setSelectedAction(null)}>
                    <div
                        className="card glass"
                        style={{ maxWidth: '700px', width: '100%', maxHeight: '90vh', overflowY: 'auto', position: 'relative', padding: '2rem' }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            onClick={() => setSelectedAction(null)}
                            style={{ position: 'absolute', top: '1rem', right: '1rem', background: 'transparent', border: 'none', color: 'var(--text-dim)', cursor: 'pointer' }}
                        >
                            <XCircle size={24} />
                        </button>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
                            <div style={{
                                width: '48px', height: '48px', borderRadius: '0.5rem',
                                background: 'rgba(239, 68, 68, 0.15)', color: '#ef4444',
                                display: 'flex', alignItems: 'center', justifyContent: 'center'
                            }}>
                                <Trash2 size={24} />
                            </div>
                            <div>
                                <h2 style={{ margin: 0, fontSize: '1.3rem' }}>
                                    Deleted Order {selectedAction.orderShortCode || `#${(selectedAction.orderId || '').slice(-6).toUpperCase()}`}
                                </h2>
                                <p style={{ margin: '0.2rem 0 0', color: 'var(--text-dim)', fontSize: '0.85rem' }}>
                                    Deleted by <strong>{selectedAction.performerName}</strong> ({selectedAction.performerRole}) on {new Date(selectedAction.createdAt).toLocaleString()}
                                </p>
                            </div>
                        </div>

                        {/* Customer Info */}
                        <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--glass-border)', borderRadius: '0.5rem', padding: '1rem', marginBottom: '1rem' }}>
                            <h3 style={{ fontSize: '0.95rem', margin: '0 0 0.5rem', color: 'var(--primary)' }}>Customer Details</h3>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.5rem', fontSize: '0.85rem' }}>
                                <div><strong>Name:</strong> {selectedAction.customerName || 'Unknown'}</div>
                                <div><strong>Phone:</strong> {selectedAction.customerPhone || '-'}</div>
                                {selectedAction.customerPhone2 && <div><strong>Alt Phone:</strong> {selectedAction.customerPhone2}</div>}
                                <div><strong>City:</strong> {selectedAction.customerCity || '-'}</div>
                                <div style={{ gridColumn: '1 / -1' }}><strong>Address:</strong> {selectedAction.customerAddress || '-'}</div>
                            </div>
                        </div>

                        {/* Items Breakdown */}
                        <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--glass-border)', borderRadius: '0.5rem', padding: '1rem', marginBottom: '1rem' }}>
                            <h3 style={{ fontSize: '0.95rem', margin: '0 0 0.5rem', color: 'var(--primary)' }}>Items in Order</h3>
                            <table style={{ width: '100%', fontSize: '0.85rem', borderCollapse: 'collapse' }}>
                                <thead>
                                    <tr style={{ borderBottom: '1px solid var(--glass-border)', textAlign: 'left', color: 'var(--text-dim)' }}>
                                        <th style={{ padding: '0.4rem 0' }}>Item</th>
                                        <th style={{ padding: '0.4rem 0', textAlign: 'center' }}>Qty</th>
                                        <th style={{ padding: '0.4rem 0', textAlign: 'right' }}>Price</th>
                                        <th style={{ padding: '0.4rem 0', textAlign: 'right' }}>Total</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {(selectedAction.items || []).map((it, idx) => (
                                        <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                            <td style={{ padding: '0.4rem 0' }}>{it.productName}</td>
                                            <td style={{ padding: '0.4rem 0', textAlign: 'center' }}>{it.quantity}</td>
                                            <td style={{ padding: '0.4rem 0', textAlign: 'right' }}>Rs. {Number(it.price || 0).toFixed(2)}</td>
                                            <td style={{ padding: '0.4rem 0', textAlign: 'right' }}>Rs. {(Number(it.price || 0) * Number(it.quantity || 1)).toFixed(2)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Financials & Order Meta */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem', fontSize: '0.85rem', marginBottom: '1.5rem' }}>
                            <div style={{ background: 'rgba(255,255,255,0.03)', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--glass-border)' }}>
                                <div style={{ color: 'var(--text-dim)', fontSize: '0.75rem' }}>Final Amount</div>
                                <div style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>Rs. {Number(selectedAction.finalAmount || 0).toFixed(2)}</div>
                                <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>Payment: {selectedAction.paymentStatus || 'COD'}</div>
                            </div>
                            <div style={{ background: 'rgba(255,255,255,0.03)', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--glass-border)' }}>
                                <div style={{ color: 'var(--text-dim)', fontSize: '0.75rem' }}>Status at Deletion</div>
                                <div style={{ fontSize: '1rem', fontWeight: 600 }}>{selectedAction.status || 'Pending'}</div>
                                <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>Created by Agent: {selectedAction.originalAgentName || 'Unknown'}</div>
                            </div>
                        </div>

                        {selectedAction.remark && (
                            <div style={{ fontSize: '0.85rem', marginBottom: '1rem', color: 'var(--text-dim)' }}>
                                <strong>Remark:</strong> {selectedAction.remark}
                            </div>
                        )}

                        <button
                            className="btn btn-primary"
                            style={{ width: '100%' }}
                            onClick={() => setSelectedAction(null)}
                        >
                            Close Details
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Actions;
