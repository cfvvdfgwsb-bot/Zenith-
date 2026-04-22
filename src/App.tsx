import { useState, useEffect, useMemo, ReactNode, useRef, createContext, useContext } from 'react';
import { motion, AnimatePresence, LayoutGroup } from 'motion/react';
import { 
  Calendar as CalendarIcon, 
  CheckCircle2, 
  Wallet, 
  Flame, 
  Timer, 
  Settings as SettingsIcon,
  Plus,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Clock,
  TrendingUp,
  Brain,
  History,
  MousePointer2,
  ListTodo,
  Circle,
  Trophy,
  Target,
  FileDown,
  Search,
  BookOpen,
  Car,
  Heart,
  DollarSign,
  Dumbbell,
  Rocket,
  Gamepad2,
  Camera,
  Star
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell
} from 'recharts';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { 
  format, 
  addMonths, 
  subMonths, 
  subDays,
  startOfMonth, 
  endOfMonth, 
  eachDayOfInterval, 
  isSameDay, 
  startOfWeek, 
  endOfWeek,
  addDays,
  differenceInHours,
  parse,
  isToday,
} from 'date-fns';
import { es } from 'date-fns/locale';
import { useStorage } from './hooks/useStorage';
import { AppState, ShiftType, Task, UserShift, Habit, FinancialRecord, cn } from './types';

type View = 'calendar' | 'tasks' | 'habits' | 'finances' | 'nofat' | 'focus' | 'goals' | 'settings';

type ToastType = 'success' | 'error' | 'info';

interface Toast {
  id: string;
  message: string;
  type: ToastType;
}

const ToastContext = createContext<{
  addToast: (message: string, type: ToastType) => void;
}>({ addToast: () => {} });

export const useToast = () => useContext(ToastContext);

