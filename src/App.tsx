import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { Info, List, Map as MapIcon, Plus, Shield, WifiOff, X } from 'lucide-react';
import { RECENCY_OPTIONS, TREINTA_Y_TRES_CENTER, type DogReport, type ListScope, type RecencyFilter, type RiskLevel } from './types/alert';
import { checkAdminCustomClaim, ensureAnonymousSession, subscribeAuthState, testConnection } from './lib/firebase';
import { fetchReports, subscribeActiveReports } from './lib/reports';
import { loadTileProvider, type TileProviderConfig } from './lib/geo';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AlertMap } from './components/AlertMap';
import { AlertListPanel } from './components/AlertListPanel';
import { AlertDetail } from './components/AlertDetail';
import { ReportForm } from './components/ReportForm';
import { ModerationPanel } from './components/ModerationPanel';
import { SafetyAndPrivacyView } from './components/SafetyAndPrivacyView';
import { PWAInstallButton } from './components/PWAInstallButton';

type PanelView = 'list' | 'detail' | 'report' | 'moderation' | 'guide' | 'privacy';

function AlertaCaninaApp() {
  const isOnline = useOnlineStatus();
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [panelView, setPanelView] = useState<PanelView>('list');
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [scope, setScope] = useState<ListScope>('active');
  const [reports, setReports] = useState<DogReport[]>([]);
  const [loadingReports, setLoadingReports] = useState(true);
  const [reportsError, setReportsError] = useState<string | null>(null);
  const [selectedReport, setSelectedReport] = useState<DogReport | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState<RiskLevel | 'all'>('all');
  const [recencyFilter, setRecencyFilter] = useState<RecencyFilter>('all');
  const [draftCoords, setDraftCoords] = useState<[number, number]>(TREINTA_Y_TRES_CENTER);
  const [focusCoords, setFocusCoords] = useState<[number, number] | null>(null);
  const [tileProvider, setTileProvider] = useState<TileProviderConfig>(() => loadTileProvider());
  const [toast, setToast] = useState<string | null>(null);
  const notify = useCallback((message: string) => setToast(message), []);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    void testConnection();
    return subscribeAuthState((currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        setAuthNotice(null);
        void checkAdminCustomClaim(currentUser, false).then((admin) => {
          setIsAdmin(admin);
          setAuthReady(true);
        });
      } else {
        setIsAdmin(false);
        void ensureAnonymousSession().then((result) => {
          if (result.error) setAuthNotice(result.error);
          setAuthReady(true);
        });
      }
    });
  }, []);

  const refreshAdminClaim = useCallback(async () => {
    const admin = await checkAdminCustomClaim(user, true);
    setIsAdmin(admin);
    return admin;
  }, [user]);

  const loadReports = useCallback(async (targetScope: ListScope) => {
    setLoadingReports(true);
    setReportsError(null);
    try {
      setReports(await fetchReports(targetScope));
    } catch {
      setReportsError('No se pudo consultar Firestore. Revisá conexión, permisos y configuración del proyecto.');
    } finally {
      setLoadingReports(false);
    }
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (scope !== 'active') {
      void loadReports(scope);
      return;
    }
    setLoadingReports(true);
    setReportsError(null);
    return subscribeActiveReports(
      (items) => {
        setReports(items);
        setLoadingReports(false);
        setReportsError(null);
      },
      (error) => {
        const msg = error.message.toLowerCase();
        setReportsError(msg.includes('permission')
          ? 'Firebase rechazó la lectura. Revisá las reglas publicadas.'
          : 'No se pudo mantener la conexión con los reportes.');
        setLoadingReports(false);
      },
    );
  }, [authReady, scope, loadReports]);

  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const recency = RECENCY_OPTIONS.find((item) => item.value === recencyFilter);
    const minTime = scope === 'active' && recency?.ms ? Date.now() - recency.ms : null;
    return reports.filter((report) => {
      if (riskFilter !== 'all' && report.riskLevel !== riskFilter) return false;
      if (minTime && (report.createdAt?.toMillis?.() ?? 0) < minTime) return false;
      return !q || `${report.zoneLabel} ${report.behaviorSummary}`.toLowerCase().includes(q);
    });
  }, [reports, searchQuery, riskFilter, recencyFilter, scope]);

  // Keep an open detail panel in sync when another device updates this report.
  useEffect(() => {
    if (!selectedReport) return;
    const latest = reports.find((item) => item.id === selectedReport.id);
    if (latest && latest !== selectedReport) setSelectedReport(latest);
  }, [reports, selectedReport?.id]);

  const selectReport = useCallback((report: DogReport) => {
    setSelectedReport(report);
    setFocusCoords([report.lat, report.lng]);
    setPanelView('detail');
    setMobileSheetOpen(true);
  }, []);
  const selectReportById = useCallback((id: string) => {
    const found = reports.find((item) => item.id === id);
    if (found) selectReport(found);
  }, [reports, selectReport]);
  const openReport = useCallback(() => {
    setPanelView('report');
    setMobileSheetOpen(true);
  }, []);
  const onReportCreated = useCallback((id: string) => {
    notify('Alerta publicada de forma anónima (~100 m de precisión).');
    setScope('active');
    setPanelView('list');
    setMobileSheetOpen(true);
    setSelectedReport(null);
    if (id) setFocusCoords(draftCoords);
  }, [draftCoords, notify]);
  const onReportUpdated = useCallback((updated: DogReport) => {
    setSelectedReport(updated);
    setReports((prev) => prev.map((item) => item.id === updated.id ? updated : item));
  }, []);

  const renderPanel = () => {
    if (panelView === 'report') return <ReportForm
      coords={draftCoords} onCoordsChange={setDraftCoords}
      onCancel={() => { setPanelView('list'); setMobileSheetOpen(false); }}
      onCreated={onReportCreated} canWrite={Boolean(user)} authNotice={authNotice}
    />;
    if (panelView === 'detail' && selectedReport) return <AlertDetail
      report={selectedReport} onBack={() => setPanelView('list')}
      onCenterMap={(coords) => { setFocusCoords(coords); setMobileSheetOpen(false); }}
      onReportUpdated={onReportUpdated} canWrite={Boolean(user)} isAdmin={isAdmin} onNotify={notify}
    />;
    if (panelView === 'moderation') return <ModerationPanel
      user={user} isAdmin={isAdmin} onRefreshClaim={refreshAdminClaim}
      onSelectReport={selectReport} onDataChanged={() => void loadReports(scope)} onNotify={notify}
    />;
    if (panelView === 'guide' || panelView === 'privacy') return <SafetyAndPrivacyView
      section={panelView} onSectionChange={setPanelView}
      tileProvider={tileProvider} onTileProviderChange={setTileProvider} onNotify={notify}
    />;
    return <AlertListPanel
      scope={scope} onScopeChange={setScope} reports={filteredReports}
      loading={loadingReports} error={reportsError} searchQuery={searchQuery}
      onSearchChange={setSearchQuery} riskFilter={riskFilter} onRiskFilterChange={setRiskFilter}
      recencyFilter={recencyFilter} onRecencyFilterChange={setRecencyFilter}
      selectedReportId={selectedReport?.id ?? null} onSelectReport={selectReportById}
      onOpenReportForm={openReport} onRetry={() => void loadReports(scope)}
    />;
  };

  return <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-[#F7F8F7] text-[#172126]">
    <header className="z-[500] flex h-[52px] shrink-0 items-center justify-between border-b border-[#DCE2E0] bg-white px-4 lg:h-14 lg:px-6">
      <button type="button" onClick={() => { setPanelView('list'); setMobileSheetOpen(false); }} className="whitespace-nowrap font-display text-lg font-bold tracking-tight">Alerta Canina</button>
      <nav className="hidden items-center gap-6 text-sm font-medium text-[#4A5960] lg:flex" aria-label="Navegación principal">
        <button onClick={() => setPanelView('list')}>Alertas</button>
        <button onClick={() => setPanelView('guide')}>Guía</button>
        <button onClick={() => setPanelView('privacy')}>Privacidad</button>
        <button onClick={() => setPanelView('moderation')}>Moderación</button>
      </nav>
      <div className="flex items-center gap-2">
        <PWAInstallButton variant="header" />
        <button type="button" onClick={openReport} className="hidden min-h-[38px] items-center gap-1.5 rounded-lg bg-[#0F5C5C] px-4 py-2 text-xs font-semibold text-white lg:inline-flex"><Plus className="h-4 w-4" /> Reportar</button>
      </div>
    </header>
    <main className="relative flex flex-1 overflow-hidden">
      <aside className="hidden h-full w-[410px] shrink-0 flex-col border-r border-[#DCE2E0] bg-[#FAFBFB] lg:flex">{renderPanel()}</aside>
      <div className="relative h-full flex-1">
        <AlertMap reports={filteredReports} selectedReportId={selectedReport?.id ?? null}
          onSelectReport={selectReportById} reportMode={panelView === 'report'} draftCoords={draftCoords}
          onDraftCoordsChange={setDraftCoords} tileProvider={tileProvider} focusCoords={focusCoords} onNotify={notify} />
        {!isOnline && <div role="status" className="absolute left-3 top-3 z-[450] inline-flex items-center gap-2 rounded-xl bg-[#B45309] px-3 py-1.5 text-xs font-semibold text-white shadow-md"><WifiOff className="h-3.5 w-3.5" /> Sin conexión</div>}
        {toast && <div role="status" aria-live="polite" className="absolute bottom-20 left-3 right-3 z-[600] mx-auto max-w-sm rounded-xl bg-[#172126] px-4 py-2.5 text-center text-xs font-medium text-white shadow-lg">{toast}</div>}
      </div>
      {mobileSheetOpen && <div className="fixed inset-x-0 bottom-[64px] z-[520] flex max-h-[78dvh] flex-col rounded-t-3xl border-t border-[#DCE2E0] bg-[#FAFBFB] shadow-2xl lg:hidden">
        <div className="flex items-center justify-between px-4 pt-2 pb-1">
          <div className="w-8" /><div className="h-1.5 w-10 rounded-full bg-[#CBD5D2]" />
          <button type="button" onClick={() => { setMobileSheetOpen(false); if (panelView === 'report') setPanelView('list'); }} aria-label="Minimizar panel y ver mapa" className="min-h-[36px] min-w-[36px]"><X className="h-4 w-4" /></button>
        </div>
        <div className="flex-1 overflow-hidden">{renderPanel()}</div>
      </div>}
    </main>
    <nav className="z-[550] grid h-[64px] shrink-0 grid-cols-5 items-center border-t border-[#DCE2E0] bg-white pb-safe lg:hidden" aria-label="Navegación móvil">
      <button onClick={() => setMobileSheetOpen(false)} className="flex min-h-[44px] flex-col items-center justify-center text-[10px] font-semibold text-[#0F5C5C]"><MapIcon className="h-5 w-5" /><span>Mapa</span></button>
      <button onClick={() => { setPanelView('list'); setMobileSheetOpen(true); }} className="flex min-h-[44px] flex-col items-center justify-center text-[10px] font-semibold"><List className="h-5 w-5" /><span>Alertas</span></button>
      <button onClick={openReport} className="flex min-h-[44px] flex-col items-center justify-center text-[10px] font-semibold text-[#0F5C5C]"><Plus className="h-5 w-5" /><span>Reportar</span></button>
      <button onClick={() => { setPanelView('guide'); setMobileSheetOpen(true); }} className="flex min-h-[44px] flex-col items-center justify-center text-[10px] font-semibold"><Info className="h-5 w-5" /><span>Guía</span></button>
      <button onClick={() => { setPanelView('moderation'); setMobileSheetOpen(true); }} className="flex min-h-[44px] flex-col items-center justify-center text-[10px] font-semibold"><Shield className="h-5 w-5" /><span>Moderar</span></button>
    </nav>
  </div>;
}

export default function App() {
  return <ErrorBoundary><AlertaCaninaApp /></ErrorBoundary>;
}
