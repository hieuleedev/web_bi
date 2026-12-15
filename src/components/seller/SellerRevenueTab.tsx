import React, { useState, useMemo } from 'react';
import { 
  TrendingUp, 
  Calendar, 
  Layers, 
  CreditCard, 
  Clock,
  CheckCircle2,
  Check,
  ChevronLeft,
  ChevronRight,
  Filter,
  CalendarDays,
  ArrowRight,
  RotateCcw,
  BarChart3,
  Search,
  Download,
  Sparkles,
  ShoppingBag,
  Wallet,
  Undo2
} from 'lucide-react';
import { Order } from '../../types';
import { formatVND, formatDateVN } from '../../utils/helpers';
import { useOrders } from '../../context/OrderContext';

interface SellerRevenueTabProps {
  orders: Order[];
}

type TimeFilterType = 'today' | 'yesterday' | 'week' | 'month' | 'specific_month' | 'custom' | 'all';

const isDepositUnreturned = (o: Order): boolean => {
  if (o.status === 'cancelled') return false;
  if ((o.depositTotal || 0) <= 0) return false;
  if (o.depositStatus === 'refunded' || o.depositStatus === 'deducted') return false;
  if (o.status === 'completed' || o.status === 'returned') return false;
  return true;
};

const toDateInputValue = (d: Date): string => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const SellerRevenueTab: React.FC<SellerRevenueTabProps> = ({ orders }) => {
  const { updateOrderPaymentStatus, updateOrder } = useOrders();
  
  const now = useMemo(() => new Date(), []);
  
  // Filter States
  const [timeFilter, setTimeFilter] = useState<TimeFilterType>('month');
  const [selectedMonth, setSelectedMonth] = useState<number>(() => now.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState<number>(() => now.getFullYear());
  
  const [customStartDate, setCustomStartDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(1);
    return toDateInputValue(d);
  });
  const [customEndDate, setCustomEndDate] = useState<string>(() => {
    return toDateInputValue(new Date());
  });

  const [paymentFilter, setPaymentFilter] = useState<'all' | 'paid' | 'unpaid' | 'unreturned_deposit'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showMonthTable, setShowMonthTable] = useState(false);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [refundingOrderId, setRefundingOrderId] = useState<string | null>(null);

  // Valid orders (not cancelled)
  const validOrders = useMemo(() => {
    return orders.filter(o => o.status !== 'cancelled');
  }, [orders]);

  // Available years from orders
  const availableYears = useMemo(() => {
    const yearsSet = new Set<number>();
    yearsSet.add(now.getFullYear());
    yearsSet.add(now.getFullYear() - 1);
    validOrders.forEach(o => {
      const d = new Date(o.createdAt || o.updatedAt || Date.now());
      if (!isNaN(d.getFullYear())) {
        yearsSet.add(d.getFullYear());
      }
    });
    return Array.from(yearsSet).sort((a, b) => b - a);
  }, [validOrders, now]);

  // Date boundary calculations
  const startOfWeek = useMemo(() => {
    const d = new Date(now);
    const dayOfWeek = d.getDay() || 7; // Monday is 1, Sunday is 7
    d.setDate(d.getDate() - dayOfWeek + 1);
    d.setHours(0, 0, 0, 0);
    return d;
  }, [now]);

  const endOfWeek = useMemo(() => {
    const d = new Date(startOfWeek);
    d.setDate(d.getDate() + 6);
    d.setHours(23, 59, 59, 999);
    return d;
  }, [startOfWeek]);

  const yesterdayDate = useMemo(() => {
    const d = new Date(now);
    d.setDate(d.getDate() - 1);
    return d;
  }, [now]);

  // Helper to parse order date
  const getOrderDate = (o: Order): Date => {
    return new Date(o.createdAt || o.updatedAt || Date.now());
  };

  // Filter orders according to selected time range
  const timeFilteredOrders = useMemo(() => {
    return validOrders.filter(o => {
      const d = getOrderDate(o);

      if (timeFilter === 'today') {
        return (
          d.getFullYear() === now.getFullYear() &&
          d.getMonth() === now.getMonth() &&
          d.getDate() === now.getDate()
        );
      }

      if (timeFilter === 'yesterday') {
        return (
          d.getFullYear() === yesterdayDate.getFullYear() &&
          d.getMonth() === yesterdayDate.getMonth() &&
          d.getDate() === yesterdayDate.getDate()
        );
      }

      if (timeFilter === 'week') {
        return d >= startOfWeek && d <= endOfWeek;
      }

      if (timeFilter === 'month') {
        return (
          d.getFullYear() === now.getFullYear() &&
          d.getMonth() === now.getMonth()
        );
      }

      if (timeFilter === 'specific_month') {
        return (
          d.getFullYear() === selectedYear &&
          (d.getMonth() + 1) === selectedMonth
        );
      }

      if (timeFilter === 'custom') {
        if (!customStartDate || !customEndDate) return true;
        const start = new Date(`${customStartDate}T00:00:00`);
        const end = new Date(`${customEndDate}T23:59:59.999`);
        return d >= start && d <= end;
      }

      return true; // 'all'
    });
  }, [
    validOrders, 
    timeFilter, 
    now, 
    yesterdayDate, 
    startOfWeek, 
    endOfWeek, 
    selectedYear, 
    selectedMonth, 
    customStartDate, 
    customEndDate
  ]);

  // Filter by payment status and text search
  const displayedOrders = useMemo(() => {
    return timeFilteredOrders.filter(o => {
      // Payment / Deposit filter
      if (paymentFilter === 'paid' && o.paymentStatus !== 'paid') return false;
      if (paymentFilter === 'unpaid' && o.paymentStatus === 'paid') return false;
      if (paymentFilter === 'unreturned_deposit' && !isDepositUnreturned(o)) return false;

      // Text search
      if (searchQuery.trim()) {
        const query = searchQuery.trim().toLowerCase();
        const codeMatch = (o.code || '').toLowerCase().includes(query);
        const nameMatch = (o.customerName || '').toLowerCase().includes(query);
        const phoneMatch = (o.customerPhone || '').toLowerCase().includes(query);
        const productMatch = o.items.some(i => (i.productTitle || '').toLowerCase().includes(query));
        if (!codeMatch && !nameMatch && !phoneMatch && !productMatch) {
          return false;
        }
      }

      return true;
    });
  }, [timeFilteredOrders, paymentFilter, searchQuery]);

  // Aggregate stats calculator
  const calcStats = (list: Order[]) => {
    let revenue = 0;
    let paidRevenue = 0;
    let unpaidRevenue = 0;
    let rentRevenue = 0;
    let buyRevenue = 0;
    let depositTotal = 0;
    let unreturnedDepositTotal = 0;
    let unreturnedDepositCount = 0;
    let refundedDepositTotal = 0;
    let refundedDepositCount = 0;
    let paidCount = 0;
    let unpaidCount = 0;

    list.forEach(o => {
      const isPaid = o.paymentStatus === 'paid';
      // DOANH THU THỰC: Tổng tiền - Tiền cọc (cọc phải hoàn lại khi trả đồ)
      const orderRevenue = Math.max(0, (o.totalAmount || 0) - (o.depositTotal || 0));
      revenue += orderRevenue;
      if (isPaid) {
        paidRevenue += orderRevenue;
        paidCount++;
      } else {
        unpaidRevenue += orderRevenue;
        unpaidCount++;
      }
      const dep = o.depositTotal || 0;
      depositTotal += dep;
      if (dep > 0) {
        if (isDepositUnreturned(o)) {
          unreturnedDepositTotal += dep;
          unreturnedDepositCount++;
        } else {
          refundedDepositTotal += dep;
          refundedDepositCount++;
        }
      }
      o.items.forEach(i => {
        if (i.mode === 'rent') {
          rentRevenue += ((i.price || 0) * (i.quantity || 1));
        } else {
          buyRevenue += ((i.price || 0) * (i.quantity || 1));
        }
      });
    });

    return { 
      revenue, 
      paidRevenue, 
      unpaidRevenue, 
      rentRevenue, 
      buyRevenue, 
      depositTotal,
      unreturnedDepositTotal,
      unreturnedDepositCount,
      refundedDepositTotal,
      refundedDepositCount,
      count: list.length,
      paidCount,
      unpaidCount
    };
  };

  // Precomputed stats for display cards
  const stats = useMemo(() => {
    const todayOrders = validOrders.filter(o => {
      const d = getOrderDate(o);
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
    });

    const weekOrders = validOrders.filter(o => {
      const d = getOrderDate(o);
      return d >= startOfWeek && d <= endOfWeek;
    });

    const currentMonthOrders = validOrders.filter(o => {
      const d = getOrderDate(o);
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    });

    return {
      today: calcStats(todayOrders),
      week: calcStats(weekOrders),
      currentMonth: calcStats(currentMonthOrders),
      total: calcStats(validOrders),
      current: calcStats(timeFilteredOrders)
    };
  }, [validOrders, timeFilteredOrders, now, startOfWeek, endOfWeek]);

  // 12-Month breakdown data for selected year
  const yearMonthsData = useMemo(() => {
    return Array.from({ length: 12 }, (_, i) => {
      const monthNum = i + 1;
      const mOrders = validOrders.filter(o => {
        const d = getOrderDate(o);
        return d.getFullYear() === selectedYear && (d.getMonth() + 1) === monthNum;
      });
      return {
        month: monthNum,
        label: `Tháng ${monthNum}`,
        stats: calcStats(mOrders)
      };
    });
  }, [validOrders, selectedYear]);

  // Chart data calculation depending on active time filter
  const chartData = useMemo(() => {
    if (timeFilter === 'week') {
      const days = [];
      for (let i = 0; i < 7; i++) {
        const d = new Date(startOfWeek);
        d.setDate(d.getDate() + i);
        const dayOrders = validOrders.filter(o => {
          const od = getOrderDate(o);
          return od.getFullYear() === d.getFullYear() && od.getMonth() === d.getMonth() && od.getDate() === d.getDate();
        });
        const st = calcStats(dayOrders);
        days.push({
          label: i === 6 ? 'Chủ Nhật' : `T${i + 2}`,
          subLabel: `${d.getDate()}/${d.getMonth() + 1}`,
          amount: st.paidRevenue,
          totalAmount: st.revenue,
          count: st.count,
          paidCount: st.paidCount,
          isToday: d.getDate() === now.getDate() && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
        });
      }
      return { type: 'days', title: 'Biến Động Doanh Thu 7 Ngày Trong Tuần', items: days };
    }

    if (timeFilter === 'month' || timeFilter === 'specific_month') {
      const targetYear = timeFilter === 'month' ? now.getFullYear() : selectedYear;
      const targetMonth = timeFilter === 'month' ? now.getMonth() + 1 : selectedMonth;
      const daysInMonth = new Date(targetYear, targetMonth, 0).getDate();
      
      const days = [];
      for (let day = 1; day <= daysInMonth; day++) {
        const dayOrders = validOrders.filter(o => {
          const od = getOrderDate(o);
          return od.getFullYear() === targetYear && (od.getMonth() + 1) === targetMonth && od.getDate() === day;
        });
        const st = calcStats(dayOrders);
        days.push({
          label: `${day}`,
          subLabel: `${day}/${targetMonth}`,
          amount: st.paidRevenue,
          totalAmount: st.revenue,
          count: st.count,
          paidCount: st.paidCount,
          isToday: day === now.getDate() && targetMonth === (now.getMonth() + 1) && targetYear === now.getFullYear()
        });
      }
      return { 
        type: 'days_in_month', 
        title: `Biểu Đồ Doanh Thu Từng Ngày Tháng ${targetMonth}/${targetYear}`, 
        items: days 
      };
    }

    if (timeFilter === 'custom') {
      if (!customStartDate || !customEndDate) return { type: 'empty', title: '', items: [] };
      const start = new Date(`${customStartDate}T00:00:00`);
      const end = new Date(`${customEndDate}T23:59:59.999`);
      const diffDays = Math.max(1, Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));

      if (diffDays <= 31) {
        const days = [];
        for (let i = 0; i < diffDays; i++) {
          const d = new Date(start);
          d.setDate(d.getDate() + i);
          const dayOrders = validOrders.filter(o => {
            const od = getOrderDate(o);
            return od.getFullYear() === d.getFullYear() && od.getMonth() === d.getMonth() && od.getDate() === d.getDate();
          });
          const st = calcStats(dayOrders);
          days.push({
            label: `${d.getDate()}/${d.getMonth() + 1}`,
            subLabel: `${d.getDate()}/${d.getMonth() + 1}`,
            amount: st.paidRevenue,
            totalAmount: st.revenue,
            count: st.count,
            paidCount: st.paidCount,
            isToday: d.getDate() === now.getDate() && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
          });
        }
        return { 
          type: 'custom_days', 
          title: `Biến Động Doanh Thu Từng Ngày (${formatDateVN(customStartDate)} - ${formatDateVN(customEndDate)})`, 
          items: days 
        };
      }
    }

    // Default or 'all': Monthly chart of selected year
    const months = yearMonthsData.map(m => ({
      label: `T${m.month}`,
      subLabel: m.label,
      amount: m.stats.paidRevenue,
      totalAmount: m.stats.revenue,
      count: m.stats.count,
      paidCount: m.stats.paidCount,
      isToday: m.month === (now.getMonth() + 1) && selectedYear === now.getFullYear()
    }));
    return { 
      type: 'months', 
      title: `Doanh Thu 12 Tháng Năm ${selectedYear}`, 
      items: months 
    };
  }, [
    timeFilter, 
    startOfWeek, 
    validOrders, 
    now, 
    selectedYear, 
    selectedMonth, 
    customStartDate, 
    customEndDate, 
    yearMonthsData
  ]);

  const maxChartAmount = useMemo(() => {
    return Math.max(...(chartData.items || []).map(i => i.amount), 1);
  }, [chartData]);

  // Current period text representation
  const periodTitle = useMemo(() => {
    if (timeFilter === 'today') return `Hôm Nay (${now.getDate()}/${now.getMonth() + 1}/${now.getFullYear()})`;
    if (timeFilter === 'yesterday') return `Hôm Qua (${yesterdayDate.getDate()}/${yesterdayDate.getMonth() + 1}/${yesterdayDate.getFullYear()})`;
    if (timeFilter === 'week') return `Tuần Này (${startOfWeek.getDate()}/${startOfWeek.getMonth() + 1} - ${endOfWeek.getDate()}/${endOfWeek.getMonth() + 1})`;
    if (timeFilter === 'month') return `Tháng Này (Tháng ${now.getMonth() + 1}/${now.getFullYear()})`;
    if (timeFilter === 'specific_month') return `Tháng ${selectedMonth}/${selectedYear}`;
    if (timeFilter === 'custom') return `Từ ${formatDateVN(customStartDate)} Đến ${formatDateVN(customEndDate)}`;
    return 'Toàn Bộ Thời Gian';
  }, [timeFilter, now, yesterdayDate, startOfWeek, endOfWeek, selectedMonth, selectedYear, customStartDate, customEndDate]);

  // Navigation handlers for month picker
  const handlePrevMonth = () => {
    if (selectedMonth === 1) {
      setSelectedMonth(12);
      setSelectedYear(prev => prev - 1);
    } else {
      setSelectedMonth(prev => prev - 1);
    }
    setTimeFilter('specific_month');
  };

  const handleNextMonth = () => {
    if (selectedMonth === 12) {
      setSelectedMonth(1);
      setSelectedYear(prev => prev + 1);
    } else {
      setSelectedMonth(prev => prev + 1);
    }
    setTimeFilter('specific_month');
  };

  const handleSelectCurrentMonth = () => {
    setSelectedMonth(now.getMonth() + 1);
    setSelectedYear(now.getFullYear());
    setTimeFilter('month');
  };

  // Quick custom presets
  const handleSetQuickRange = (type: 'last7' | 'last30' | 'thisMonth' | 'lastMonth') => {
    const today = new Date();
    if (type === 'last7') {
      const d = new Date();
      d.setDate(d.getDate() - 6);
      setCustomStartDate(toDateInputValue(d));
      setCustomEndDate(toDateInputValue(today));
    } else if (type === 'last30') {
      const d = new Date();
      d.setDate(d.getDate() - 29);
      setCustomStartDate(toDateInputValue(d));
      setCustomEndDate(toDateInputValue(today));
    } else if (type === 'thisMonth') {
      const d = new Date(today.getFullYear(), today.getMonth(), 1);
      setCustomStartDate(toDateInputValue(d));
      setCustomEndDate(toDateInputValue(today));
    } else if (type === 'lastMonth') {
      const firstDayLastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      const lastDayLastMonth = new Date(today.getFullYear(), today.getMonth(), 0);
      setCustomStartDate(toDateInputValue(firstDayLastMonth));
      setCustomEndDate(toDateInputValue(lastDayLastMonth));
    }
    setTimeFilter('custom');
  };

  // Quick mark paid action
  const handleQuickMarkPaid = async (orderId: string) => {
    if (updatingOrderId) return;
    setUpdatingOrderId(orderId);
    try {
      await updateOrderPaymentStatus(orderId, 'paid');
    } catch (e) {
      console.error(e);
    } finally {
      setUpdatingOrderId(null);
    }
  };

  // Quick mark deposit refunded action
  const handleQuickRefundDeposit = async (order: Order) => {
    if (refundingOrderId) return;
    const confirmed = window.confirm(
      `Xác nhận đã hoàn trả tiền cọc ${formatVND(order.depositTotal || 0)} cho khách "${order.customerName}" (đơn ${order.code})?`
    );
    if (!confirmed) return;
    setRefundingOrderId(order.id);
    try {
      await updateOrder(order.id, { depositStatus: 'refunded' });
    } catch (e) {
      console.error(e);
    } finally {
      setRefundingOrderId(null);
    }
  };

  // CSV Export for filtered orders
  const handleExportCSV = () => {
    if (displayedOrders.length === 0) return;
    const headers = ['Mã Đơn', 'Khách Hàng', 'Số Điện Thoại', 'Ngày Tạo', 'Trạng Thái Thu', 'Doanh Thu Thuần', 'Tiền Cọc', 'Trạng Thái Cọc', 'Tổng Đơn'];
    const rows = displayedOrders.map(o => {
      const net = Math.max(0, (o.totalAmount || 0) - (o.depositTotal || 0));
      const depStatusText = (o.depositTotal || 0) <= 0
        ? 'Không có cọc'
        : isDepositUnreturned(o)
        ? 'Chưa trả cọc'
        : 'Đã hoàn cọc';
      return [
        o.code || '',
        `"${(o.customerName || '').replace(/"/g, '""')}"`,
        `"${o.customerPhone || ''}"`,
        formatDateVN(o.createdAt || ''),
        o.paymentStatus === 'paid' ? 'Đã thanh toán' : 'Chưa thu tiền',
        net,
        o.depositTotal || 0,
        depStatusText,
        o.totalAmount || 0
      ];
    });

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Bao_Cao_Doanh_Thu_${timeFilter}_${toDateInputValue(new Date())}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Main Filter Bar */}
      <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 shadow-2xs">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-serif font-bold text-xl text-gray-900">Thống Kê Doanh Thu Của Shop</h3>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-700 border border-brand-200">
                  {periodTitle}
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Theo dõi chi tiết dòng tiền bán váy, cho thuê, tiền cọc theo từng tháng hoặc khoảng ngày bất kỳ
              </p>
            </div>
          </div>

          {/* Quick Filter Buttons */}
          <div className="flex flex-wrap items-center bg-gray-100/90 p-1 rounded-2xl text-xs font-semibold gap-1">
            <button
              onClick={() => setTimeFilter('today')}
              className={`px-3 py-1.5 rounded-xl transition-all ${
                timeFilter === 'today' ? 'bg-white text-gray-900 shadow-xs font-bold' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Hôm nay
            </button>
            <button
              onClick={() => setTimeFilter('yesterday')}
              className={`px-3 py-1.5 rounded-xl transition-all ${
                timeFilter === 'yesterday' ? 'bg-white text-gray-900 shadow-xs font-bold' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Hôm qua
            </button>
            <button
              onClick={() => setTimeFilter('week')}
              className={`px-3 py-1.5 rounded-xl transition-all ${
                timeFilter === 'week' ? 'bg-white text-gray-900 shadow-xs font-bold' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Tuần này
            </button>
            <button
              onClick={handleSelectCurrentMonth}
              className={`px-3 py-1.5 rounded-xl transition-all ${
                timeFilter === 'month' ? 'bg-white text-gray-900 shadow-xs font-bold' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Tháng này
            </button>
            <button
              onClick={() => setTimeFilter('specific_month')}
              className={`px-3 py-1.5 rounded-xl transition-all flex items-center gap-1 ${
                timeFilter === 'specific_month' ? 'bg-brand-600 text-white shadow-xs font-bold' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              Từng tháng
            </button>
            <button
              onClick={() => setTimeFilter('custom')}
              className={`px-3 py-1.5 rounded-xl transition-all flex items-center gap-1 ${
                timeFilter === 'custom' ? 'bg-brand-600 text-white shadow-xs font-bold' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <CalendarDays className="w-3.5 h-3.5" />
              Từ ngày - Đến ngày
            </button>
            <button
              onClick={() => setTimeFilter('all')}
              className={`px-3 py-1.5 rounded-xl transition-all ${
                timeFilter === 'all' ? 'bg-white text-gray-900 shadow-xs font-bold' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Tất cả
            </button>
          </div>
        </div>

        {/* SUB-BAR 1: WHEN SPECIFIC_MONTH IS ACTIVE */}
        {timeFilter === 'specific_month' && (
          <div className="pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3 bg-amber-50/50 p-3.5 rounded-2xl">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-gray-700 flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-amber-600" /> Chọn tháng muốn xem:
              </span>
              
              <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-gray-200 shadow-2xs">
                <button
                  onClick={handlePrevMonth}
                  title="Tháng trước"
                  className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(Number(e.target.value))}
                  className="bg-transparent font-bold text-xs text-gray-900 py-1 px-2 focus:outline-none cursor-pointer"
                >
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                    <option key={m} value={m}>Tháng {m}</option>
                  ))}
                </select>

                <span className="text-gray-300 font-light">/</span>

                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  className="bg-transparent font-bold text-xs text-gray-900 py-1 px-2 focus:outline-none cursor-pointer"
                >
                  {availableYears.map((y) => (
                    <option key={y} value={y}>Năm {y}</option>
                  ))}
                </select>

                <button
                  onClick={handleNextMonth}
                  title="Tháng sau"
                  className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleSelectCurrentMonth}
                className="text-xs text-amber-800 hover:text-amber-950 font-semibold px-2.5 py-1.5 rounded-xl hover:bg-amber-100/60 transition-colors flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Về tháng hiện tại
              </button>
              
              <button
                onClick={() => setShowMonthTable(!showMonthTable)}
                className="text-xs bg-white text-gray-800 border border-gray-200 font-bold px-3 py-1.5 rounded-xl shadow-2xs hover:bg-gray-50 flex items-center gap-1.5 transition-colors"
              >
                <BarChart3 className="w-3.5 h-3.5 text-brand-600" />
                {showMonthTable ? 'Ẩn bảng 12 tháng' : 'Xem bảng 12 tháng'}
              </button>
            </div>
          </div>
        )}

        {/* SUB-BAR 2: WHEN CUSTOM DATE RANGE IS ACTIVE */}
        {timeFilter === 'custom' && (
          <div className="pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3 bg-brand-50/40 p-3.5 rounded-2xl">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-bold text-gray-700 flex items-center gap-1.5">
                <CalendarDays className="w-4 h-4 text-brand-600" /> Khoảng ngày:
              </span>

              <div className="flex items-center gap-2">
                <label className="text-[11px] text-gray-500 font-medium">Từ ngày:</label>
                <input
                  type="date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="bg-white border border-gray-200 text-xs text-gray-800 font-bold px-3 py-1.5 rounded-xl shadow-2xs focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                />
              </div>

              <div className="flex items-center gap-2">
                <label className="text-[11px] text-gray-500 font-medium">Đến ngày:</label>
                <input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="bg-white border border-gray-200 text-xs text-gray-800 font-bold px-3 py-1.5 rounded-xl shadow-2xs focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="text-gray-400 font-medium mr-1">Chọn nhanh:</span>
              <button
                onClick={() => handleSetQuickRange('last7')}
                className="px-2.5 py-1 bg-white hover:bg-brand-100/60 text-gray-700 rounded-lg border border-gray-200 transition-colors font-medium"
              >
                7 ngày qua
              </button>
              <button
                onClick={() => handleSetQuickRange('last30')}
                className="px-2.5 py-1 bg-white hover:bg-brand-100/60 text-gray-700 rounded-lg border border-gray-200 transition-colors font-medium"
              >
                30 ngày qua
              </button>
              <button
                onClick={() => handleSetQuickRange('thisMonth')}
                className="px-2.5 py-1 bg-white hover:bg-brand-100/60 text-gray-700 rounded-lg border border-gray-200 transition-colors font-medium"
              >
                Tháng này
              </button>
              <button
                onClick={() => handleSetQuickRange('lastMonth')}
                className="px-2.5 py-1 bg-white hover:bg-brand-100/60 text-gray-700 rounded-lg border border-gray-200 transition-colors font-medium"
              >
                Tháng trước
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 5 HIGHLIGHT CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Card 1: Selected Period Revenue (Focus) */}
        <div className="bg-gradient-to-br from-brand-50 via-white to-amber-50/30 p-5 rounded-3xl border-2 border-brand-200 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between text-xs text-brand-700 font-bold mb-2">
            <span className="truncate pr-1">Thực Thu: {periodTitle}</span>
            <span className="p-1.5 bg-brand-100 text-brand-700 rounded-xl shrink-0"><Sparkles className="w-4 h-4" /></span>
          </div>
          <h4 className="font-serif text-xl xl:text-2xl font-bold text-brand-950 font-mono">{formatVND(stats.current.paidRevenue)}</h4>
          <div className="mt-2.5 flex items-center justify-between text-[11px] pt-2 border-t border-brand-100">
            <span className="text-gray-600 font-medium">{stats.current.paidCount}/{stats.current.count} đơn đã thu</span>
            {stats.current.unpaidRevenue > 0 ? (
              <span className="text-amber-700 font-bold">Chờ: {formatVND(stats.current.unpaidRevenue)}</span>
            ) : (
              <span className="text-emerald-700 font-bold">✓ Đã thu đủ</span>
            )}
          </div>
        </div>

        {/* Card 2: Today */}
        <div className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between text-xs text-gray-500 mb-2">
            <span>Thực Thu Hôm Nay</span>
            <span className="p-1.5 bg-blue-50 text-blue-600 rounded-xl"><Clock className="w-4 h-4" /></span>
          </div>
          <h4 className="font-serif text-xl font-bold text-gray-900 font-mono">{formatVND(stats.today.paidRevenue)}</h4>
          <div className="mt-2.5 flex items-center justify-between text-[11px] pt-2 border-t border-gray-100">
            <span className="text-gray-500">{stats.today.paidCount}/{stats.today.count} đơn</span>
            {stats.today.unpaidRevenue > 0 ? (
              <span className="text-amber-600 font-bold">Chờ: {formatVND(stats.today.unpaidRevenue)}</span>
            ) : (
              <span className="text-emerald-600 font-medium">Hôm nay</span>
            )}
          </div>
        </div>

        {/* Card 3: This Month / Selected Month */}
        <div className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between text-xs text-gray-500 mb-2">
            <span>Thực Thu Tháng {timeFilter === 'specific_month' ? `${selectedMonth}/${selectedYear}` : `${now.getMonth() + 1}/${now.getFullYear()}`}</span>
            <span className="p-1.5 bg-emerald-50 text-emerald-600 rounded-xl"><Calendar className="w-4 h-4" /></span>
          </div>
          <h4 className="font-serif text-xl font-bold text-gray-900 font-mono">
            {formatVND(timeFilter === 'specific_month' ? stats.current.paidRevenue : stats.currentMonth.paidRevenue)}
          </h4>
          <div className="mt-2.5 flex items-center justify-between text-[11px] pt-2 border-t border-gray-100">
            <span className="text-gray-500">
              {timeFilter === 'specific_month' ? stats.current.paidCount : stats.currentMonth.paidCount} đơn đã thu
            </span>
            <span className="text-emerald-600 font-medium">Theo tháng</span>
          </div>
        </div>

        {/* Card 4: Total Accumulation */}
        <div className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between text-xs text-gray-500 mb-2">
            <span>Tổng Thực Thu Toàn Shop</span>
            <span className="p-1.5 bg-purple-50 text-purple-600 rounded-xl"><Layers className="w-4 h-4" /></span>
          </div>
          <h4 className="font-serif text-xl font-bold text-gray-900 font-mono">{formatVND(stats.total.paidRevenue)}</h4>
          <div className="mt-2.5 flex items-center justify-between text-[11px] pt-2 border-t border-gray-100">
            <span className="text-gray-500">{stats.total.paidCount}/{stats.total.count} đơn</span>
            {stats.total.unpaidRevenue > 0 ? (
              <span className="text-amber-600 font-bold">Chờ: {formatVND(stats.total.unpaidRevenue)}</span>
            ) : (
              <span className="text-purple-600 font-medium">Tích lũy</span>
            )}
          </div>
        </div>

        {/* Card 5: Total Unreturned Deposit */}
        <div
          onClick={() => {
            setTimeFilter('all');
            setPaymentFilter('unreturned_deposit');
          }}
          title="Bấm để xem danh sách các đơn đang giữ cọc chưa trả"
          className="bg-gradient-to-br from-rose-50 via-white to-orange-50/40 p-5 rounded-3xl border-2 border-rose-200/80 shadow-sm relative overflow-hidden cursor-pointer hover:border-rose-400 hover:shadow-md transition-all"
        >
          <div className="flex items-center justify-between text-xs text-rose-700 font-bold mb-2">
            <span>Tổng Tiền Cọc Chưa Trả</span>
            <span className="p-1.5 bg-rose-100 text-rose-600 rounded-xl shrink-0"><Wallet className="w-4 h-4" /></span>
          </div>
          <h4 className="font-serif text-xl xl:text-2xl font-bold text-rose-700 font-mono">
            {formatVND(stats.total.unreturnedDepositTotal)}
          </h4>
          <div className="mt-2.5 flex items-center justify-between text-[11px] pt-2 border-t border-rose-100">
            <span className="text-rose-700 font-semibold">{stats.total.unreturnedDepositCount} đơn đang giữ cọc</span>
            <span className="text-rose-600 underline font-medium">Xem đơn</span>
          </div>
        </div>
      </div>

      {/* OPTIONAL EXPANDABLE: 12-MONTH OVERVIEW TABLE */}
      {showMonthTable && (
        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-gray-100 pb-3">
            <div>
              <h4 className="font-serif font-bold text-base text-gray-900 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-brand-600" /> Bảng Tổng Hợp Doanh Thu 12 Tháng Năm {selectedYear}
              </h4>
              <p className="text-xs text-gray-500">Bấm nút &quot;Xem tháng này&quot; để lọc chi tiết các đơn hàng của từng tháng</p>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="bg-gray-50 border border-gray-200 text-xs font-bold py-1 px-3 rounded-xl cursor-pointer"
              >
                {availableYears.map(y => (
                  <option key={y} value={y}>Năm {y}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 pt-1">
            {yearMonthsData.map(m => {
              const isSelected = timeFilter === 'specific_month' && selectedMonth === m.month;
              const isCurrent = m.month === (now.getMonth() + 1) && selectedYear === now.getFullYear();
              return (
                <div
                  key={m.month}
                  onClick={() => {
                    setSelectedMonth(m.month);
                    setTimeFilter('specific_month');
                  }}
                  className={`p-3.5 rounded-2xl border transition-all cursor-pointer text-left relative ${
                    isSelected 
                      ? 'bg-brand-50/80 border-brand-500 ring-2 ring-brand-500/20 shadow-xs' 
                      : isCurrent
                      ? 'bg-amber-50/30 border-amber-300 hover:border-brand-400'
                      : 'bg-gray-50/60 border-gray-200/80 hover:bg-gray-50 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-bold text-gray-900">{m.label}</span>
                    {isCurrent && (
                      <span className="text-[9px] bg-amber-100 text-amber-800 font-bold px-1.5 py-0.2 rounded-full">Hiện tại</span>
                    )}
                  </div>
                  <div className="font-mono font-bold text-xs text-brand-700">
                    {formatVND(m.stats.paidRevenue)}
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[10px] text-gray-500">
                    <span>{m.stats.paidCount} đơn</span>
                    {m.stats.unpaidRevenue > 0 && (
                      <span className="text-amber-600 font-semibold">Chờ {formatVND(m.stats.unpaidRevenue)}</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* CHART & CASH FLOW SUMMARY */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Dynamic Bar Chart */}
        <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-gray-100 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-gray-100 pb-3 gap-2">
            <div>
              <h4 className="font-serif font-bold text-base text-gray-900">{chartData.title}</h4>
              <p className="text-xs text-gray-500">Biểu diễn số tiền thực thu đã hoàn tất thanh toán</p>
            </div>
            <span className="text-xs font-bold text-brand-600 bg-brand-50 px-3 py-1 rounded-xl border border-brand-200">
              Tổng thực thu: {formatVND(stats.current.paidRevenue)}
            </span>
          </div>

          {/* Chart Bars */}
          <div className="pt-6">
            {chartData.items.length > 0 ? (
              <div className="flex items-end gap-1.5 sm:gap-2 h-52 overflow-x-auto pb-2 scrollbar-thin">
                {chartData.items.map((item, idx) => {
                  const heightPct = Math.max(6, Math.round((item.amount / maxChartAmount) * 100));
                  return (
                    <div 
                      key={idx} 
                      className="flex-1 min-w-[28px] max-w-[48px] flex flex-col items-center h-full justify-end group relative"
                    >
                      {/* Tooltip on hover */}
                      <div className="absolute -top-10 opacity-0 group-hover:opacity-100 transition-opacity bg-gray-900 text-white text-[10px] py-1 px-2 rounded-lg pointer-events-none whitespace-nowrap z-20 shadow-md">
                        <div className="font-bold">{item.subLabel || item.label}: {formatVND(item.amount)}</div>
                        <div className="text-gray-300 text-[9px]">{item.paidCount}/{item.count} đơn đã thu</div>
                      </div>

                      <div className="w-full bg-gray-100/80 rounded-xl h-full flex items-end p-1">
                        <div 
                          style={{ height: `${heightPct}%` }}
                          className={`w-full rounded-lg transition-all duration-300 ${
                            item.isToday 
                              ? 'bg-brand-600 shadow-md shadow-brand-500/30 ring-1 ring-brand-700' 
                              : item.amount > 0 ? 'bg-amber-400 group-hover:bg-amber-500' : 'bg-transparent'
                          }`}
                        />
                      </div>

                      <span className={`text-[11px] font-bold mt-2 truncate max-w-full ${item.isToday ? 'text-brand-600 underline' : 'text-gray-600'}`}>
                        {item.label}
                      </span>
                      <span className="text-[9px] text-gray-400">
                        {item.count > 0 ? `${item.paidCount}đ` : '-'}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="h-48 flex items-center justify-center text-gray-400 text-xs">
                Chưa có dữ liệu biểu đồ cho khoảng thời gian này.
              </div>
            )}
          </div>
        </div>

        {/* Revenue Breakdown */}
        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm space-y-4">
          <div className="border-b border-gray-100 pb-3">
            <h4 className="font-serif font-bold text-base text-gray-900">Cơ Cấu Nguồn Thu & Dòng Tiền</h4>
            <p className="text-xs text-gray-500">Phân loại theo ({periodTitle})</p>
          </div>

          <div className="space-y-3 pt-1">
            {/* Thực thu đã vào tài khoản */}
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200">
              <div className="flex justify-between items-center text-xs mb-1">
                <span className="font-bold text-emerald-900 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Thực Thu (Đã Thanh Toán)
                </span>
                <span className="font-bold text-emerald-950 text-sm font-mono">{formatVND(stats.current.paidRevenue)}</span>
              </div>
              <p className="text-[11px] text-emerald-700">{stats.current.paidCount} đơn đã thanh toán xong</p>
            </div>

            {/* Chưa thanh toán / Chờ thu */}
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200">
              <div className="flex justify-between items-center text-xs mb-1">
                <span className="font-bold text-amber-900 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-amber-600" /> Chờ Khách Trả Tiền
                </span>
                <span className="font-bold text-amber-950 text-sm font-mono">{formatVND(stats.current.unpaidRevenue)}</span>
              </div>
              <p className="text-[11px] text-amber-700">{stats.current.unpaidCount} đơn chưa hoàn tất thu tiền</p>
            </div>

            {/* Rent Revenue */}
            <div className="p-3 rounded-2xl bg-gray-50 border border-gray-100">
              <div className="flex justify-between items-center text-xs mb-1">
                <span className="font-medium text-gray-700 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-gray-500" /> Doanh Thu Cho Thuê
                </span>
                <span className="font-bold text-gray-900 font-mono">{formatVND(stats.current.rentRevenue)}</span>
              </div>
            </div>

            {/* Buy Revenue */}
            {stats.current.buyRevenue > 0 && (
              <div className="p-3 rounded-2xl bg-gray-50 border border-gray-100">
                <div className="flex justify-between items-center text-xs mb-1">
                  <span className="font-medium text-gray-700 flex items-center gap-1.5">
                    <ShoppingBag className="w-3.5 h-3.5 text-gray-500" /> Doanh Thu Bán Đứt
                  </span>
                  <span className="font-bold text-gray-900 font-mono">{formatVND(stats.current.buyRevenue)}</span>
                </div>
              </div>
            )}

            {/* Deposit Unreturned & Refunded */}
            <div className="p-3.5 rounded-2xl bg-rose-50/70 border border-rose-200">
              <div className="flex justify-between items-center text-xs mb-1">
                <span className="font-bold text-rose-900 flex items-center gap-1.5">
                  <Wallet className="w-3.5 h-3.5 text-rose-600" /> Tiền Cọc Chưa Trả (Trong Kỳ)
                </span>
                <span className="font-bold text-rose-700 text-sm font-mono">{formatVND(stats.current.unreturnedDepositTotal)}</span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-rose-700">
                <span>{stats.current.unreturnedDepositCount} đơn đang giữ cọc</span>
                {stats.current.refundedDepositTotal > 0 && (
                  <span className="text-emerald-700 font-medium">
                    Đã hoàn: {formatVND(stats.current.refundedDepositTotal)}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ORDERS CONTRIBUTING TO THIS PERIOD */}
      <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3 border-b border-gray-100 pb-3">
          <div>
            <h4 className="font-serif font-bold text-base text-gray-900 flex items-center gap-2">
              Danh Sách Đơn Hàng ({displayedOrders.length} / {timeFilteredOrders.length} đơn)
            </h4>
            <p className="text-xs text-gray-500">
              {periodTitle} • Bấm nút &quot;Thu Tiền&quot; để xác nhận đơn đã hoàn tất thanh toán
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
            {/* Search Input */}
            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Tìm mã đơn, tên, SĐT khách..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-gray-50 border border-gray-200 text-xs rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>

            {/* Payment filter pills */}
            <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-2xl text-xs font-semibold">
              <button
                onClick={() => setPaymentFilter('all')}
                className={`px-3 py-1.5 rounded-xl transition-all ${
                  paymentFilter === 'all' ? 'bg-white text-gray-900 shadow-xs font-bold' : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Tất cả ({timeFilteredOrders.length})
              </button>
              <button
                onClick={() => setPaymentFilter('paid')}
                className={`px-3 py-1.5 rounded-xl transition-all ${
                  paymentFilter === 'paid' ? 'bg-emerald-600 text-white shadow-xs font-bold' : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                ✓ Đã thu ({stats.current.paidCount})
              </button>
              <button
                onClick={() => setPaymentFilter('unpaid')}
                className={`px-3 py-1.5 rounded-xl transition-all ${
                  paymentFilter === 'unpaid' ? 'bg-amber-500 text-white shadow-xs font-bold' : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                ⏳ Chưa thu ({stats.current.unpaidCount})
              </button>
              <button
                onClick={() => setPaymentFilter('unreturned_deposit')}
                className={`px-3 py-1.5 rounded-xl transition-all ${
                  paymentFilter === 'unreturned_deposit' ? 'bg-rose-600 text-white shadow-xs font-bold' : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                💰 Chưa trả cọc ({stats.current.unreturnedDepositCount})
              </button>
            </div>

            {/* Export CSV Button */}
            {displayedOrders.length > 0 && (
              <button
                onClick={handleExportCSV}
                title="Tải file Excel / CSV báo cáo"
                className="p-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl transition-colors flex items-center gap-1 text-xs font-bold px-3 py-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Xuất CSV</span>
              </button>
            )}
          </div>
        </div>

        {displayedOrders.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-gray-200/80 text-gray-500 font-semibold bg-gray-50/50">
                  <th className="py-3 px-3 rounded-l-xl">Mã Đơn</th>
                  <th className="py-3 px-3">Khách Hàng</th>
                  <th className="py-3 px-3">Sản Phẩm</th>
                  <th className="py-3 px-3">Ngày Tạo</th>
                  <th className="py-3 px-3 text-center">Thanh Toán</th>
                  <th className="py-3 px-3 text-right">Tiền Cọc</th>
                  <th className="py-3 px-3 text-right">Doanh Thu Thuần</th>
                  <th className="py-3 px-3 text-center rounded-r-xl">Thao Tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {displayedOrders.map(order => {
                  const isPaid = order.paymentStatus === 'paid';
                  const isUpdating = updatingOrderId === order.id;
                  const isRefunding = refundingOrderId === order.id;
                  const hasUnreturnedDeposit = isDepositUnreturned(order);
                  const netRevenue = Math.max(0, (order.totalAmount || 0) - (order.depositTotal || 0));

                  return (
                    <tr key={order.id} className="hover:bg-gray-50/80 transition-colors">
                      <td className="py-3 px-3 font-mono font-bold text-brand-600">
                        {order.code}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-medium text-gray-900">{order.customerName}</div>
                        <div className="text-[10px] text-gray-400 font-mono">{order.customerPhone}</div>
                      </td>
                      <td className="py-3 px-3 max-w-[200px] truncate text-gray-700">
                        {order.items.map(i => i.productTitle).join(', ')}
                      </td>
                      <td className="py-3 px-3 text-gray-500 whitespace-nowrap">
                        {formatDateVN(order.createdAt || '')}
                      </td>
                      <td className="py-3 px-3 text-center">
                        {isPaid ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            Đã thanh toán
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                            <Clock className="w-3 h-3 text-amber-600" />
                            Chưa thu tiền
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-mono whitespace-nowrap">
                        {(order.depositTotal || 0) > 0 ? (
                          <div>
                            <div className={`font-bold text-xs ${hasUnreturnedDeposit ? 'text-rose-600' : 'text-gray-500'}`}>
                              {formatVND(order.depositTotal)}
                            </div>
                            {hasUnreturnedDeposit ? (
                              <span className="inline-block mt-0.5 px-1.5 py-0.2 rounded-md text-[9px] font-bold bg-rose-100 text-rose-700">
                                Chưa trả cọc
                              </span>
                            ) : (
                              <span className="inline-block mt-0.5 px-1.5 py-0.2 rounded-md text-[9px] font-medium bg-emerald-50 text-emerald-700">
                                ✓ Đã hoàn cọc
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-gray-300">-</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-mono">
                        <div className="font-bold text-brand-600 text-xs">
                          {formatVND(netRevenue)}
                        </div>
                        {order.depositTotal > 0 && (
                          <div className="text-[10px] text-gray-400">
                            (Đã trừ cọc {formatVND(order.depositTotal)})
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <div className="flex flex-wrap items-center justify-center gap-1.5">
                          {!isPaid && (
                            <button
                              onClick={() => handleQuickMarkPaid(order.id)}
                              disabled={isUpdating}
                              className="px-2.5 py-1 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-[11px] transition-all flex items-center gap-1 shadow-2xs disabled:opacity-60"
                              title="Bấm để xác nhận khách đã trả tiền"
                            >
                              <Check className="w-3 h-3" />
                              <span>{isUpdating ? 'Đang lưu...' : 'Thu tiền'}</span>
                            </button>
                          )}
                          {hasUnreturnedDeposit && (
                            <button
                              onClick={() => handleQuickRefundDeposit(order)}
                              disabled={isRefunding}
                              className="px-2.5 py-1 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-bold text-[11px] transition-all flex items-center gap-1 shadow-2xs disabled:opacity-60"
                              title="Bấm để xác nhận đã hoàn trả tiền cọc cho khách"
                            >
                              <Undo2 className="w-3 h-3" />
                              <span>{isRefunding ? 'Đang lưu...' : 'Trả cọc'}</span>
                            </button>
                          )}
                          {isPaid && !hasUnreturnedDeposit && (
                            <span className="text-[11px] text-emerald-600 font-bold">✓ Hoàn tất</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-10 text-gray-400 text-xs">
            {searchQuery.trim() ? 'Không tìm thấy đơn hàng nào khớp với từ khóa tìm kiếm.' : 'Không có đơn hàng nào trong khoảng thời gian đã chọn.'}
          </div>
        )}
      </div>
    </div>
  );
};