export default function App() {
  const { state, setState, resetData, exportData, importData } = useStorage();
  const [currentView, setCurrentView] = useState<View>('calendar');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Simulate initial loading sequence
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 2500);
    return () => clearTimeout(timer);
  }, []);

  const sendSystemNotification = (title: string, body: string) => {
    if (Notification.permission === 'granted') {
      new Notification(title, {
        body,
        icon: 'https://picsum.photos/seed/zenith-logo/192/192',
      });
    }
  };

  const addToast = (message: string, type: ToastType = 'success') => {
    const id = Math.random().toString(36).substr(2, 9);
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3000);
  };

  // Notification Engine
  useEffect(() => {
    if (!state.settings.notificationsEnabled) return;

    const interval = setInterval(() => {
      const now = new Date();
      const timeString = format(now, 'HH:mm');
      
      // Task Reminders
      if (state.settings.notifyTasks) {
        state.tasks.forEach(task => {
          if (!task.isCompleted && task.date && isSameDay(new Date(task.date), now) && task.startTime === timeString) {
            const msg = `Próxima Tarea: ${task.title}`;
            addToast(msg, 'info');
            sendSystemNotification('Zenith Agenda', msg);
          }
        });
      }

      // Habit Reminders (General reminder at 20:00 if not all habits done)
      if (state.settings.notifyHabits && timeString === '20:00') {
         const todayStr = format(now, 'yyyy-MM-dd');
         const incompleteHabits = state.habits.filter(h => !h.completedDates.some(d => d.startsWith(todayStr)));
         if (incompleteHabits.length > 0) {
            const msg = `Aún te quedan ${incompleteHabits.length} hábitos pendientes por completar hoy`;
            addToast(msg, 'info');
            sendSystemNotification('Zenith Hábitos', msg);
         }
      }

      // Finance Reminders (Checking on Sunday 10:00 for weekly review)
      if (state.settings.notifyFinances && now.getDay() === 0 && timeString === '10:00') {
          const msg = "Turno de Finanzas: Es hora de revisar tus gastos de la semana";
          addToast(msg, 'info');
          sendSystemNotification('Zenith Finanzas', msg);
      }

    }, 60000); // Check every minute

    return () => clearInterval(interval);
  }, [state.settings, state.tasks, state.habits]);

  const renderView = () => {
    switch (currentView) {
      case 'calendar': return <CalendarView state={state} setState={setState} selectedDate={selectedDate} setSelectedDate={setSelectedDate} />;
      case 'tasks': return <TasksView state={state} setState={setState} selectedDate={selectedDate} />;
      case 'habits': return <HabitsView state={state} setState={setState} />;
      case 'finances': return <FinancesView state={state} setState={setState} />;
      case 'nofat': return <NoFatView state={state} setState={setState} />;
      case 'focus': return <FocusView />;
      case 'goals': return <GoalsView state={state} setState={setState} />;
      case 'settings': return <SettingsView state={state} setState={setState} resetData={resetData} exportData={exportData} importData={importData} />;
      default: return null;
    }
  };

  return (
    <ToastContext.Provider value={{ addToast }}>
      <AnimatePresence>
        {isLoading && <LoadingScreen />}
      </AnimatePresence>
      <div className="flex flex-col h-screen bg-[#FDFDFD] font-sans overflow-hidden text-[#1A1A1A] max-w-lg mx-auto border-x border-[#EDEDED] relative mesh-bg">
        {/* Toast Container */}
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[100] w-full max-w-[280px] space-y-2 pointer-events-none">
          <AnimatePresence>
            {toasts.map(toast => (
              <motion.div
                key={toast.id}
                initial={{ opacity: 0, y: -20, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
                className={cn(
                  "px-4 py-3 rounded-2xl shadow-2xl border flex items-center gap-3 backdrop-blur-xl pointer-events-auto",
                  toast.type === 'success' ? "bg-[#121212]/95 border-white/10 text-white" : 
                  toast.type === 'error' ? "bg-rose-500 border-rose-400 text-white" : 
                  "bg-white/90 border-gray-100 text-black"
                )}
              >
                {toast.type === 'success' && <CheckCircle2 size={16} className="text-emerald-400" />}
                {toast.type === 'error' && <Flame size={16} className="text-rose-100" />}
                <p className="text-[11px] font-black uppercase tracking-widest">{toast.message}</p>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* Premium Background Effects */}
      <div className="absolute top-[-10%] left-[-10%] w-[70%] h-[40%] bg-indigo-200/20 rounded-full blur-[120px] -z-10 animate-pulse" />
      <div className="absolute bottom-[5%] right-[-10%] w-[60%] h-[50%] bg-emerald-100/20 rounded-full blur-[140px] -z-10" />
      <div className="absolute top-[30%] right-[-20%] w-[40%] h-[30%] bg-amber-100/20 rounded-full blur-[100px] -z-10" />
      
      {/* Noise Overlay for Texture */}
      <div className="absolute inset-0 opacity-[0.015] pointer-events-none -z-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')]" />
      
      <main className="flex-1 overflow-y-auto pb-32 no-scrollbar relative z-10">
        <AnimatePresence mode="wait">
          {!isLoading && (
            <motion.div
              key={currentView}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              transition={{ duration: 0.15, ease: "easeOut" }}
              className="p-6"
            >
              {renderView()}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {!isLoading && (
        <motion.nav 
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="fixed bottom-8 left-8 right-8 max-w-[calc(100%-4rem)] mx-auto glass-card rounded-[2.5rem] p-1.5 flex justify-around items-center z-50 shadow-[0_20px_50px_rgba(0,0,0,0.1)] border-white/20"
        >
          <NavButton icon={<CalendarIcon size={18} />} active={currentView === 'calendar'} onClick={() => setCurrentView('calendar')} />
          <NavButton icon={<CheckCircle2 size={18} />} active={currentView === 'tasks'} onClick={() => setCurrentView('tasks')} />
          <NavButton icon={<Brain size={18} />} active={currentView === 'habits'} onClick={() => setCurrentView('habits')} />
          <NavButton icon={<Trophy size={18} />} active={currentView === 'goals'} onClick={() => setCurrentView('goals')} />
          <NavButton icon={<Flame size={18} />} active={currentView === 'nofat'} onClick={() => setCurrentView('nofat')} />
          <NavButton icon={<Timer size={18} />} active={currentView === 'focus'} onClick={() => setCurrentView('focus')} />
          <NavButton icon={<Wallet size={18} />} active={currentView === 'finances'} onClick={() => setCurrentView('finances')} />
          <NavButton icon={<SettingsIcon size={18} />} active={currentView === 'settings'} onClick={() => setCurrentView('settings')} />
        </motion.nav>
      )}
      </div>
    </ToastContext.Provider>
  );
}

function NavButton({ icon, active, onClick }: { icon: ReactNode, active: boolean, onClick: () => void }) {
  return (
    <motion.button 
      variants={itemVariants}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className={cn(
        "relative flex items-center justify-center w-12 h-12 rounded-2xl transition-all duration-300",
        active ? "text-[#1A1A1A]" : "text-gray-400 hover:text-gray-600"
      )}
    >
      {active && (
        <motion.div 
          layoutId="tab-active"
          transition={{ type: "spring", bounce: 0.25, duration: 0.5 }}
          className="absolute inset-0 bg-white rounded-2xl -z-10 shadow-md border border-gray-100"
        />
      )}
      <div className={cn("relative z-10 transition-all duration-300", active ? "scale-110" : "scale-100")}>
        {icon}
      </div>
    </motion.button>
  );
}

function LoadingScreen() {
  const letters = "ZENITH".split("");
  
  return (
    <motion.div 
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 1, ease: [0.19, 1, 0.22, 1] }}
      className="fixed inset-0 z-[200] bg-[#121212] flex flex-col items-center justify-center overflow-hidden"
    >
      {/* Texture & Glow */}
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-[url('https://grainy-gradients.vercel.app/noise.svg')]" />
      <motion.div 
        animate={{ 
          scale: [1, 1.2, 1],
          opacity: [0.15, 0.25, 0.15]
        }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-[40%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] bg-indigo-500/20 rounded-full blur-[100px]" 
      />
      
      <div className="flex gap-3 mb-6">
        {letters.map((char, i) => (
          <motion.span
            key={i}
            initial={{ y: 40, opacity: 0, filter: "blur(10px)" }}
            animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
            transition={{
              duration: 1.2,
              delay: i * 0.12,
              ease: [0.215, 0.61, 0.355, 1]
            }}
            className="text-5xl font-display font-medium tracking-[0.2em] text-white"
          >
            {char}
          </motion.span>
        ))}
      </div>
      
      <motion.div 
        initial={{ width: 0, opacity: 0 }}
        animate={{ width: 60, opacity: 1 }}
        transition={{ delay: 1, duration: 1.5, ease: "circOut" }}
        className="h-[1px] bg-white/20"
      />
      
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.8, duration: 1 }}
        className="mt-12 flex flex-col items-center gap-2"
      >
        <p className="text-[9px] font-black uppercase tracking-[0.8em] text-white/30 italic">Personal OS</p>
        <motion.div 
          animate={{ opacity: [0.2, 0.5, 0.2] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="flex gap-1"
        >
          <div className="w-1 h-1 rounded-full bg-white/20" />
          <div className="w-1 h-1 rounded-full bg-white/20" />
          <div className="w-1 h-1 rounded-full bg-white/20" />
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

const COLORS = ['#6366F1', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4', '#2563EB'];

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.03
    }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0 }
};

// --- CALENDAR VIEW ---
function CalendarView({ state, setState, selectedDate, setSelectedDate }: { state: AppState, setState: (s: any) => void, selectedDate: Date, setSelectedDate: (d: Date) => void }) {
  const [paintMode, setPaintMode] = useState(false);
  const [activeShiftToPaint, setActiveShiftToPaint] = useState<ShiftType | null>(null);

  const monthStart = startOfMonth(selectedDate);
  const monthEnd = endOfMonth(selectedDate);
  const calendarDays = eachDayOfInterval({
    start: startOfWeek(monthStart, { weekStartsOn: 1 }),
    end: endOfWeek(monthEnd, { weekStartsOn: 1 })
  });

  const getDayShifts = (date: Date) => {
    return state.userShifts.filter(s => isSameDay(new Date(s.date), date));
  };

  const getDayTasks = (date: Date) => {
    return state.tasks.filter(t => t.date && isSameDay(new Date(t.date), date));
  };

  const toggleShift = (date: Date, type: ShiftType) => {
    const config = state.shiftConfigs.find(c => c.type === type);
    if (!config) return; // Silent return if config missing
    const existingIndex = state.userShifts.findIndex(s => isSameDay(new Date(s.date), date) && s.type === type);
    
    if (existingIndex !== -1) {
      // If painting, just remove without confirm for speed
      if (paintMode) {
        setState((prev: AppState) => ({
          ...prev,
          userShifts: prev.userShifts.filter((_, i) => i !== existingIndex)
        }));
      } else if (window.confirm('¿Eliminar este turno?')) {
        setState((prev: AppState) => ({
          ...prev,
          userShifts: prev.userShifts.filter((_, i) => i !== existingIndex)
        }));
      }
    } else {
      const newShift: UserShift = {
        id: Math.random().toString(36).substr(2, 9),
        date: date.toISOString(),
        type,
        startTime: config.startTime,
        endTime: config.endTime
      };
      setState((prev: AppState) => ({
        ...prev,
        userShifts: [...prev.userShifts, newShift]
      }));
    }
  };

  const handleDayClick = (date: Date) => {
    if (paintMode && activeShiftToPaint) {
      toggleShift(date, activeShiftToPaint);
    } else {
      setSelectedDate(date);
    }
  };

  const calculateHours = (shifts: UserShift[]) => {
    return shifts.reduce((acc, s) => {
      const start = parse(s.startTime, 'HH:mm', new Date());
      let end = parse(s.endTime, 'HH:mm', new Date());
      if (end < start) end = addDays(end, 1);
      return acc + differenceInHours(end, start);
    }, 0);
  };

  const workedHours = calculateHours(getDayShifts(selectedDate));
  const freeHours = 24 - workedHours;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <header className="space-y-4">
        <h1 className="text-4xl font-display font-medium tracking-tight">Ecosistema</h1>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1">
            <motion.button whileTap={{ scale: 0.9 }} onClick={() => setSelectedDate(subMonths(selectedDate, 1))} className="p-2 hover:bg-gray-100 rounded-lg active:scale-95 transition-colors"><ChevronLeft size={18}/></motion.button>
            <span className="text-xs font-black uppercase tracking-[0.2em] min-w-[120px] text-center">{format(selectedDate, 'MMMM yyyy', { locale: es })}</span>
            <motion.button whileTap={{ scale: 0.9 }} onClick={() => setSelectedDate(addMonths(selectedDate, 1))} className="p-2 hover:bg-gray-100 rounded-lg active:scale-95 transition-colors"><ChevronRight size={18}/></motion.button>
          </div>
          <motion.button 
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setPaintMode(!paintMode)}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
              paintMode ? "bg-blue-600 text-white shadow-lg" : "bg-gray-100 text-gray-500"
            )}
          >
            <MousePointer2 size={12} fill={paintMode ? "white" : "transparent"} />
            Modo Pintar
          </motion.button>
        </div>
      </header>

      {paintMode && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }} 
          animate={{ opacity: 1, y: 0 }}
          className="flex justify-around bg-gray-50 p-2 rounded-2xl border border-gray-100"
        >
           {state.shiftConfigs.map(c => (
             <motion.button
               key={c.type}
               whileHover={{ scale: 1.02 }}
               whileTap={{ scale: 0.95 }}
               onClick={() => setActiveShiftToPaint(activeShiftToPaint === c.type ? null : c.type)}
               className={cn(
                 "flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-tighter transition-all",
                 activeShiftToPaint === c.type ? "bg-white shadow-sm ring-1 ring-black/5" : "text-gray-400 opacity-60"
               )}
               style={activeShiftToPaint === c.type ? { color: c.color } : {}}
             >
               <span className="mr-1 text-lg leading-none">
                 {c.type === 'morning' ? '☀️' : c.type === 'afternoon' ? '🌓' : c.type === 'night' ? '🌑' : '➗'}
               </span>
               <span className="truncate">
                 {c.type === 'morning' ? 'Mañana' : c.type === 'afternoon' ? 'Tarde' : c.type === 'night' ? 'Noche' : 'P. Partida'}
               </span>
             </motion.button>
           ))}
        </motion.div>
      )}

      {/* Modern Grid Calendar */}
      <div className="border border-[#EDEDED] divide-y divide-[#EDEDED] rounded-xl overflow-hidden shadow-sm">
        <div className="grid grid-cols-7 divide-x divide-[#EDEDED] bg-gray-50/50">
          {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map(d => (
            <div key={d} className="text-center text-[9px] font-black text-gray-400 py-3">{d}</div>
          ))}
        </div>
        <motion.div 
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="grid grid-cols-7 divide-x divide-[#EDEDED]"
        >
          {calendarDays.map((date, i) => {
            const dayShifts = getDayShifts(date);
            const dayTasks = getDayTasks(date);
            const isSelected = isSameDay(date, selectedDate);
            const isTodayDate = isToday(date);
            const isCurrentMonth = date.getMonth() === selectedDate.getMonth();

            return (
              <motion.button
                key={i}
                variants={itemVariants}
                whileHover={{ backgroundColor: 'rgba(0,0,0,0.02)' }}
                whileTap={{ scale: 0.95 }}
                onClick={() => handleDayClick(date)}
                className={cn(
                  "aspect-[4/5] p-1 flex flex-col items-center justify-between transition-all relative border-b border-[#EDEDED] active:scale-95",
                  isSelected ? "bg-blue-50/30" : "bg-white hover:bg-gray-50",
                  !isCurrentMonth && "bg-gray-50/30"
                )}
              >
                <div className="relative flex items-center justify-center p-0.5">
                  {isTodayDate && (
                    <motion.div 
                      layoutId="today"
                      className="absolute inset-0 bg-blue-600 rounded-lg -z-0"
                      initial={false}
                    />
                  )}
                  <span className={cn(
                    "text-[11px] font-medium transition-all relative z-10 p-1",
                    isTodayDate ? "text-white font-black" : isCurrentMonth ? "text-[#1A1A1A]" : "text-gray-300"
                  )}>
                    {format(date, 'd')}
                  </span>
                </div>
                
                {/* Visual Indicators */}
                <div className="flex flex-col gap-1 w-full px-1 mb-1">
                  {/* Shifts */}
              <div className="flex flex-wrap gap-0.5 justify-center pointer-events-none mt-1">
                {dayShifts.map(s => (
                  <span key={s.id} className="text-[10px] leading-none transform translate-y-[-2px]">
                    {s.type === 'morning' ? '☀️' : s.type === 'afternoon' ? '🌓' : s.type === 'night' ? '🌑' : '➗'}
                  </span>
                ))}
              </div>
                  {/* Tasks */}
                  <div className="flex flex-wrap gap-0.5 justify-center max-w-full">
                    {dayTasks.map(t => (
                      t.isCompleted ? (
                        <CheckCircle2 key={t.id} size={8} className="text-[#10B981]" strokeWidth={3} />
                      ) : (
                        <Circle key={t.id} size={8} className="text-[#1A1A1A]/80" strokeWidth={3} />
                      )
                    ))}
                  </div>
                </div>
              </motion.button>
            );
          })}
        </motion.div>
      </div>

      {/* Details - Technical Recipe styling */}
      {!paintMode && (
        <section className="space-y-6 pt-4 border-t border-gray-100">
          <div className="flex items-baseline justify-between">
            <h2 className="text-[10px] font-black uppercase tracking-[0.3em] text-gray-400 italic">Resumen del Día</h2>
            <p className="text-[10px] font-medium text-gray-400 lowercase">{format(selectedDate, 'EEEE, d MMMM', { locale: es })}</p>
          </div>
          
          <div className="grid grid-cols-2 gap-px bg-gray-100 border border-gray-100 rounded-2xl overflow-hidden shadow-inner">
            <div className="bg-white p-6 space-y-1">
              <span className="text-[8px] font-black uppercase tracking-widest text-[#1A1A1A]/30">Esfuerzo</span>
              <p className="text-3xl font-display font-medium">{workedHours}h</p>
            </div>
            <div className="bg-white p-6 space-y-1">
              <span className="text-[8px] font-black uppercase tracking-widest text-green-600/30">Ocio</span>
              <p className="text-3xl font-display font-medium text-green-600">{freeHours}h</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3">
             {(['morning', 'afternoon', 'night', 'split'] as ShiftType[]).map(type => {
              const config = state.shiftConfigs.find(c => c.type === type);
              if (!config) return null;
              const hasShift = state.userShifts.some(s => isSameDay(new Date(s.date), selectedDate) && s.type === type);
              return (
                <button
                  key={type}
                  onClick={() => toggleShift(selectedDate, type)}
                  className={cn(
                    "relative overflow-hidden w-full p-4 rounded-xl text-left border flex items-center justify-between transition-all active:scale-[0.98]",
                    hasShift ? "bg-white border-gray-900 text-black shadow-md" : "bg-gray-50 border-transparent text-gray-300"
                  )}
                >
                  <div className="flex items-center gap-4">
                    <div className="w-8 h-8 flex items-center justify-center bg-gray-50 rounded-lg text-xl">
                      {type === 'morning' ? '☀️' : type === 'afternoon' ? '🌓' : type === 'night' ? '🌑' : '➗'}
                    </div>
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-widest leading-none mb-1">
                        Turno {type === 'morning' ? 'Mañana' : type === 'afternoon' ? 'Tarde' : type === 'night' ? 'Noche' : 'Jornada Partida'}
                      </p>
                      <p className="text-xs font-mono opacity-60">{config.startTime} - {config.endTime}</p>
                    </div>
                  </div>
                  {hasShift ? <History className="text-gray-900" size={16} strokeWidth={3} /> : <Plus size={16} />}
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

// --- TASKS VIEW ---
function TasksView({ state, setState, selectedDate }: { state: AppState, setState: (s: any) => void, selectedDate: Date }) {
  const [newToken, setNewToken] = useState('');
  const [duration, setDuration] = useState<number | null>(30);
  const [searchQuery, setSearchQuery] = useState('');
  const [durationMode, setDurationMode] = useState<'min' | 'hour'>('min');
  const [timeValue, setTimeValue] = useState('1:30');
  const [startTime, setStartTime] = useState('');

  const { addToast } = useToast();

  const addTask = () => {
    if (!newToken.trim()) {
      addToast('El título es obligatorio', 'error');
      return;
    }
    let finalDuration = duration;
    
    if (duration !== null && durationMode === 'hour') {
      const parts = timeValue.split(':');
      const h = parseInt(parts[0]) || 0;
      const m = parseInt(parts[1]) || 0;
      finalDuration = (h * 60) + m;
    }

    const newTask: Task = {
      id: Math.random().toString(36).substr(2, 9),
      title: newToken,
      duration: finalDuration,
      isCompleted: false,
      date: selectedDate.toISOString(),
      startTime: startTime || undefined
    };
    setState((prev: AppState) => ({ ...prev, tasks: [...prev.tasks, newTask] }));
    setNewToken('');
    setStartTime('');
    addToast('Tarea añadida con éxito', 'success');
  };

  const formatMinutes = (m: number | null) => {
    if (m === null) return '0:00';
    const hrs = Math.floor(m / 60);
    const mins = m % 60;
    return `${hrs}:${mins.toString().padStart(2, '0')}`;
  };

  const tasksForDay = state.tasks.filter(t => t.date && isSameDay(new Date(t.date), selectedDate));
  
  const filteredTasks = useMemo(() => {
    if (!searchQuery.trim()) return tasksForDay;
    return state.tasks.filter(t => 
      t.title.toLowerCase().includes(searchQuery.toLowerCase())
    ).sort((a, b) => new Date(b.date || '').getTime() - new Date(a.date || '').getTime());
  }, [state.tasks, tasksForDay, searchQuery]);

  const workedTime = useMemo(() => state.userShifts.filter(s => isSameDay(new Date(s.date), selectedDate)).reduce((acc, s) => {
    const start = parse(s.startTime, 'HH:mm', new Date());
    let end = parse(s.endTime, 'HH:mm', new Date());
    if (end < start) end = addDays(end, 1);
    return acc + differenceInHours(end, start);
  }, 0), [state.userShifts, selectedDate]);

  const freeTime = 24 - workedTime;
  const totalTaskTime = tasksForDay.reduce((acc, t) => acc + (t.duration || 0), 0) / 60;
  const isOverLimit = totalTaskTime > freeTime;

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.5em] text-gray-400 mb-2">Plan Maestro</p>
          <h1 className="text-4xl font-display font-medium tracking-tight">Agenda</h1>
        </div>
        
        <div className="relative">
          <Search size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300" />
          <input 
            type="text" 
            placeholder="Buscar tarea o evento (ej: Alberto, Peluquería)..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-gray-50 border border-gray-100 rounded-2xl pl-10 pr-4 py-3 text-xs font-medium outline-none focus:bg-white focus:border-blue-100 transition-all placeholder:text-gray-300"
          />
        </div>
      </header>

      {!searchQuery && (
        <div className="grid grid-cols-1 divide-y divide-gray-100 bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden animate-in fade-in slide-in-from-top-2">
          <div className="p-6 flex justify-between items-center bg-gray-50/50">
            <div>
                <span className="text-[8px] font-black uppercase tracking-widest text-gray-400">Ventana Libre</span>
                <p className="text-2xl font-mono font-medium">{freeTime.toFixed(1)}h</p>
            </div>
            <div className="text-right">
                <span className="text-[8px] font-black uppercase tracking-widest text-gray-400">Estimación</span>
                <p className={cn("text-2xl font-mono font-medium", isOverLimit ? "text-red-500 underline" : "text-blue-600")}>
                  {totalTaskTime.toFixed(1)}h
                </p>
            </div>
          </div>
          <div className="p-6 space-y-4">
            <input 
              type="text" 
              value={newToken}
              onChange={(e) => setNewToken(e.target.value)}
              placeholder="Propósito para hoy..."
              className="w-full text-base font-medium outline-none placeholder:text-gray-300"
            />
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
              <div className="flex items-center gap-3 bg-gray-50 px-4 py-2 rounded-xl flex-1 sm:flex-none">
                <Clock size={14} className="text-gray-400" />
                {duration !== null ? (
                  <>
                    {durationMode === 'min' ? (
                      <input 
                        type="number" 
                        step={5}
                        value={duration}
                        onChange={(e) => setDuration(parseInt(e.target.value) || 0)}
                        className="w-12 bg-transparent text-sm font-black font-mono outline-none"
                      />
                    ) : (
                      <input 
                        type="text"
                        value={timeValue}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (/^(\d{0,2}):?(\d{0,2})$/.test(val)) {
                            setTimeValue(val);
                          }
                        }}
                        onBlur={() => {
                          if (!timeValue.includes(':')) {
                            setTimeValue(timeValue + ':00');
                          }
                        }}
                        className="w-16 bg-transparent text-sm font-black font-mono outline-none"
                      />
                    )}
                    <button 
                      onClick={() => setDurationMode(durationMode === 'min' ? 'hour' : 'min')}
                      className="text-[10px] font-black uppercase text-gray-400 hover:text-black transition-colors underline underline-offset-4 decoration-current/30 decoration-dashed active:scale-95"
                    >
                      {durationMode}
                    </button>
                  </>
                ) : (
                  <span className="text-[10px] font-black uppercase text-blue-500 tracking-wider">Sin definir</span>
                )}
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setDuration(duration === null ? (durationMode === 'min' ? 30 : 90) : null)}
                  className="ml-auto text-[8px] font-black uppercase bg-white border border-gray-100 px-2 py-1 rounded-md text-gray-400 shadow-sm"
                >
                  {duration === null ? (durationMode === 'min' ? 'Añadir min' : 'Añadir h') : 'Sin definir'}
                </motion.button>
              </div>
              
              <div className="flex items-center gap-3 bg-gray-50 px-4 py-2 rounded-xl flex-1 sm:flex-none">
                <Timer size={14} className="text-gray-400" />
                <input 
                  type="time" 
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="bg-transparent text-[10px] font-black uppercase text-gray-400 outline-none"
                />
              </div>

              <motion.button 
                whileHover={{ scale: 1.02, backgroundColor: 'rgba(0,0,0,0.9)' }}
                whileTap={{ scale: 0.98 }}
                animate={!newToken.trim() && newToken.length > 0 ? { x: [0, -5, 5, -5, 5, 0] } : {}}
                onClick={addTask}
                className="flex-1 glass-dark text-white py-3 rounded-xl font-black uppercase tracking-widest text-[9px] shadow-xl transition-all"
              >
                Añadir Tarea
              </motion.button>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-4">
        <h3 className="text-[10px] font-black uppercase tracking-widest text-gray-300 italic px-2">
          {searchQuery ? `Resultados para "${searchQuery}"` : "Lista de tareas"}
        </h3>
        <motion.div 
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="space-y-2"
        >
          {filteredTasks.map(task => (
            <motion.div 
              layout
              key={task.id}
              variants={itemVariants}
              whileHover={{ x: 4 }}
              className="bg-white border border-gray-100 p-5 rounded-2xl flex items-center justify-between group shadow-sm transition-shadow hover:shadow-md"
            >
              <div className="flex items-center gap-4">
                <motion.button 
                  whileTap={{ scale: 0.8 }}
                  whileHover={{ scale: 1.1 }}
                  onClick={() => setState((prev: AppState) => ({
                    ...prev,
                    tasks: prev.tasks.map(t => t.id === task.id ? { ...t, isCompleted: !t.isCompleted } : t)
                  }))}
                  className={cn(
                    "w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all",
                    task.isCompleted ? "bg-[#121212] border-[#121212] text-white shadow-lg" : "border-gray-200"
                  )}
                >
                  {task.isCompleted && <CheckCircle2 size={16} strokeWidth={3} />}
                </motion.button>
              <div>
                <h4 
                  contentEditable
                  onBlur={(e) => {
                    const newTitle = e.currentTarget.textContent || task.title;
                    setState((prev: AppState) => ({
                      ...prev,
                      tasks: prev.tasks.map(t => t.id === task.id ? { ...t, title: newTitle } : t)
                    }));
                  }}
                  suppressContentEditableWarning
                  className={cn("text-sm font-bold tracking-tight outline-none focus:bg-gray-50 px-1 rounded flex items-center gap-2", task.isCompleted && "line-through text-gray-300 opacity-50")}
                >
                  {task.title}
                  {task.startTime && (
                    <span className="bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded-lg text-[8px] flex items-center gap-1 font-black shrink-0 shadow-sm border border-blue-100/50">
                      <Clock size={10} /> {task.startTime}
                    </span>
                  )}
                  <MousePointer2 size={12} className="text-blue-500 opacity-40 shrink-0" />
                </h4>
                <p className="text-[9px] font-mono font-bold text-gray-400 uppercase tracking-widest mt-0.5">
                  {task.duration !== null ? (task.duration >= 60 ? formatMinutes(task.duration) : `${task.duration} min`) : 'Sin definir'} / {searchQuery && task.date ? format(new Date(task.date), 'd MMM yyyy', { locale: es }) : 'hoy'}
                </p>
              </div>
              </div>
              <button 
                onClick={() => setState((prev: AppState) => ({ ...prev, tasks: prev.tasks.filter(t => t.id !== task.id) }))}
                className="p-3 text-red-400 hover:text-red-600 transition-all active:scale-90 bg-red-50/50 rounded-xl"
              >
                <Trash2 size={18} />
              </button>
            </motion.div>
          ))}
          {filteredTasks.length === 0 && (
            <div className="text-center py-20 bg-gray-50/50 rounded-3xl border-2 border-dashed border-gray-100">
              <ListTodo className="mx-auto text-gray-200 mb-2" size={40} />
              <p className="text-[10px] font-black uppercase tracking-widest text-gray-300">
                {searchQuery ? "No se encontraron resultados" : "Lista vacía"}
              </p>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}

// --- HABITS VIEW ---
function HabitsView({ state, setState }: { state: AppState, setState: (s: any) => void }) {
  const [newHabit, setNewHabit] = useState('');
  const today = format(new Date(), 'yyyy-MM-dd');

  const { addToast } = useToast();

  const addHabit = () => {
    if (!newHabit.trim()) {
      addToast('Define el hábito', 'error');
      return;
    }
    const habit: Habit = {
      id: Math.random().toString(36).substr(2, 9),
      name: newHabit,
      completedDates: [],
      streak: 0
    };
    setState((prev: AppState) => ({ ...prev, habits: [...prev.habits, habit] }));
    setNewHabit('');
    addToast('Hábito creado', 'success');
  };

  const toggleHabitDate = (id: string, dateStr: string) => {
    setState((prev: AppState) => {
      const habits = prev.habits.map(h => {
        if (h.id !== id) return h;
        const isCompletedOnDate = h.completedDates.includes(dateStr);
        const newDates = isCompletedOnDate 
          ? h.completedDates.filter(d => d !== dateStr)
          : [...h.completedDates, dateStr];
        
        // Calculate Streak based on full history
        let currentStreak = 0;
        let d = new Date();
        const dateNowStr = format(d, 'yyyy-MM-dd');
        
        // If today isn't done, check if yesterday was done to keep the streak visual until end of day
        if (!newDates.includes(dateNowStr)) {
          d.setDate(d.getDate() - 1);
        }
        
        while (newDates.includes(format(d, 'yyyy-MM-dd'))) {
          currentStreak++;
          d.setDate(d.getDate() - 1);
        }

        return { ...h, completedDates: newDates, streak: currentStreak };
      });
      return { ...prev, habits };
    });
  };

  // Fixed Weekly View (Monday to Sunday) - Resets every Monday
  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
  const currentWeekDays = Array.from({ length: 7 }, (_, i) => 
    format(addDays(weekStart, i), 'yyyy-MM-dd')
  );

  return (
    <div className="space-y-8 animate-in slide-in-from-right-1 duration-300">
      <header>
        <p className="text-[10px] font-black uppercase tracking-[0.5em] text-gray-400 mb-2">Seguimiento Semanal</p>
        <h1 className="text-4xl font-display font-medium tracking-tight">Mis Hábitos</h1>
      </header>

      <div className="relative group">
        <input 
          type="text" 
          value={newHabit}
          onChange={(e) => setNewHabit(e.target.value)}
          placeholder="Nuevo hábito..."
          className="w-full glass-dark text-white rounded-3xl px-6 py-6 font-medium outline-none placeholder:text-gray-500 shadow-2xl transition-all"
        />
        <motion.button 
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.9 }}
          onClick={addHabit} 
          className="absolute right-3 top-3 bottom-3 aspect-square bg-white text-black rounded-xl flex items-center justify-center transition-transform"
        >
          <Plus size={24} strokeWidth={3} />
        </motion.button>
      </div>

      <motion.div 
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 gap-6"
      >
        {state.habits.map(h => {
          const totalDays = h.completedDates.length;
          const weeksTotal = (totalDays / 7).toFixed(1);

          return (
            <motion.div 
              layout
              key={h.id}
              variants={itemVariants}
              whileHover={{ scale: 1.01, y: -2 }}
              className="bg-white border border-gray-100 p-6 rounded-[2.5rem] flex flex-col gap-6 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className={cn(
                    "w-12 h-12 rounded-2xl flex items-center justify-center transition-all bg-gray-50 text-gray-400 border border-gray-100",
                    h.streak > 0 && "bg-orange-50 text-orange-500 border-orange-100 shadow-sm"
                  )}>
                    <Flame size={24} strokeWidth={3} />
                  </div>
                  <div>
                    <h4 
                      contentEditable
                      onBlur={(e) => {
                        const newName = e.currentTarget.textContent || h.name;
                        setState((prev: AppState) => ({
                          ...prev,
                          habits: prev.habits.map(hab => hab.id === h.id ? { ...hab, name: newName } : hab)
                        }));
                      }}
                      suppressContentEditableWarning
                      className="font-bold tracking-tight text-[#1A1A1A] outline-none focus:bg-gray-50 px-1 rounded flex items-center gap-2"
                    >
                      {h.name}
                    </h4>
                    <div className="flex items-center gap-3">
                      <span className="text-[9px] font-black uppercase tracking-widest text-orange-500">{h.streak} días racha</span>
                      <span className="text-[9px] font-black uppercase tracking-widest text-[#1A1A1A]/40">•</span>
                      <span className="text-[9px] font-black uppercase tracking-widest text-[#1A1A1A]/40">{totalDays} total</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                   <div className="hidden sm:flex flex-col items-end">
                      <span className="text-[10px] font-black uppercase text-gray-300">Constancia</span>
                      <span className="text-xs font-bold text-gray-500">{weeksTotal} sem.</span>
                   </div>
                   <motion.button 
                     whileHover={{ scale: 1.1, color: '#EF4444' }}
                     whileTap={{ scale: 0.9 }}
                     onClick={() => setState((prev: AppState) => ({ ...prev, habits: prev.habits.filter(hab => hab.id !== h.id) }))}
                     className="p-3 text-red-300 hover:text-red-600 transition-all opacity-0 group-hover:opacity-100"
                   >
                     <Trash2 size={18} />
                   </motion.button>
                </div>
              </div>

              {/* Weekly Micro Tracker */}
              <div className="grid grid-cols-7 gap-1.5 bg-gray-50/50 p-2 rounded-3xl border border-gray-50/80">
                {currentWeekDays.map((dateStr) => {
                  const dayDate = new Date(dateStr + 'T00:00:00');
                  const isDone = h.completedDates.includes(dateStr);
                  const isTodayDate = dateStr === today;
                  
                  return (
                    <div key={dateStr} className="flex flex-col items-center gap-1.5 flex-1">
                      <span className={cn(
                        "text-[7px] font-black uppercase",
                        isTodayDate ? "text-blue-600 font-black" : "text-gray-300"
                      )}>
                        {format(dayDate, 'EEE', { locale: es }).charAt(0)}
                      </span>
                      <button
                        onClick={() => toggleHabitDate(h.id, dateStr)}
                        className={cn(
                          "w-full aspect-square rounded-xl flex items-center justify-center transition-all relative active:scale-90",
                          isDone 
                            ? "bg-[#1A1A1A] text-white shadow-lg" 
                            : isTodayDate ? "bg-white border-2 border-blue-100 text-blue-200" : "bg-white border border-gray-100 text-gray-200"
                        )}
                      >
                        {isDone ? (
                          <CheckCircle2 size={14} strokeWidth={3} />
                        ) : (
                          <span className="text-[8px] font-black">{format(dayDate, 'd')}</span>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
              
              <div className="bg-blue-50/30 p-4 rounded-2xl border border-blue-50/50">
                <p className="text-[9px] font-bold text-blue-600 uppercase tracking-widest text-center">
                  Toda tu historia se guarda permanentemente. {totalDays > 0 ? `Llevas ${totalDays} días demostrando tu disciplina.` : 'Empieza hoy tu nueva racha profesional.'}
                </p>
              </div>
            </motion.div>
          );
        })}
        {state.habits.length === 0 && (
          <div className="text-center py-24 bg-gray-50/50 rounded-[3rem] border border-dashed border-gray-200">
            <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Sin hábitos activos en el sistema</p>
          </div>
        )}
      </motion.div>
    </div>
  );
}

// --- NOFAT VIEW ---
function NoFatView({ state, setState }: { state: AppState, setState: (s: any) => void }) {
  const [timer, setTimer] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [relapseNote, setRelapseNote] = useState('');

  useEffect(() => {
    const update = () => {
      const start = new Date(state.nofat.lastRelapseDate).getTime();
      const now = new Date().getTime();
      const diff = Math.max(0, now - start);
      
      setTimer({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
        minutes: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
        seconds: Math.floor((diff % (1000 * 60)) / 1000)
      });
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [state.nofat.lastRelapseDate]);

  const { addToast } = useToast();

  const registerRelapse = () => {
    setState((prev: AppState) => ({
      ...prev,
      nofat: {
        lastRelapseDate: new Date().toISOString(),
        relapses: [...prev.nofat.relapses, { date: new Date().toISOString(), note: relapseNote }]
      }
    }));
    setRelapseNote('');
    addToast('Sistema reiniciado. Nueva oportunidad.', 'error');
  };

  return (
    <div className="space-y-12 py-4">
      <header className="text-center space-y-2">
        <p className="text-[10px] font-black uppercase tracking-[0.6em] text-gray-300">Estado de Pureza</p>
        <h1 className="text-6xl font-display font-medium tracking-tighter">NoFAT</h1>
      </header>

      {/* Hero Timer - Oversized Typographic Recipe */}
      <div className="relative text-center py-10">
        <p className="font-serif text-[12rem] leading-none text-black absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-[0.03] select-none pointer-events-none">
          {timer.days}
        </p>
        <div className="relative z-10 space-y-8">
           <div className="flex flex-col items-center relative">
              <motion.div 
                animate={{ 
                  scale: [1, 1.15, 1],
                  opacity: [0.03, 0.08, 0.03]
                }}
                transition={{
                  duration: 5,
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
                className="absolute inset-[-40px] bg-blue-500 rounded-full blur-[60px] -z-10"
              />
              <span className="text-8xl font-display font-medium tracking-tighter text-black tabular-nums">{timer.days}</span>
              <span className="text-[10px] font-black uppercase tracking-widest text-gray-400 -mt-2">Días Libres</span>
           </div>
           
           <div className="flex justify-center gap-8 bg-gray-50/50 backdrop-blur-sm p-6 rounded-3xl border border-gray-100 max-w-[280px] mx-auto shadow-inner">
             <div className="text-center">
                <p className="text-2xl font-mono font-medium tabular-nums">{timer.hours.toString().padStart(2, '0')}</p>
                <span className="text-[8px] font-black uppercase tracking-widest text-gray-300">Horas</span>
             </div>
             <div className="text-center">
                <p className="text-2xl font-mono font-medium tabular-nums">{timer.minutes.toString().padStart(2, '0')}</p>
                <span className="text-[8px] font-black uppercase tracking-widest text-gray-300">Min</span>
             </div>
             <div className="text-center">
                <p className="text-2xl font-mono font-medium tabular-nums text-blue-600 animate-pulse">{timer.seconds.toString().padStart(2, '0')}</p>
                <span className="text-[8px] font-black uppercase tracking-widest text-gray-300">Seg</span>
             </div>
           </div>
        </div>
      </div>

      <div className="bg-white border border-gray-100 p-8 rounded-[2.5rem] shadow-sm space-y-6">
        <div className="flex items-center gap-2 mb-2">
            <div className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
            <h3 className="text-[10px] font-black uppercase tracking-widest text-gray-400 italic">Interrupción de flujo</h3>
        </div>
        <div className="space-y-3">
          <textarea 
            value={relapseNote}
            onChange={(e) => setRelapseNote(e.target.value)}
            placeholder="Nota opcional: ¿Cuáles fueron las circunstancias? (Estrés, aburrimiento...)"
            className="w-full bg-gray-50 border border-transparent focus:border-red-100 focus:bg-white rounded-2xl p-4 text-xs font-medium outline-none transition-all placeholder:text-gray-300 min-h-[80px] resize-none"
          />
          <button 
            onClick={registerRelapse}
            className="w-full bg-red-50 text-red-600 py-6 rounded-2xl font-black uppercase tracking-widest text-[10px] flex items-center justify-center gap-3 border border-red-100 hover:bg-red-100 transition-colors active:scale-95"
          >
            <History size={16} strokeWidth={3} /> He recaído
          </button>
        </div>
        <p className="text-center text-[10px] text-gray-300 font-medium px-4">El fracaso es parte del proceso hacia la versión mejorada de uno mismo. No te detengas.</p>
      </div>

      <div className="space-y-4">
        <h3 className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-2">Análisis Histórico</h3>
        <motion.div 
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="space-y-3"
        >
          {state.nofat.relapses.slice().reverse().slice(0, 5).map((r, i) => (
            <motion.div 
              layout
              variants={itemVariants}
              whileHover={{ y: -2, scale: 1.01 }}
              key={i} 
              className="flex flex-col p-5 bg-gray-50 rounded-3xl border border-gray-100 gap-3 shadow-sm hover:shadow-md transition-all"
            >
               <div className="flex justify-between items-start">
                 <div>
                   <p className="text-[10px] font-black uppercase text-gray-300">{format(new Date(r.date), 'PPPP', { locale: es })}</p>
                   <p className="text-xs font-bold text-gray-600 mt-0.5">Recaída registrada</p>
                 </div>
                 <TrendingUp size={16} className="text-gray-200 rotate-180" />
               </div>
               {r.note && (
                 <div className="bg-white/60 p-3 rounded-xl border border-gray-100">
                   <p className="text-[10px] font-medium text-gray-500 italic">"{r.note}"</p>
                 </div>
               )}
            </motion.div>
          ))}
          {state.nofat.relapses.length === 0 && (
            <p className="text-center text-xs text-gray-200 py-10 font-bold uppercase italic">Sin registros de fallo. Sigue así.</p>
          )}
        </motion.div>
      </div>
    </div>
  );
}

// --- FINANCES VIEW ---
function FinancesView({ state, setState }: { state: AppState, setState: (s: any) => void }) {
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<'income' | 'expense'>('income');
  const [category, setCategory] = useState('');
  const [chartRange, setChartRange] = useState<'month' | 'year'>('month');
  const [isRecurring, setIsRecurring] = useState(false);
  const [frequency, setFrequency] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>('monthly');
  const [budgetCategory, setBudgetCategory] = useState('');
  const [budgetAmount, setBudgetAmount] = useState('');
  const [showBudgets, setShowBudgets] = useState(false);

  const { addToast } = useToast();

  const addRecord = () => {
    if (!amount || !category) {
      addToast('Completa cantidad y concepto', 'error');
      return;
    }
    const record: FinancialRecord = {
      id: Math.random().toString(36).substr(2, 9),
      amount: parseFloat(amount),
      type,
      category,
      date: new Date().toISOString(),
      isRecurring,
      frequency: isRecurring ? frequency : undefined
    };
    setState((prev: AppState) => ({ ...prev, finances: [...prev.finances, record] }));
    setAmount('');
    setCategory('');
    setIsRecurring(false);
    addToast(`${type === 'income' ? 'Ingreso' : 'Gasto'} registrado`, 'success');
  };

  const setBudget = () => {
    if (!budgetCategory || !budgetAmount) {
      addToast('Define categoría y presupuesto', 'error');
      return;
    }
    setState((prev: AppState) => ({
      ...prev,
      budgets: { ...prev.budgets, [budgetCategory]: parseFloat(budgetAmount) }
    }));
    setBudgetCategory('');
    setBudgetAmount('');
    addToast('Presupuesto actualizado', 'success');
  };

  const currentMonth = format(new Date(), 'yyyy-MM');
  const monthRecords = state.finances.filter(f => f.date.startsWith(currentMonth));
  const totalIncome = monthRecords.filter(f => f.type === 'income').reduce((acc, f) => acc + f.amount, 0);
  const totalExpense = monthRecords.filter(f => f.type === 'expense').reduce((acc, f) => acc + f.amount, 0);
  const saved = totalIncome - totalExpense;
  const totalAhorro = state.finances.reduce((acc, f) => f.type === 'income' ? acc + f.amount : acc - f.amount, 0);

  // Chart Data Processing
  const chartData = useMemo(() => {
    const sortedRecords = [...state.finances].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    
    if (chartRange === 'month') {
      const dates: { [key: string]: number } = {};
      const items = 30;
      for (let i = items; i >= 0; i--) {
        const d = subDays(new Date(), i);
        dates[format(d, 'yyyy-MM-dd')] = 0;
      }
      
      let runningTotal = 0;
      // Pre-calculate running total for records BEFORE the 30-day window
      const thirtyDaysAgo = subDays(new Date(), items);
      sortedRecords.forEach(r => {
        const val = r.type === 'income' ? r.amount : -r.amount;
        if (new Date(r.date) < thirtyDaysAgo) {
          runningTotal += val;
        }
      });

      // Fill window
      const result = Object.keys(dates).map(dateStr => {
        const dayRecords = sortedRecords.filter(r => r.date.startsWith(dateStr));
        const daySum = dayRecords.reduce((acc, r) => acc + (r.type === 'income' ? r.amount : -r.amount), 0);
        runningTotal += daySum;
        return {
          name: format(new Date(dateStr), 'd MMM'),
          value: runningTotal
        };
      });
      return result;
    } else {
      const months: { [key: string]: number } = {};
      for (let i = 11; i >= 0; i--) {
        const d = subMonths(new Date(), i);
        months[format(d, 'yyyy-MM')] = 0;
      }

      let runningTotal = 0;
      const twelveMonthsAgo = startOfMonth(subMonths(new Date(), 11));
      sortedRecords.forEach(r => {
        const val = r.type === 'income' ? r.amount : -r.amount;
        if (new Date(r.date) < twelveMonthsAgo) {
          runningTotal += val;
        }
      });

      const result = Object.keys(months).map(monthStr => {
        const monthRecs = sortedRecords.filter(r => r.date.startsWith(monthStr));
        const monthSum = monthRecs.reduce((acc, r) => acc + (r.type === 'income' ? r.amount : -r.amount), 0);
        runningTotal += monthSum;
        return {
          name: format(new Date(monthStr + '-01'), 'MMM yy'),
          value: runningTotal
        };
      });
      return result;
    }
  }, [state.finances, chartRange]);

  const getCategoryStats = (type: 'income' | 'expense') => {
    const categories: { [key: string]: number } = {};
    monthRecords.filter(f => f.type === type).forEach(f => {
      categories[f.category] = (categories[f.category] || 0) + f.amount;
    });
    return Object.entries(categories).sort((a, b) => b[1] - a[1]);
  };

  const incomeStats = getCategoryStats('income');
  const expenseStats = getCategoryStats('expense');

  // Data for the stacked bar distribution
  const expenseDistributionData = useMemo(() => {
    if (expenseStats.length === 0) return [];
    const data: any = { name: 'Gastos' };
    expenseStats.forEach(([cat, val]) => {
      data[cat] = val;
    });
    return [data];
  }, [expenseStats]);

  const exportToPDF = () => {
    try {
      console.log('Iniciando exportación estándar...');
      // Alert de diagnóstico inicial
      window.alert('Generando PDF... Por favor espera un momento.');

      const doc = new jsPDF();
      
      const tableData = state.finances.map(f => [
        String(format(new Date(f.date), 'dd/MM/yyyy HH:mm')),
        String(f.category),
        String(f.type === 'income' ? 'Ingreso' : 'Gasto'),
        String(f.amount.toFixed(2)) + ' EUR'
      ]);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(20);
      doc.text('REPORTE FINANCIERO', 14, 20);
      
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text(`Patrimonio: ${totalAhorro.toFixed(2)} EUR`, 14, 30);

      window.alert('Preparando tabla de datos...');

      if (tableData.length > 0) {
        autoTable(doc, {
          startY: 40,
          head: [['FECHA', 'CONCEPTO', 'TIPO', 'CANTIDAD']],
          body: tableData,
          headStyles: { fillColor: [0, 0, 0] }
        });
      } else {
        doc.text('No hay registros financieros.', 14, 50);
      }

      window.alert('Enviando archivo al navegador...');
      doc.save('zenith_reporte.pdf');
      console.log('Exportación completada');
    } catch (error) {
      console.error('Error PDF:', error);
      window.alert('Error técnico: ' + (error instanceof Error ? error.message : 'Desconocido'));
    }
  };

  return (
    <div className="space-y-8 pb-32">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.5em] text-gray-400 mb-2 italic">Recursos</p>
          <h1 className="text-4xl font-display font-medium tracking-tight text-[#1A1A1A]">Finanzas</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button 
            onClick={() => setShowBudgets(!showBudgets)}
            className={cn(
              "p-3 rounded-2xl transition-all shadow-xl flex items-center gap-2 text-[9px] font-black uppercase tracking-widest",
              showBudgets ? "bg-white text-black border border-black/5" : "glass-dark text-white hover:bg-black"
            )}
          >
            {showBudgets ? "Cerrar" : "Presupuestos"}
          </button>
          <button 
            onClick={exportToPDF}
            className="p-3 glass-dark rounded-2xl text-white hover:bg-black transition-all shadow-xl flex items-center gap-2 text-[9px] font-black uppercase tracking-widest"
          >
            <FileDown size={16} /> PDF
          </button>
        </div>
      </header>

      <AnimatePresence>
        {showBudgets && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-white border-2 border-dashed border-gray-100 rounded-[2.5rem] p-8 space-y-6 overflow-hidden"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[10px] font-black uppercase tracking-widest text-[#1A1A1A]/40">Gestión de Presupuestos</h3>
              <p className="text-[9px] font-medium text-gray-300">Controla tus límites por categoría</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <span className="text-[9px] font-black uppercase tracking-widest text-gray-400 ml-2">Categoría</span>
                <input 
                  type="text" 
                  value={budgetCategory} 
                  onChange={(e) => setBudgetCategory(e.target.value)} 
                  placeholder="Ej: Ocio, Comida..." 
                  className="w-full bg-gray-50 border border-gray-100 rounded-2xl px-6 py-4 font-bold outline-none shadow-sm focus:bg-white transition-all" 
                />
              </div>
              <div className="space-y-1">
                <span className="text-[9px] font-black uppercase tracking-widest text-gray-400 ml-2">Límite Mensual (€)</span>
                <input 
                  type="number" 
                  value={budgetAmount} 
                  onChange={(e) => setBudgetAmount(e.target.value)} 
                  placeholder="Ej: 200" 
                  className="w-full bg-gray-50 border border-gray-100 rounded-2xl px-6 py-4 font-black outline-none shadow-sm focus:bg-white transition-all" 
                />
              </div>
            </div>
            <button 
              onClick={setBudget}
              className="w-full glass-dark text-white py-4 rounded-2xl font-black uppercase tracking-widest text-[9px] shadow-xl hover:shadow-2xl transition-all"
            >
              Fijar Límite
            </button>

            {Object.keys(state.budgets).length > 0 && (
              <div className="pt-4 space-y-3">
                <p className="text-[8px] font-black uppercase tracking-widest text-gray-300">Presupuestos Activos</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {Object.entries(state.budgets).map(([cat, amount]) => (
                    <div key={cat} className="bg-gray-50/50 p-3 rounded-xl border border-gray-100 flex justify-between items-center group">
                      <div>
                        <p className="text-[9px] font-bold text-[#1A1A1A]">{cat}</p>
                        <p className="text-[10px] font-mono font-black">{amount}€</p>
                      </div>
                      <button 
                        onClick={() => {
                          const newBudgets = { ...state.budgets };
                          delete newBudgets[cat];
                          setState((prev: AppState) => ({ ...prev, budgets: newBudgets }));
                        }}
                        className="p-1.5 opacity-0 group-hover:opacity-100 text-rose-300 hover:text-rose-500 transition-all"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="bg-gradient-to-br from-[#0F172A] via-[#111827] to-[#020617] p-12 rounded-[3.5rem] text-white shadow-[0_32px_64px_-16px_rgba(0,0,0,0.3)] relative overflow-hidden group border border-white/5"
      >
        <div className="absolute inset-0 bg-gradient-to-tr from-indigo-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
        <p className="text-[10px] font-black uppercase tracking-[0.4em] opacity-40 mb-4 underline decoration-white/10 underline-offset-8 italic">Patrimonio Neto</p>
        <h2 className="text-6xl font-display font-medium tracking-tighter leading-none text-glow">{totalAhorro.toFixed(2)}€</h2>
        < Wallet className="absolute -right-8 -bottom-8 size-64 opacity-5 rotate-12 group-hover:rotate-0 transition-transform duration-1000" />
      </motion.div>

      {/* Net Worth Chart */}
      <div className="bg-white/80 backdrop-blur-md border border-white rounded-[2.5rem] p-8 space-y-6 shadow-[0_8px_32px_rgba(0,0,0,0.02)]">
        <div className="flex justify-between items-center">
          <h3 className="text-[10px] font-black uppercase tracking-widest text-[#1A1A1A]/40 italic">Evolución de Patrimonio</h3>
          <div className="flex gap-1 p-1 bg-gray-50/50 rounded-xl border border-gray-100">
             <button 
               onClick={() => setChartRange('month')}
               className={cn("px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all", chartRange === 'month' ? "bg-white shadow-sm text-black" : "text-gray-400")}
             >
               Mes
             </button>
             <button 
               onClick={() => setChartRange('year')}
               className={cn("px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all", chartRange === 'year' ? "bg-white shadow-sm text-black" : "text-gray-400")}
             >
               Año
             </button>
          </div>
        </div>
        
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2563EB" stopOpacity={0.1}/>
                  <stop offset="95%" stopColor="#2563EB" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F3F4F6" />
              <XAxis 
                dataKey="name" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fontSize: 9, fill: '#9CA3AF', fontWeight: 'bold' }}
                interval={chartRange === 'month' ? 6 : 1}
              />
              <YAxis 
                axisLine={false} 
                tickLine={false} 
                tick={{ fontSize: 9, fill: '#9CA3AF', fontWeight: 'bold' }} 
              />
              <Tooltip 
                contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)', fontSize: '10px', fontWeight: 'bold' }} 
                formatter={(value: any) => [`${Number(value).toFixed(2)}€`, 'Patrimonio']}
              />
              <Area 
                type="monotone" 
                dataKey="value" 
                stroke="#2563EB" 
                strokeWidth={3} 
                fillOpacity={1} 
                fill="url(#colorValue)" 
                animationDuration={1500}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white p-6 rounded-3xl border border-gray-100">
          <span className="text-[10px] font-black uppercase tracking-widest text-green-600 mb-1 block">Ingresos</span>
          <p className="text-2xl font-mono font-medium text-green-600">+{totalIncome.toFixed(0)}€</p>
        </div>
        <div className="bg-white p-6 rounded-3xl border border-gray-100">
          <span className="text-[10px] font-black uppercase tracking-widest text-blue-600 mb-1 block">Ahorro</span>
          <p className="text-2xl font-mono font-medium text-blue-600">{saved.toFixed(0)}€</p>
        </div>
      </div>

      {/* Main Financial Analysis Card */}
      <div className="bg-white/40 backdrop-blur-sm border border-white/60 rounded-[3rem] p-9 space-y-10 shadow-sm overflow-hidden relative">
        <div className="relative z-10 space-y-10">
          <header className="flex flex-col gap-4">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-gray-400 italic">Análisis de Gastos Mensuales</h3>
                <p className="text-[8px] font-bold text-gray-300 uppercase mt-1">Recursos vs Utilización</p>
              </div>
              <div className="text-right">
                <span className="text-[8px] font-black uppercase tracking-widest text-[#1A1A1A]/40 block mb-1">Ahorro Neto</span>
                <p className={cn("text-xl font-mono font-black tracking-tighter", saved >= 0 ? "text-emerald-500" : "text-rose-500")}>
                  {saved.toFixed(2)}€
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-px bg-gray-100 rounded-2xl overflow-hidden border border-gray-100 shadow-inner">
              <div className="bg-white/80 p-4">
                 <p className="text-[8px] font-black uppercase tracking-widest text-green-500/60 mb-1">Entradas</p>
                 <p className="text-xl font-mono font-bold tracking-tighter">+{totalIncome.toFixed(2)}€</p>
              </div>
              <div className="bg-white/80 p-4 text-right">
                 <p className="text-[8px] font-black uppercase tracking-widest text-rose-500/60 mb-1">Salidas</p>
                 <p className="text-xl font-mono font-bold tracking-tighter">-{totalExpense.toFixed(2)}€</p>
              </div>
            </div>

            {totalIncome > 0 && (
              <div className="space-y-2 px-1">
                <div className="flex justify-between items-center text-[9px] font-black uppercase tracking-widest">
                  <span className="text-gray-400">Eficiencia de Gasto</span>
                  <span className={cn(totalExpense > totalIncome ? "text-rose-500" : "text-emerald-500")}>
                    {((totalExpense / totalIncome) * 100).toFixed(1)}% del presupuesto
                  </span>
                </div>
                <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min((totalExpense / totalIncome) * 100, 100)}%` }}
                    className={cn("h-full rounded-full transition-colors", totalExpense > totalIncome ? "bg-rose-500" : "bg-emerald-500")}
                  />
                </div>
              </div>
            )}
          </header>
          
          {/* Distribution Section */}
          <div className="space-y-8">
            <div className="space-y-4">
              <div className="flex justify-between items-end px-1">
                <span className="text-[8px] font-black uppercase tracking-widest text-gray-300">Distribución por Categoría</span>
                <span className="text-[8px] font-bold text-gray-300 italic">Total: {totalExpense.toFixed(2)}€</span>
              </div>
              
              <div className="group relative">
                <div className="h-4 w-full rounded-full flex overflow-hidden shadow-inner bg-gray-200/30 p-0.5">
                  {expenseStats.map(([cat, val], index) => (
                    <motion.div
                      key={cat}
                      initial={{ width: 0 }}
                      animate={{ width: `${(val / (totalExpense || 1)) * 100}%` }}
                      transition={{ duration: 1, ease: "circOut" }}
                      className="h-full relative first:rounded-l-full last:rounded-r-full"
                      style={{ backgroundColor: COLORS[index % COLORS.length] }}
                    >
                      <div className="absolute inset-0 bg-gradient-to-b from-white/10 to-transparent" />
                    </motion.div>
                  ))}
                  {expenseStats.length === 0 && <div className="w-full h-full bg-gray-100/50" />}
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-y-5 gap-x-6">
                {expenseStats.map(([cat, val], index) => (
                  <div key={cat} className="flex flex-col gap-1 group cursor-default">
                    <div className="flex items-center gap-2">
                      <div 
                        className="w-2 h-2 rounded-full shadow-[0_2px_4px_rgba(0,0,0,0.1)] transition-transform group-hover:scale-150" 
                        style={{ backgroundColor: COLORS[index % COLORS.length] }} 
                      />
                      <span className="text-[10px] font-black uppercase tracking-tight text-gray-400 group-hover:text-black transition-colors">{cat}</span>
                    </div>
                    <div className="flex items-baseline gap-2 pl-4">
                       <span className="text-base font-mono font-black tracking-tighter">{val.toFixed(2)}€</span>
                       <span className="text-[10px] font-bold text-gray-300 italic">/ {((val / (totalExpense || 1)) * 100).toFixed(0)}%</span>
                    </div>
                  </div>
                ))}
                {expenseStats.length === 0 && (
                  <div className="col-span-2 py-4 text-center">
                    <p className="text-[10px] font-black uppercase tracking-widest text-gray-200 italic">Sin gastos registrados</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
        
        {/* Decorative Background Element */}
        <div className="absolute -right-20 -top-20 w-80 h-80 bg-indigo-50/20 rounded-full blur-[100px] -z-0" />
      </div>

      {/* Add Record Section */}
      <div className="bg-gray-50 p-8 rounded-[2.5rem] border border-gray-100 space-y-6">
        <div className="flex gap-2 p-1.5 bg-white border border-gray-100 rounded-2xl">
          <button 
            onClick={() => setType('income')}
            className={cn("flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all", type === 'income' ? "glass-dark text-white shadow-xl" : "text-gray-300")}
          >
            Ingreso
          </button>
          <button 
            onClick={() => setType('expense')}
            className={cn("flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all", type === 'expense' ? "glass-dark text-white shadow-xl" : "text-gray-300")}
          >
            Gasto
          </button>
        </div>
        <div className="grid grid-cols-1 gap-3">
          <div className="space-y-1">
             <span className="text-[9px] font-black uppercase tracking-widest text-gray-400 ml-2">Cantidad</span>
             <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00 €" className="w-full bg-white border border-gray-100/50 rounded-2xl px-6 py-4 font-black outline-none shadow-sm focus:ring-2 focus:ring-indigo-500/10 transition-all" />
          </div>
          <div className="space-y-1">
             <span className="text-[9px] font-black uppercase tracking-widest text-gray-400 ml-2">Concepto</span>
             <input type="text" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="¿En qué?" className="w-full bg-white border border-gray-100 rounded-2xl px-6 py-4 font-medium outline-none shadow-sm" />
          </div>
          
          <div className="flex items-center gap-4 py-2 px-2">
            <button 
              onClick={() => setIsRecurring(!isRecurring)}
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-xl border transition-all text-[9px] font-black uppercase tracking-widest",
                isRecurring ? "bg-indigo-50 border-indigo-200 text-indigo-600 shadow-sm" : "bg-white border-gray-100 text-gray-400"
              )}
            >
              <Timer size={14} /> Recurrente
            </button>
            {isRecurring && (
              <select 
                value={frequency} 
                onChange={(e: any) => setFrequency(e.target.value)}
                className="bg-transparent text-[9px] font-black uppercase tracking-widest outline-none text-indigo-600"
              >
                <option value="daily">Diario</option>
                <option value="weekly">Semanal</option>
                <option value="monthly">Mensual</option>
                <option value="yearly">Anual</option>
              </select>
            )}
          </div>
        </div>
        <motion.button 
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          animate={(!amount || !category) && (amount.length > 0 || category.length > 0) ? { x: [0, -5, 5, -5, 5, 0] } : {}}
          onClick={addRecord} 
          className="w-full glass-dark text-white py-5 rounded-2xl font-black uppercase tracking-widest text-[9px] shadow-2xl transition-all"
        >
          Registrar Transacción
        </motion.button>
      </div>

      {/* Main Analysis Update: List with Progress */}
      <div className="bg-white border border-gray-100 rounded-[3rem] p-8 space-y-6">
        <h3 className="text-[10px] font-black uppercase tracking-widest text-[#1A1A1A]/40 px-2 italic">Monitor de Presupuestos</h3>
        <div className="space-y-6">
          {expenseStats.map(([cat, val], index) => {
            const hasBudget = state.budgets[cat];
            const percent = hasBudget ? (val / hasBudget) * 100 : 0;
            return (
              <div key={cat} className="space-y-2 group">
                <div className="flex justify-between items-end px-1">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                    <span className="text-[10px] font-black uppercase text-gray-500 group-hover:text-black transition-colors">{cat}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-mono font-black">{val.toFixed(2)}€</span>
                    {hasBudget && <span className="text-[10px] font-bold text-gray-300 ml-2">/ {hasBudget}€</span>}
                  </div>
                </div>
                {hasBudget && (
                  <div className="h-1.5 w-full bg-gray-50 rounded-full overflow-hidden border border-gray-100 shadow-inner">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(percent, 100)}%` }}
                      className={cn(
                        "h-full rounded-full transition-all duration-1000",
                        percent > 90 ? "bg-rose-500" : percent > 70 ? "bg-amber-400" : "bg-emerald-400"
                      )}
                    />
                  </div>
                )}
              </div>
            );
          })}
          {expenseStats.length === 0 && (
             <p className="text-center py-10 text-[10px] uppercase font-black text-gray-200">Sin datos de gastos este mes</p>
          )}
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-2">Historial Reciente</h3>
        <motion.div 
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="space-y-3"
        >
          {state.finances.slice().reverse().slice(0, 10).map((f) => (
            <motion.div 
              layout
              variants={itemVariants}
              whileHover={{ y: -2, scale: 1.01 }}
              key={f.id} 
              className="bg-white/60 backdrop-blur-sm p-4 rounded-2xl border border-white/60 flex items-center justify-between group shadow-sm hover:shadow-md transition-all"
            >
              <div className="flex items-center gap-4">
                <div className={cn("w-3 h-3 rounded-full shadow-sm", f.type === 'income' ? 'bg-emerald-400' : 'bg-rose-400')} />
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold tracking-tight text-[#1A1A1A]">{f.category}</p>
                    {f.isRecurring && (
                      <span className="bg-indigo-50 text-indigo-500 px-1.5 py-0.5 rounded-lg text-[8px] font-black uppercase tracking-tighter flex items-center gap-1">
                        <Timer size={10} /> {f.frequency === 'daily' ? 'D' : f.frequency === 'weekly' ? 'S' : f.frequency === 'monthly' ? 'M' : 'A'}
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] font-mono font-bold text-gray-400/60 uppercase tracking-widest">{format(new Date(f.date), 'd MMM, HH:mm', { locale: es })}</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <span className={cn("text-base font-bold font-mono tracking-tighter", f.type === 'income' ? 'text-emerald-600' : 'text-rose-600')}>
                  {f.type === 'income' ? '+' : '-'}{f.amount.toFixed(2)}€
                </span>
                <button 
                  onClick={() => setState((prev: AppState) => ({ ...prev, finances: prev.finances.filter(rec => rec.id !== f.id) }))}
                  className="p-2 text-rose-300 hover:text-rose-600 transition-all opacity-0 group-hover:opacity-100 bg-rose-50/50 rounded-lg"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </motion.div>
          ))}
          {state.finances.length === 0 && (
            <p className="text-center text-xs text-gray-300 py-10 italic uppercase">Sin transacciones registradas</p>
          )}
        </motion.div>
      </div>
    </div>
  );
}

// --- FOCUS VIEW ---
function FocusView() {
  const [initialTime, setInitialTime] = useState(25 * 60);
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isActive, setIsActive] = useState(false);
  const [mode, setMode] = useState<'work' | 'break'>('work');

  useEffect(() => {
    let timer: any;
    if (isActive && timeLeft > 0) {
      timer = setInterval(() => setTimeLeft(t => t - 1), 1000);
    } else if (timeLeft === 0) {
      setIsActive(false);
      const nextMode = mode === 'work' ? 'break' : 'work';
      setMode(nextMode);
      const nextTime = nextMode === 'work' ? initialTime : 5 * 60;
      setTimeLeft(nextTime);
    }
    return () => clearInterval(timer);
  }, [isActive, timeLeft, mode, initialTime]);

  const handleTimeSelect = (mins: number) => {
    setIsActive(false);
    const secs = mins * 60;
    setInitialTime(secs);
    setTimeLeft(secs);
    setMode('work');
  };

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  return (
    <div className="space-y-8 py-6 flex flex-col items-center">
      <header className="text-center space-y-2">
        <p className="text-[10px] font-black uppercase tracking-[0.6em] text-gray-300">Modo Profshional</p>
        <h1 className="text-5xl font-display font-medium tracking-tight">Foco</h1>
      </header>

      {/* Preset Selectors */}
      <div className="flex gap-2 p-1.5 bg-gray-50 border border-gray-100 rounded-2xl w-full max-w-sm">
        {[15, 25, 45, 60].map(mins => (
          <motion.button
            key={mins}
            whileTap={{ scale: 0.95 }}
            onClick={() => handleTimeSelect(mins)}
            className={cn(
              "flex-1 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
              initialTime === mins * 60 && mode === 'work' ? "glass-dark text-white shadow-xl" : "text-gray-400 hover:text-gray-600"
            )}
          >
            {mins}m
          </motion.button>
        ))}
      </div>

      <div className="relative">
        {/* Subtle Glow Background */}
        <AnimatePresence>
          {isActive && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ 
                opacity: [0.1, 0.2, 0.1],
                scale: [1, 1.1, 1],
              }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
              className={cn(
                "absolute inset-0 rounded-full blur-3xl -z-10",
                mode === 'work' ? "bg-blue-400" : "bg-green-400"
              )}
            />
          )}
        </AnimatePresence>

        <motion.div 
          animate={isActive ? { scale: [1, 1.02, 1] } : { scale: 1 }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
          className="w-80 h-80 rounded-full border border-gray-100 flex flex-col items-center justify-center relative bg-white shadow-2xl"
        >
           <div className="flex flex-col items-center relative z-10">
              <motion.span 
                key={timeLeft}
                initial={timeLeft === 0 ? { scale: 1.5, color: '#2563EB' } : false}
                animate={{ scale: 1, color: '#1A1A1A' }}
                className="text-7xl font-mono font-medium tracking-tighter tabular-nums"
              >
                {minutes.toString().padStart(2, '0')}:{seconds.toString().padStart(2, '0')}
              </motion.span>
              <AnimatePresence mode="wait">
                <motion.span 
                  key={mode}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className={cn(
                    "text-[9px] font-black uppercase tracking-widest px-4 py-1.5 rounded-full mt-4 transition-colors duration-500",
                    mode === 'work' ? "text-blue-600 bg-blue-50" : "text-green-600 bg-green-50"
                  )}
                >
                  {mode === 'work' ? 'Concentración' : 'Reposo'}
                </motion.span>
              </AnimatePresence>
           </div>
           <svg className="absolute inset-0 w-full h-full -rotate-90 p-2">
              <circle cx="152" cy="152" r="148" stroke="#F9FAFB" strokeWidth="2" fill="transparent" />
              <motion.circle 
                cx="152" cy="152" r="148" stroke={mode === 'work' ? '#2563EB' : '#10B981'} strokeWidth="4" fill="transparent"
                strokeDasharray={930}
                animate={{ 
                  strokeDashoffset: 930 * (1 - timeLeft / (mode === 'work' ? initialTime : 5 * 60)),
                  stroke: mode === 'work' ? '#2563EB' : '#10B981'
                }}
                transition={{ ease: "linear" }}
              />
           </svg>
        </motion.div>
      </div>

      <div className="flex gap-4 w-full max-w-sm">
         <motion.button 
           whileHover={{ scale: 1.02 }}
           whileTap={{ scale: 0.98 }}
           onClick={() => setIsActive(!isActive)}
           className={cn(
             "flex-1 py-5 rounded-2xl font-black uppercase tracking-widest text-[9px] shadow-xl transition-all",
             isActive ? "bg-gray-100 text-gray-600" : "glass-dark text-white shadow-xl"
           )}
         >
           {isActive ? 'Detener' : 'Empezar Sesión'}
         </motion.button>
         <motion.button 
           whileHover={{ scale: 1.05 }}
           whileTap={{ scale: 0.9 }}
           onClick={() => { setIsActive(false); setTimeLeft(mode === 'work' ? initialTime : 5 * 60); }}
           className="w-20 bg-gray-50 p-5 rounded-2xl flex items-center justify-center border border-gray-100 hover:bg-gray-100 transition-colors"
         >
           <History size={20} className="text-gray-300" />
         </motion.button>
      </div>
      
      <p className="text-[9px] font-mono font-bold text-gray-300 uppercase tracking-widest text-center px-10">
        Adapta el tiempo a tu flujo de trabajo. La consistencia es la clave del progreso profesional.
      </p>
    </div>
  );
}

// --- GOALS VIEW ---
function GoalsView({ state, setState }: { state: AppState, setState: (s: any) => void }) {
  const [newTitle, setNewTitle] = useState('');
  const [target, setTarget] = useState(100);
  const [unit, setUnit] = useState('%');
  const [selectedIcon, setSelectedIcon] = useState('Target');

  const iconsSet = [
    { name: 'Target', Icon: Target },
    { name: 'BookOpen', Icon: BookOpen },
    { name: 'Car', Icon: Car },
    { name: 'Heart', Icon: Heart },
    { name: 'DollarSign', Icon: DollarSign },
    { name: 'Dumbbell', Icon: Dumbbell },
    { name: 'Rocket', Icon: Rocket },
    { name: 'Gamepad2', Icon: Gamepad2 },
    { name: 'Camera', Icon: Camera },
    { name: 'Star', Icon: Star },
  ];

  const getIconComponent = (iconName: string) => {
    const found = iconsSet.find(i => i.name === iconName);
    return found ? found.Icon : Target;
  };

  const { addToast } = useToast();

  const addGoal = () => {
    if (!newTitle.trim()) {
      addToast('Define el título de tu meta', 'error');
      return;
    }
    const goal: any = {
      id: Math.random().toString(36).substr(2, 9),
      title: newTitle,
      targetAmount: target,
      currentAmount: 0,
      unit,
      icon: selectedIcon
    };
    setState((prev: AppState) => ({ ...prev, goals: [...prev.goals, goal] }));
    setNewTitle('');
    addToast('Objetivo fijado en el radar', 'success');
  };

  const updateGoal = (id: string, amount: number) => {
    setState((prev: AppState) => ({
      ...prev,
      goals: prev.goals.map(g => {
        if (g.id !== id) return g;
        const newVal = Math.min(g.targetAmount, Math.max(0, g.currentAmount + amount));
        if (newVal >= g.targetAmount && g.currentAmount < g.targetAmount) {
          addToast(`¡Victoria! Meta "${g.title}" completada`, 'success');
        }
        return { ...g, currentAmount: newVal };
      })
    }));
  };

  const setGoalCurrent = (id: string, value: number) => {
    setState((prev: AppState) => ({
      ...prev,
      goals: prev.goals.map(g => g.id === id ? { ...g, currentAmount: Math.min(g.targetAmount, Math.max(0, value)) } : g)
    }));
  };

  return (
    <div className="space-y-8 pb-10">
      <header>
        <p className="text-[10px] font-black uppercase tracking-[0.5em] text-gray-400 mb-2">A largo plazo</p>
        <h1 className="text-4xl font-display font-medium tracking-tight">Hitos</h1>
      </header>

      <div className="bg-white border border-gray-100 p-8 rounded-[2.5rem] shadow-sm space-y-6">
        <div className="space-y-4">
          <div>
            <span className="text-[9px] font-black uppercase tracking-widest text-gray-400 ml-2">¿En qué estás trabajando?</span>
            <input 
              type="text" 
              value={newTitle} 
              onChange={(e) => setNewTitle(e.target.value)} 
              placeholder="Ej: Libro El Quijote, Carnet..." 
              className="w-full bg-gray-50 border border-gray-100 rounded-2xl px-6 py-4 font-bold outline-none focus:bg-white transition-all shadow-inner placeholder:text-gray-300 text-sm" 
            />
          </div>
          
          <div>
            <span className="text-[9px] font-black uppercase tracking-widest text-gray-400 ml-2 mb-2 block">Selecciona un Icono</span>
            <div className="flex flex-wrap gap-2">
               {iconsSet.map(({ name, Icon }) => (
                 <button
                   key={name}
                   onClick={() => setSelectedIcon(name)}
                   className={cn(
                     "w-10 h-10 rounded-xl flex items-center justify-center transition-all border",
                     selectedIcon === name 
                      ? "glass-dark text-white scale-110" 
                      : "bg-gray-50 text-gray-300 border-transparent hover:border-gray-200"
                   )}
                 >
                   <Icon size={18} />
                 </button>
               ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <span className="text-[9px] font-black uppercase tracking-widest text-gray-400 ml-2">Cantidad total</span>
              <input 
                type="number" 
                value={target} 
                onChange={(e) => setTarget(parseInt(e.target.value) || 0)} 
                className="w-full bg-gray-100/50 border border-gray-100 rounded-2xl px-6 py-4 font-mono font-medium outline-none focus:bg-white transition-all shadow-inner" 
              />
            </div>
            <div className="space-y-1">
              <span className="text-[9px] font-black uppercase tracking-widest text-gray-400 ml-2">Unidad</span>
              <input 
                type="text" 
                value={unit} 
                onChange={(e) => setUnit(e.target.value)} 
                placeholder="pags, km..." 
                className="w-full bg-gray-100/50 border border-gray-100 rounded-2xl px-6 py-4 font-mono font-medium outline-none focus:bg-white transition-all shadow-inner placeholder:text-gray-300" 
              />
            </div>
          </div>
        </div>
        <motion.button 
          whileHover={{ scale: 1.02, backgroundColor: 'rgba(0,0,0,0.9)' }}
          whileTap={{ scale: 0.98 }}
          onClick={addGoal}
          className="w-full glass-dark text-white py-5 rounded-2xl font-black uppercase tracking-widest text-[9px] shadow-2xl transition-all"
        >
          Empezar Seguimiento
        </motion.button>
      </div>

      <motion.div 
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 gap-6"
      >
        {state.goals.map(goal => {
          const progress = (goal.currentAmount / goal.targetAmount) * 100;
          const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);
          const GoalIcon = getIconComponent(goal.icon || 'Target');
          
          // Progress Gradient Calculation
          const gradientOpacity = Math.min(0.3, (progress / 100) * 0.3);
          const shadowIntensity = Math.min(30, (progress / 100) * 30);

          return (
            <motion.div 
              layout
              key={goal.id} 
              variants={itemVariants}
              whileHover={{ scale: 1.01, y: -2 }}
              className="bg-white border border-gray-100 rounded-[2.5rem] p-7 space-y-6 group hover:shadow-2xl transition-all relative overflow-hidden"
              style={{
                boxShadow: `0 ${shadowIntensity}px 40px -15px rgba(0,0,0,0.08)`,
              }}
            >
              {/* Dynamic Progress Background */}
              <motion.div 
                className="absolute inset-0 -z-0 pointer-events-none"
                initial={false}
                animate={{ 
                  background: progress >= 100 
                    ? 'linear-gradient(135deg, rgba(34, 197, 94, 0.15) 0%, rgba(34, 197, 94, 0.3) 100%)' 
                    : `linear-gradient(135deg, rgba(37, 99, 235, 0) 0%, rgba(37, 99, 235, ${gradientOpacity * 1.5}) 100%)`
                }}
              />

              <div className="flex justify-between items-start relative z-10">
                 <div className="flex items-center gap-5">
                    <motion.div 
                      key={progress >= 100 ? 'won' : 'working'}
                      initial={{ scale: 0.8 }}
                      animate={{ scale: 1 }}
                      className={cn(
                        "w-14 h-14 rounded-[1.25rem] flex items-center justify-center transition-all border shadow-sm",
                        progress >= 100 
                          ? "bg-green-500 text-white border-green-600 shadow-green-200" 
                          : "bg-white text-blue-600 border-gray-100 group-hover:border-blue-200 group-hover:shadow-blue-50"
                      )}
                    >
                      {progress >= 100 ? <Trophy size={28} strokeWidth={2.5} /> : <GoalIcon size={28} strokeWidth={2.5} />}
                    </motion.div>
                    <div>
                      <h4 className="text-2xl font-display font-medium tracking-tight text-[#1A1A1A]">{goal.title}</h4>
                      <div className="flex items-center gap-3 mt-1.5">
                        <div className="flex items-center bg-gray-50 rounded-lg px-2 py-0.5 border border-gray-100">
                          <input 
                            type="number" 
                            value={goal.currentAmount}
                            onChange={(e) => setGoalCurrent(goal.id, parseInt(e.target.value) || 0)}
                            className="w-14 bg-transparent text-[11px] font-black font-mono focus:outline-none tabular-nums text-center"
                          />
                        </div>
                        <span className="text-gray-300 text-[9px] font-black uppercase tracking-widest">/ {goal.targetAmount} {goal.unit}</span>
                      </div>
                    </div>
                 </div>
                 <motion.button 
                   whileHover={{ scale: 1.1, color: '#EF4444' }}
                   whileTap={{ scale: 0.9 }}
                   onClick={() => setState((prev: AppState) => ({ ...prev, goals: prev.goals.filter(g => g.id !== goal.id) }))}
                   className="p-3 text-gray-200 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all bg-gray-50/50 rounded-2xl"
                 >
                   <Trash2 size={18} />
                 </motion.button>
              </div>

              <div className="space-y-5 relative z-10">
                <div className="flex items-end justify-between px-1">
                   <div className="flex flex-col">
                      <div className="flex items-baseline gap-1">
                        <motion.span 
                          key={remaining}
                          initial={{ y: 10, opacity: 0 }}
                          animate={{ y: 0, opacity: 1 }}
                          className="text-[44px] font-mono font-bold leading-none tracking-tighter"
                        >
                          {remaining}
                        </motion.span>
                        {progress >= 100 && (
                          <motion.span 
                            initial={{ scale: 0, rotate: -45 }}
                            animate={{ scale: 1, rotate: 0 }}
                            className="text-green-500"
                          >
                            <Trophy size={20} />
                          </motion.span>
                        )}
                      </div>
                      <span className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-300 ml-1 mt-1">
                        {goal.unit} Restantes
                      </span>
                   </div>
                   <div className="flex gap-2.5 mb-1">
                      <motion.button 
                        whileTap={{ scale: 0.9 }}
                        whileHover={{ scale: 1.05 }}
                        onClick={() => updateGoal(goal.id, -1)}
                        className="w-14 h-14 flex items-center justify-center bg-white rounded-2xl text-gray-400 hover:text-gray-600 transition-all border border-gray-100 shadow-sm active:shadow-inner"
                      >
                        <ChevronLeft size={24} />
                      </motion.button>
                      <motion.button 
                        whileTap={{ scale: 0.9 }}
                        whileHover={{ scale: 1.05, y: -2 }}
                        onClick={() => updateGoal(goal.id, 1)}
                        className={cn(
                          "w-14 h-14 flex items-center justify-center rounded-2xl shadow-xl transition-all border font-bold text-white",
                          progress >= 100 ? "bg-green-500 border-green-600 shadow-green-200" : "bg-[#121212] border-white/10 shadow-xl text-white"
                        )}
                      >
                        <Plus size={24} strokeWidth={3} />
                      </motion.button>
                   </div>
                </div>

                <div className="relative pt-2">
                  <div className="h-3 bg-gray-100/50 rounded-full overflow-hidden border border-white shadow-inner p-0.5">
                    <motion.div 
                      layout
                      initial={{ width: 0 }}
                      animate={{ 
                        width: `${Math.min(100, progress)}%`,
                        backgroundColor: progress >= 100 ? "#22c55e" : "#2563eb"
                      }}
                      transition={{ 
                        type: "spring", 
                        stiffness: 100, 
                        damping: 15,
                        mass: 0.5
                      }}
                      className="h-full rounded-full shadow-[0_0_15px_-3px_rgba(0,0,0,0.1)] relative"
                    >
                      {/* Shine effect */}
                      <motion.div 
                        initial={{ x: "-100%" }}
                        animate={{ x: "200%" }}
                        transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
                        className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent w-1/2"
                      />
                    </motion.div>
                  </div>
                  {/* Progress Milestone Indicators */}
                  <div className="absolute top-1/2 left-1/4 -translate-y-1/2 w-1 h-1 rounded-full bg-white opacity-40" />
                  <div className="absolute top-1/2 left-2/4 -translate-y-1/2 w-1 h-1 rounded-full bg-white opacity-40" />
                  <div className="absolute top-1/2 left-3/4 -translate-y-1/2 w-1 h-1 rounded-full bg-white opacity-40" />
                </div>
                
                <div className="flex justify-between items-center px-1">
                   <div className="flex items-center gap-2">
                      <div className={cn("w-1.5 h-1.5 rounded-full animate-pulse", progress >= 100 ? "bg-green-500" : "bg-blue-500")} />
                      <span className={cn("text-[10px] font-black uppercase tracking-widest", progress >= 100 ? "text-green-600" : "text-gray-400")}>
                        {progress >= 100 ? '¡META COMPLETADA!' : `${progress.toFixed(1)}% COMPLETADO`}
                      </span>
                   </div>
                </div>
              </div>

              {/* Decorative Background Icon */}
              <div className="absolute right-[-20px] bottom-[-20px] text-[160px] text-[#1A1A1A] opacity-[0.03] select-none pointer-events-none -z-0 rotate-12 group-hover:rotate-0 transition-transform duration-700">
                <GoalIcon size={160} />
              </div>
            </motion.div>
          );
        })}
        {state.goals.length === 0 && (
          <div className="text-center py-24 bg-gray-50/50 rounded-[3rem] border border-dashed border-gray-200">
             <Trophy size={48} className="mx-auto text-gray-200 mb-6" />
             <p className="text-[10px] font-black uppercase tracking-[0.3em] text-gray-300">Aún no has definido tus grandes victorias</p>
          </div>
        )}
      </motion.div>
    </div>
  );
}

// --- SETTINGS VIEW ---
function SettingsView({ state, setState, resetData, exportData, importData }: { state: AppState, setState: (s: any) => void, resetData: () => void, exportData: () => void, importData: (e: any) => void }) {
  const { addToast } = useToast();

  const [isExporting, setIsExporting] = useState(false);

  const handleExport = () => {
    setIsExporting(true);
    setTimeout(() => {
      exportData();
      setIsExporting(false);
      addToast('Datos exportados con éxito', 'success');
    }, 1000);
  };

  const handleReset = () => {
    if (window.confirm('¿Estás seguro de que quieres borrar todos tus datos?')) {
      resetData();
      addToast('Sistema reiniciado', 'info');
    }
  };

  const updateSettings = (field: string, value: any) => {
    setState((prev: AppState) => ({
      ...prev,
      settings: { ...prev.settings, [field]: value }
    }));
  };

  const updateShiftTime = (type: ShiftType, field: 'startTime' | 'endTime', value: string) => {
    setState((prev: AppState) => ({
      ...prev,
      shiftConfigs: prev.shiftConfigs.map(c => c.type === type ? { ...c, [field]: value } : c)
    }));
  };

  const requestNotificationPermission = async () => {
    if (!('Notification' in window)) {
      addToast('Tu navegador no soporta notificaciones nativas', 'error');
      return;
    }
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      addToast('Notificaciones activadas con éxito', 'success');
    } else {
      addToast('Permiso denegado', 'error');
    }
  };

  return (
    <div className="space-y-10">
      <header>
        <p className="text-[10px] font-black uppercase tracking-[0.5em] text-gray-400 mb-2">Personalización</p>
        <h1 className="text-4xl font-display font-medium tracking-tight">Ajustes</h1>
      </header>

      <section className="space-y-4">
        <h3 className="text-[10px] font-black uppercase tracking-widest text-[#1A1A1A]/30 italic">Notificaciones</h3>
        <div className="bg-white border border-gray-100 rounded-[2.5rem] p-8 space-y-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] font-black uppercase tracking-widest block">Sistema de Avisos</span>
              <p className="text-[9px] text-gray-400 uppercase font-bold">Activar notificaciones internas de Zenith</p>
            </div>
            <button 
              onClick={() => updateSettings('notificationsEnabled', !state.settings.notificationsEnabled)}
              className={cn(
                "w-12 h-6 rounded-full transition-all relative overflow-hidden",
                state.settings.notificationsEnabled ? "bg-black" : "bg-gray-200"
              )}
            >
              <motion.div 
                animate={{ x: state.settings.notificationsEnabled ? 24 : 4 }}
                className="w-4 h-4 bg-white rounded-full absolute top-1 shadow-sm"
              />
            </button>
          </div>

          {state.settings.notificationsEnabled && (
            <button 
              onClick={requestNotificationPermission}
              className="w-full py-4 glass-dark text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-xl flex items-center justify-center gap-2 group"
            >
              <Flame size={14} className="group-hover:animate-bounce" />
              Solicitar Permiso de Sistema (APK/Nativo)
            </button>
          )}

          <AnimatePresence>
            {state.settings.notificationsEnabled && (
              <motion.div 
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden space-y-4 pt-4 border-t border-gray-50"
              >
                {[
                  { id: 'notifyTasks', label: 'Tareas Pendientes', sub: 'Avisos de tareas con hora definida' },
                  { id: 'notifyHabits', label: 'Seguimiento Hábitos', sub: 'Recordatorio diario a las 20:00h' },
                  { id: 'notifyFinances', label: 'Balance Financiero', sub: 'Resumen semanal los domingos' },
                ].map(({ id, label, sub }) => (
                  <div key={id} className="flex items-center justify-between group">
                    <div className="space-y-0.5">
                      <span className="text-[9px] font-black uppercase tracking-widest block group-hover:text-black transition-colors">{label}</span>
                      <p className="text-[8px] text-gray-300 uppercase font-bold">{sub}</p>
                    </div>
                    <button 
                      onClick={() => updateSettings(id, !((state.settings as any)[id]))}
                      className={cn(
                        "w-10 h-5 rounded-full transition-all relative overflow-hidden",
                        (state.settings as any)[id] ? "bg-black/80" : "bg-gray-100"
                      )}
                    >
                      <motion.div 
                        animate={{ x: (state.settings as any)[id] ? 22 : 4 }}
                        className="w-3 h-3 bg-white rounded-full absolute top-1 shadow-sm"
                      />
                    </button>
                  </div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      <section className="space-y-4">
        <h3 className="text-[10px] font-black uppercase tracking-widest text-[#1A1A1A]/30 italic">Horarios de Turnos</h3>
        <div className="grid grid-cols-1 gap-3">
           {(['morning', 'afternoon', 'night', 'split'] as ShiftType[]).map(type => {
             const config = state.shiftConfigs.find(c => c.type === type);
             if (!config) return null;
             return (
               <div key={type} className="bg-white border border-gray-100 p-5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 flex items-center justify-center bg-gray-50 rounded-lg text-xl">
                      {type === 'morning' ? '☀️' : type === 'afternoon' ? '🌓' : type === 'night' ? '🌑' : '➗'}
                    </div>
                    <span className="text-[10px] font-black uppercase tracking-widest">
                      {type === 'morning' ? 'Mañana' : type === 'afternoon' ? 'Tarde' : type === 'night' ? 'Noche' : 'J. Partida'}
                    </span>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex flex-col gap-1">
                      <span className="text-[8px] font-black uppercase text-gray-300">Inicio</span>
                      <input 
                        type="time" 
                        value={config.startTime}
                        onChange={(e) => updateShiftTime(type, 'startTime', e.target.value)}
                        className="bg-gray-50 px-2 py-1 rounded-lg text-xs font-mono font-bold"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="text-[8px] font-black uppercase text-gray-300">Fin</span>
                      <input 
                        type="time" 
                        value={config.endTime}
                        onChange={(e) => updateShiftTime(type, 'endTime', e.target.value)}
                        className="bg-gray-50 px-2 py-1 rounded-lg text-xs font-mono font-bold"
                      />
                    </div>
                  </div>
               </div>
             );
           })}
        </div>
        <p className="text-[9px] font-medium text-gray-400 px-2 leading-relaxed">
          Los cambios en los horarios se aplicarán a todos los turnos del calendario, permitiendo un cálculo de ocio/esfuerzo más preciso según tu realidad.
        </p>
      </section>

      <section className="space-y-4">
        <h3 className="text-[10px] font-black uppercase tracking-widest text-[#1A1A1A]/30 italic">Gestión de Datos</h3>
        <div className="grid grid-cols-1 gap-2">
           <button onClick={handleExport} disabled={isExporting} className="w-full text-left p-6 bg-white border rounded-2xl font-bold flex items-center justify-between group active:bg-gray-50 disabled:opacity-50 transition-all">
             <div className="flex flex-col">
               <span className="flex items-center gap-2">
                 {isExporting ? <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }}><History size={16} /></motion.div> : null}
                 {isExporting ? 'Procesando...' : 'Copia de seguridad'}
               </span>
               <span className="text-[10px] text-gray-400 font-normal">Descarga tus datos en formato .JSON para importarlos luego</span>
             </div>
             {!isExporting && <ChevronRight size={18} className="text-gray-300 group-hover:translate-x-1 transition-transform" />}
           </button>
           <button onClick={handleReset} className="w-full text-left p-6 bg-red-50/30 border border-red-50 rounded-2xl font-bold text-red-600 flex items-center justify-between active:bg-red-50 transition-colors">
             <span>Borrar todo (Reiniciar App)</span>
             <Trash2 size={18} />
           </button>
        </div>
      </section>

      <footer className="text-center py-10">
         <p className="text-[8px] font-black uppercase tracking-[0.8em] text-gray-200">ZENITH V2.0 • TU CENTRO DE CONTROL PERSONAL</p>
      </footer>
    </div>
  );
}
