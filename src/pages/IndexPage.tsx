import { useState, useEffect } from "react";
import type { Channel, ViewMode } from "../types";
import { useChannelData } from "../hooks/useChannelData";
import { useChannelView } from "../hooks/useChannelView";
import { useSelection } from "../hooks/useSelection";
import { useToast } from "../hooks/useToast";
import { usePagination } from "../hooks/usePagination";
import { useLang } from "../hooks/useLang";
import PageHead from "../components/page/PageHead";
import PageLayout from "../components/page/PageLayout";
import { formatDate } from "../components/page/Freshness";
import StatsInsights from "../components/layout/StatsInsights";
import FilterControls from "../components/layout/FilterControls";
import ResultsBar from "../components/layout/ResultsBar";
import Pagination from "../components/layout/Pagination";
import SelectionBar from "../components/layout/SelectionBar";
import ChannelCard from "../components/channels/ChannelCard";
import ChannelRow from "../components/channels/ChannelRow";
import ChannelInfoModal from "../components/channels/ChannelInfoModal";
import Toast from "../components/ui/Toast";
import { exportJson, exportTxt, exportRtfm, exportCoreScope } from "../utils/export";

const LS_VIEW = "meshcore-view";

// Stable reference: passing a fresh `{}` each render would make useChannelData
// rebuild `allChannels` (and thus `filtered`) with a new identity every render,
// which retriggers usePagination's reset-to-page-1 effect and breaks paging.
const NO_LOCAL_EDITS = {};

export default function IndexPage() {
  const { t, lang } = useLang();
  const { allChannels, loading, error, source, sampleDate } = useChannelData(false, NO_LOCAL_EDITS);
  const {
    filtered,
    filters,
    setFilter,
    clearFilters,
    isFiltered,
    sortBy,
    sortDir,
    setSort,
  } = useChannelView(allChannels);
  const { page, setPage, pageSize, setPageSize, totalPages, paged } =
    usePagination(filtered);
  const {
    selection,
    toggle,
    selectAllFiltered,
    clear: clearSelection,
  } = useSelection(filtered);
  const { toasts, toast } = useToast();

  const [viewMode, setViewModeRaw] = useState<ViewMode>(
    () => (localStorage.getItem(LS_VIEW) as ViewMode) || "grid",
  );
  const [infoChannel, setInfoChannel] = useState<Channel | null>(null);
  const [showScrollTop, setShowScrollTop] = useState(false);

  function setViewMode(m: ViewMode) {
    setViewModeRaw(m);
    localStorage.setItem(LS_VIEW, m);
  }

  useEffect(() => {
    function onScroll() {
      setShowScrollTop(window.scrollY > 300);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  function selectedChannels() {
    return filtered.filter((c) => selection.has(c.channel));
  }

  const head = <PageHead lead={t('index_sub')} />;
  if (loading) return <PageLayout wide>{head}<div className="loading">{t('loading')}</div></PageLayout>;
  if (error) return <PageLayout wide>{head}<div className="loading">{t('error_label')}: {error}</div></PageLayout>;

  return (
    <>

      <PageLayout wide>
        {head}

        {source === 'sample' && (
          <div className="note warn sample-note" role="note">
            {sampleDate
              ? t('channels_sample').replace('{date}', formatDate(sampleDate, lang))
              : t('channels_sample_undated')}
          </div>
        )}

        <details className="info-panel" open>
          <summary>
            <span>{t('info_scope_guidelines')}</span>
            <span className="arrow">▼</span>
          </summary>
          <div className="info-panel-body">
            <div className="note">
              <h4 className="text-accent">{t('info_project_title')}</h4>
              <p>{t('info_project_body')}</p>
            </div>
          </div>
        </details>

        <StatsInsights channels={allChannels} />

        <FilterControls
          allChannels={allChannels}
          filters={filters}
          setFilter={setFilter}
          viewMode={viewMode}
          setViewMode={setViewMode}
        />

        <ResultsBar
          count={filtered.length}
          total={allChannels.length}
          isFiltered={isFiltered}
          onClearFilters={clearFilters}
          pageSize={pageSize}
          onPageSizeChange={setPageSize}
        />

        {filtered.length === 0 ? (
          <div className="empty">
            <h3>{t('no_channels')}</h3>
            <p>{t('no_channels_sub')}</p>
          </div>
        ) : viewMode === "grid" ? (
          <>
            <div className="grid">
              {paged.map((c) => (
                <ChannelCard
                  key={c.channel}
                  channel={c}
                  selected={selection.has(c.channel)}
                  onToggleSelect={toggle}
                  onCopy={(msg) => toast(msg, "ok")}
                  onEdit={setInfoChannel}
                  onInfo={setInfoChannel}
                  readOnlyActions
                />
              ))}
            </div>
            <Pagination page={page} totalPages={totalPages} onPage={setPage} />
          </>
        ) : (
          <>
            <div className="list-wrap">
              <table className="list-table">
                <thead>
                  <tr>
                    <th className="w-24" />
                    <th
                      className={`sortable${sortBy === "alpha" ? ` sort-${sortDir}` : ""}`}
                      onClick={() => setSort("alpha")}
                    >
                      {t('th_channel')}
                    </th>
                    <th>{t('th_key')}</th>
                    <th title={t('th_hash_hint')}>
                      {t('th_hash')}
                    </th>
                    <th
                      className={`sortable${sortBy === "country" ? ` sort-${sortDir}` : ""}`}
                      onClick={() => setSort("country")}
                    >
                      {t('th_countries')}
                    </th>
                    <th
                      className={`sortable${sortBy === "region" ? ` sort-${sortDir}` : ""}`}
                      onClick={() => setSort("region")}
                    >
                      {t('th_region')}
                    </th>
                    <th
                      className={`sortable${sortBy === "scope" ? ` sort-${sortDir}` : ""}`}
                      onClick={() => setSort("scope")}
                    >
                      {t('th_scopes')}
                    </th>
                    <th
                      className={`sortable${sortBy === "last_seen" ? ` sort-${sortDir}` : ""}`}
                      onClick={() => setSort("last_seen")}
                    >
                      {t('th_last_seen')}
                    </th>
                    <th
                      className={`sortable${sortBy === "message_amount" ? ` sort-${sortDir}` : ""}`}
                      onClick={() => setSort("message_amount")}
                    >
                      {t('th_messages')}
                    </th>
                    <th>{t('th_actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map((c) => (
                    <ChannelRow
                      key={c.channel}
                      channel={c}
                      selected={selection.has(c.channel)}
                      onToggleSelect={toggle}
                      onCopy={(msg) => toast(msg, "ok")}
                      onEdit={setInfoChannel}
                      onInfo={setInfoChannel}
                      readOnlyActions
                    />
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={page} totalPages={totalPages} onPage={setPage} />
          </>
        )}

      </PageLayout>

      <SelectionBar
        selectionSize={selection.size}
        onSelectAll={selectAllFiltered}
        onClear={clearSelection}
        onExportTxt={() => exportTxt(selectedChannels())}
        onExportRtfm={() => exportRtfm(selectedChannels())}
        onExportJson={() => exportJson(selectedChannels())}
        onExportCoreScope={() => exportCoreScope(selectedChannels())}
      />

      {infoChannel && (
        <ChannelInfoModal
          channel={infoChannel}
          onClose={() => setInfoChannel(null)}
        />
      )}

      <Toast toasts={toasts} />

      <button
        id="scrollTopBtn"
        className={showScrollTop ? "show" : ""}
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        title={t('back_to_top')}
      >
        ↑
      </button>
    </>
  );
}
