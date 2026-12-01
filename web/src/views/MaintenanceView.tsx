import React, { useEffect, useMemo, useState } from 'react';
import {
  Wrench,
  Plus,
  MagnifyingGlass,
  ArrowsClockwise,
  Printer,
  PencilSimple,
  Trash,
  WarningCircle,
  CheckCircle,
  Clock,
  X,
} from '@phosphor-icons/react';
import { api } from '../api';
import {
  Asset,
  Department,
  LocationType,
  MaintenancePriority,
  MaintenanceRecord,
  MaintenanceServiceType,
  MaintenanceStatus,
} from '../types';
import { CopyButton } from '../components/CopyButton';
import { MaintenancePrintModal } from '../components/MaintenancePrintModal';

const SERVICE_BADGE: Record<MaintenanceServiceType, { label: string; cls: string }> = {
  PREVENTIVO: { label: 'Preventivo', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
  CORRECTIVO: { label: 'Correctivo', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  GARANTIA: { label: 'Garantía', cls: 'bg-[#F3F2FF] text-[#4F46E5] border-[#E4E2F8]' },
  DIAGNOSTICO: { label: 'Diagnóstico', cls: 'bg-slate-100 text-slate-700 border-slate-200' },
};

const PRIORITY_BADGE: Record<MaintenancePriority, { label: string; cls: string }> = {
  BAJA: { label: 'Baja', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
  MEDIA: { label: 'Media', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
  ALTA: { label: 'Alta', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  CRITICA: { label: 'Crítica', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
};

const STATUS_BADGE: Record<MaintenanceStatus, { label: string; cls: string }> = {
  OPEN: { label: 'Abierta', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  IN_PROGRESS: { label: 'En Proceso', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
  COMPLETED: { label: 'Completada', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  CANCELLED: { label: 'Cancelada', cls: 'bg-slate-100 text-slate-500 border-slate-200' },
};

const todayISO = () => new Date().toISOString().slice(0, 10);

interface MaintenanceViewProps {
  prefillAsset?: Asset | null;
  onPrefillConsumed?: () => void;
}

export const MaintenanceView: React.FC<MaintenanceViewProps> = ({
  prefillAsset,
  onPrefillConsumed,
}) => {
  const [records, setRecords] = useState<MaintenanceRecord[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);

  // Filtros instantáneos
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [locationFilter, setLocationFilter] = useState('');

  // Modal de captura / edición
  const [formOpen, setFormOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<MaintenanceRecord | null>(null);
  const [assetId, setAssetId] = useState('');
  const [assetTag, setAssetTag] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [equipmentName, setEquipmentName] = useState('');
  const [location, setLocation] = useState<LocationType>('OPM');
  const [department, setDepartment] = useState('');
  const [reportedBy, setReportedBy] = useState('');
  const [technician, setTechnician] = useState('');
  const [serviceType, setServiceType] = useState<MaintenanceServiceType>('CORRECTIVO');
  const [priority, setPriority] = useState<MaintenancePriority>('MEDIA');
  const [status, setStatus] = useState<MaintenanceStatus>('OPEN');
  const [issueDescription, setIssueDescription] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [actionsTaken, setActionsTaken] = useState('');
  const [partsReplaced, setPartsReplaced] = useState('');
  const [cost, setCost] = useState<number>(0);
  const [entryDate, setEntryDate] = useState(todayISO());
  const [completionDate, setCompletionDate] = useState('');
  const [notes, setNotes] = useState('');
  const [syncAssetStatus, setSyncAssetStatus] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Modal de impresión
  const [printRecord, setPrintRecord] = useState<MaintenanceRecord | null>(null);

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    if (!prefillAsset) return;
    setEditingRecord(null);
    setAssetId(prefillAsset.id);
    setAssetTag(prefillAsset.asset_tag || '');
    setSerialNumber(prefillAsset.serial_number || '');
    setEquipmentName(`${prefillAsset.brand || ''} ${prefillAsset.model || ''} (${prefillAsset.category || ''})`.trim());
    setLocation(prefillAsset.location === 'OMEX' ? 'OMEX' : 'OPM');
    setDepartment(prefillAsset.department || '');
    setReportedBy(prefillAsset.assigned_to_name || '');
    setTechnician('');
    setServiceType('CORRECTIVO');
    setPriority('MEDIA');
    setStatus('OPEN');
    setIssueDescription('');
    setDiagnosis('');
    setActionsTaken('');
    setPartsReplaced('');
    setCost(0);
    setEntryDate(todayISO());
    setCompletionDate('');
    setNotes('');
    setSyncAssetStatus('');
    setFormError(null);
    setFormOpen(true);
    onPrefillConsumed?.();
  }, [prefillAsset]);

  const loadAll = async () => {
    try {
      setLoading(true);
      const [recList, assetList, deptList] = await Promise.all([
        api.getMaintenanceRecords().catch(() => []),
        api.getAssets().catch(() => []),
        api.getDepartments().catch(() => []),
      ]);
      setRecords(recList);
      setAssets(assetList);
      setDepartments(deptList);
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = () => {
    setEditingRecord(null);
    setAssetId('');
    setAssetTag('');
    setSerialNumber('');
    setEquipmentName('');
    setLocation('OPM');
    setDepartment('');
    setReportedBy('');
    setTechnician('');
    setServiceType('CORRECTIVO');
    setPriority('MEDIA');
    setStatus('OPEN');
    setIssueDescription('');
    setDiagnosis('');
    setActionsTaken('');
    setPartsReplaced('');
    setCost(0);
    setEntryDate(todayISO());
    setCompletionDate('');
    setNotes('');
    setSyncAssetStatus('');
    setFormError(null);
    setFormOpen(true);
  };

  const openEditModal = (rec: MaintenanceRecord) => {
    setEditingRecord(rec);
    setAssetId(rec.asset_id || '');
    setAssetTag(rec.asset_tag);
    setSerialNumber(rec.serial_number);
    setEquipmentName(rec.equipment_name);
    setLocation(rec.location);
    setDepartment(rec.department);
    setReportedBy(rec.reported_by);
    setTechnician(rec.technician);
    setServiceType(rec.service_type);
    setPriority(rec.priority);
    setStatus(rec.status);
    setIssueDescription(rec.issue_description);
    setDiagnosis(rec.diagnosis);
    setActionsTaken(rec.actions_taken);
    setPartsReplaced(rec.parts_replaced);
    setCost(rec.cost);
    setEntryDate(rec.entry_date || todayISO());
    setCompletionDate(rec.completion_date);
    setNotes(rec.notes);
    setSyncAssetStatus('');
    setFormError(null);
    setFormOpen(true);
  };

  const handleSelectAsset = (selectedId: string) => {
    setAssetId(selectedId);
    const ast = assets.find((a) => a.id === selectedId);
    if (!ast) return;
    setAssetTag(ast.asset_tag);
    setSerialNumber(ast.serial_number);
    setEquipmentName(`${ast.brand} ${ast.model} (${ast.category})`.trim());
    if (ast.location === 'OPM' || ast.location === 'OMEX') {
      setLocation(ast.location);
    }
    if (ast.department) setDepartment(ast.department);
    if (ast.assigned_to_name) setReportedBy(ast.assigned_to_name);
  };

  const saveOrder = async (andPrint: boolean) => {
    if (!equipmentName.trim() && !assetTag.trim()) {
      setFormError('Indica el equipo (seleccionando un activo o escribiendo su nombre).');
      return;
    }
    if (!issueDescription.trim()) {
      setFormError('Describe la falla reportada o el motivo del mantenimiento.');
      return;
    }

    try {
      setSaving(true);
      setFormError(null);
      const payload = {
        asset_id: assetId || undefined,
        asset_tag: assetTag.trim(),
        serial_number: serialNumber.trim(),
        equipment_name: equipmentName.trim(),
        location,
        department: department.trim(),
        reported_by: reportedBy.trim(),
        technician: technician.trim(),
        service_type: serviceType,
        priority,
        status,
        issue_description: issueDescription.trim(),
        diagnosis: diagnosis.trim(),
        actions_taken: actionsTaken.trim(),
        parts_replaced: partsReplaced.trim(),
        cost: Number(cost) || 0,
        entry_date: entryDate || todayISO(),
        completion_date: completionDate.trim(),
        notes: notes.trim(),
        sync_asset_status: syncAssetStatus || undefined,
      };

      const saved = editingRecord
        ? await api.updateMaintenanceRecord(editingRecord.id, payload)
        : await api.createMaintenanceRecord(payload);

      setFormOpen(false);
      await loadAll();
      if (andPrint) {
        setPrintRecord(saved);
      }
    } catch (err: any) {
      setFormError(err.message || 'No se pudo guardar la orden de mantenimiento');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (rec: MaintenanceRecord) => {
    if (!window.confirm(`¿Eliminar la orden ${rec.folio} (${rec.equipment_name || rec.asset_tag})?`)) return;
    try {
      await api.deleteMaintenanceRecord(rec.id);
      await loadAll();
    } catch (err: any) {
      alert(err.message || 'Error al eliminar orden');
    }
  };

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (typeFilter && r.service_type !== typeFilter) return false;
      if (statusFilter && r.status !== statusFilter) return false;
      if (priorityFilter && r.priority !== priorityFilter) return false;
      if (locationFilter && r.location !== locationFilter) return false;
      if (!q) return true;
      return (
        r.folio.toLowerCase().includes(q) ||
        r.asset_tag.toLowerCase().includes(q) ||
        r.serial_number.toLowerCase().includes(q) ||
        r.equipment_name.toLowerCase().includes(q) ||
        r.reported_by.toLowerCase().includes(q) ||
        r.technician.toLowerCase().includes(q) ||
        r.issue_description.toLowerCase().includes(q)
      );
    });
  }, [records, search, typeFilter, statusFilter, priorityFilter, locationFilter]);

  const kpis = useMemo(() => {
    const total = records.length;
    const active = records.filter((r) => r.status === 'OPEN' || r.status === 'IN_PROGRESS').length;
    const completed = records.filter((r) => r.status === 'COMPLETED').length;
    const prevCount = records.filter((r) => r.service_type === 'PREVENTIVO').length;
    const corrCount = records.filter((r) => r.service_type === 'CORRECTIVO').length;
    return { total, active, completed, prevCount, corrCount };
  }, [records]);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Tarjetas KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-[#E6E8F0] p-4 shadow-2xs flex items-center justify-between hover:-translate-y-0.5 transition">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Total Órdenes
            </p>
            <p className="text-2xl font-display font-bold text-slate-900 mt-1 tabular-nums">
              {kpis.total}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#F3F2FF] border border-[#E4E2F8] flex items-center justify-center text-[#5B4FE9]">
            <Wrench className="w-5 h-5" weight="duotone" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E6E8F0] p-4 shadow-2xs flex items-center justify-between hover:-translate-y-0.5 transition">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Abiertas / En Proceso
            </p>
            <p className="text-2xl font-display font-bold text-amber-700 mt-1 tabular-nums">
              {kpis.active}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
            <Clock className="w-5 h-5" weight="duotone" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E6E8F0] p-4 shadow-2xs flex items-center justify-between hover:-translate-y-0.5 transition">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Completadas
            </p>
            <p className="text-2xl font-display font-bold text-emerald-700 mt-1 tabular-nums">
              {kpis.completed}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
            <CheckCircle className="w-5 h-5" weight="duotone" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E6E8F0] p-4 shadow-2xs flex items-center justify-between hover:-translate-y-0.5 transition">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Preventivos / Correctivos
            </p>
            <p className="text-2xl font-display font-bold text-sky-700 mt-1 tabular-nums">
              {kpis.prevCount} / {kpis.corrCount}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-600">
            <Printer className="w-5 h-5" weight="duotone" />
          </div>
        </div>
      </div>

      {/* Tabla principal */}
      <div className="bg-white rounded-2xl border border-[#E6E8F0] shadow-2xs overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E6E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-display font-bold text-slate-900">
              Bitácora de Mantenimiento y Reparaciones
            </h2>
            <p className="text-xs text-slate-500">
              Registra órdenes de servicio técnico e imprime el formato oficial con firmas
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadAll}
              aria-label="Actualizar órdenes de mantenimiento"
              className="p-2 rounded-xl border border-[#E6E8F0] bg-white hover:bg-slate-50 text-slate-600 transition active:scale-[0.98]"
            >
              <ArrowsClockwise className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} weight="bold" />
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 bg-[#5B4FE9] hover:bg-[#4B3FD8] text-white text-xs font-bold px-4 py-2.5 rounded-xl transition active:scale-[0.98]"
            >
              <Plus className="w-4 h-4" weight="bold" />
              <span>Nueva Orden</span>
            </button>
          </div>
        </div>

        {/* Filtros instantáneos */}
        <div className="px-6 py-3.5 bg-[#F6F7FB]/70 border-b border-[#E6E8F0] flex flex-wrap items-center gap-3 text-xs">
          <div className="relative flex-1 min-w-[220px]">
            <MagnifyingGlass
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
              weight="duotone"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por folio, tag, serie, equipo, técnico o falla..."
              className="w-full bg-white border border-[#E6E8F0] rounded-xl pl-9 pr-8 py-2 text-slate-800 placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B4FE9]"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Limpiar búsqueda"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" weight="bold" />
              </button>
            )}
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Filtrar por tipo de servicio"
            className="bg-white border border-[#E6E8F0] rounded-xl px-3 py-2 font-medium text-slate-700"
          >
            <option value="">Todos los Tipos</option>
            <option value="PREVENTIVO">Preventivo</option>
            <option value="CORRECTIVO">Correctivo</option>
            <option value="GARANTIA">Garantía</option>
            <option value="DIAGNOSTICO">Diagnóstico</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filtrar por estado"
            className="bg-white border border-[#E6E8F0] rounded-xl px-3 py-2 font-medium text-slate-700"
          >
            <option value="">Todos los Estados</option>
            <option value="OPEN">Abierta</option>
            <option value="IN_PROGRESS">En Proceso</option>
            <option value="COMPLETED">Completada</option>
            <option value="CANCELLED">Cancelada</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            aria-label="Filtrar por prioridad"
            className="bg-white border border-[#E6E8F0] rounded-xl px-3 py-2 font-medium text-slate-700"
          >
            <option value="">Todas las Prioridades</option>
            <option value="BAJA">Baja</option>
            <option value="MEDIA">Media</option>
            <option value="ALTA">Alta</option>
            <option value="CRITICA">Crítica</option>
          </select>

          <select
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            aria-label="Filtrar por sede"
            className="bg-white border border-[#E6E8F0] rounded-xl px-3 py-2 font-medium text-slate-700"
          >
            <option value="">Todas las Sedes</option>
            <option value="OPM">OPM</option>
            <option value="OMEX">OMEX</option>
          </select>
        </div>

        {/* Tabla con primera columna fijada */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E6E8F0] bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4 sticky left-0 bg-slate-50 z-10 border-r border-[#E6E8F0]">
                  Folio / Equipo
                </th>
                <th className="py-3 px-4">Tipo & Prioridad</th>
                <th className="py-3 px-4">Estado</th>
                <th className="py-3 px-4">Técnico / Solicitante</th>
                <th className="py-3 px-4">Fechas</th>
                <th className="py-3 px-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E8F0]">
              {filteredRecords.map((r) => {
                const svc = SERVICE_BADGE[r.service_type] || SERVICE_BADGE.CORRECTIVO;
                const pri = PRIORITY_BADGE[r.priority] || PRIORITY_BADGE.MEDIA;
                const sts = STATUS_BADGE[r.status] || STATUS_BADGE.OPEN;
                return (
                  <tr key={r.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3 px-4 sticky left-0 bg-white z-10 border-r border-[#E6E8F0] min-w-[250px]">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-bold text-[#4F46E5]">{r.folio}</span>
                        <CopyButton value={r.folio} label="folio" />
                        {r.asset_tag && (
                          <span className="font-mono text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200 px-1.5 py-0.5 rounded">
                            {r.asset_tag}
                          </span>
                        )}
                      </div>
                      <div className="font-semibold text-slate-800 mt-0.5 truncate max-w-[260px]" title={r.equipment_name}>
                        {r.equipment_name || 'Equipo sin nombre'}
                      </div>
                      {r.serial_number && (
                        <div className="flex items-center gap-1 text-[10px] font-mono text-slate-400">
                          <span>S/N: {r.serial_number}</span>
                          <CopyButton value={r.serial_number} label="serie" />
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${svc.cls}`}>
                          {svc.label}
                        </span>
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${pri.cls}`}>
                          {pri.label}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${sts.cls}`}>
                        {sts.label}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800">{r.technician || 'Sin asignar'}</div>
                      <div className="text-[11px] text-slate-500">
                        Solicitó: {r.reported_by || '—'} • {r.location}
                        {r.department ? ` (${r.department})` : ''}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-600 tabular-nums whitespace-nowrap">
                      <div>Ing: {r.entry_date || '—'}</div>
                      <div className="text-slate-400">
                        Fin: {r.completion_date || 'Pendiente'}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPrintRecord(r)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F3F2FF] hover:bg-[#E4E2F8] text-[#4F46E5] border border-[#E4E2F8] font-bold transition active:scale-[0.98]"
                          title="Imprimir formato de mantenimiento"
                        >
                          <Printer className="w-3.5 h-3.5" weight="duotone" />
                          <span>Imprimir</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(r)}
                          aria-label="Editar orden"
                          className="p-1.5 rounded-lg border border-[#E6E8F0] hover:bg-slate-100 text-slate-600 transition"
                        >
                          <PencilSimple className="w-3.5 h-3.5" weight="duotone" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(r)}
                          aria-label="Eliminar orden"
                          className="p-1.5 rounded-lg border border-[#E6E8F0] hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 text-slate-500 transition"
                        >
                          <Trash className="w-3.5 h-3.5" weight="duotone" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredRecords.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400 italic">
                    {records.length === 0
                      ? 'No hay órdenes de mantenimiento o reparación registradas. Haz clic en "Nueva Orden" para llenar el formulario.'
                      : 'No se encontraron órdenes con los filtros seleccionados.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Formulario de Mantenimiento y Reparación */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl border border-[#E6E8F0] w-full max-w-3xl overflow-hidden my-auto">
            <div className="px-6 py-4 border-b border-[#E6E8F0] flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="text-sm font-display font-bold text-slate-900">
                  {editingRecord
                    ? `Editar Orden ${editingRecord.folio}`
                    : 'Nueva Orden de Mantenimiento / Reparación'}
                </h3>
                <p className="text-xs text-slate-500">
                  Llena los datos del equipo, falla y servicio realizado para guardar o imprimir el formato
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                aria-label="Cerrar formulario"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/50"
              >
                <X className="w-4 h-4" weight="bold" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                saveOrder(false);
              }}
              className="p-6 space-y-4 max-h-[80vh] overflow-y-auto text-xs"
            >
              {formError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl flex items-center gap-2 font-medium">
                  <WarningCircle className="w-4 h-4 shrink-0" weight="duotone" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Selector opcional de activo */}
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Vincular con Activo del Inventario (Opcional — autorrellena datos):
                </label>
                <select
                  value={assetId}
                  onChange={(e) => handleSelectAsset(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-medium text-slate-800"
                >
                  <option value="">(Captura manual / equipo externo)</option>
                  {assets.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.asset_tag} — {a.brand} {a.model} ({a.category}) [S/N: {a.serial_number}]
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-1">
                  <label className="font-semibold text-slate-700 block mb-1">Asset Tag:</label>
                  <input
                    type="text"
                    value={assetTag}
                    onChange={(e) => setAssetTag(e.target.value)}
                    placeholder="Ej. OPM-2506N-01"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-mono font-bold text-slate-800"
                  />
                </div>
                <div className="sm:col-span-1">
                  <label className="font-semibold text-slate-700 block mb-1">Número de Serie:</label>
                  <input
                    type="text"
                    value={serialNumber}
                    onChange={(e) => setSerialNumber(e.target.value)}
                    placeholder="Ej. 8G7H9X3"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-mono text-slate-800"
                  />
                </div>
                <div className="sm:col-span-1">
                  <label className="font-semibold text-slate-700 block mb-1">Equipo / Modelo *:</label>
                  <input
                    type="text"
                    value={equipmentName}
                    onChange={(e) => setEquipmentName(e.target.value)}
                    placeholder="Ej. Dell Latitude 5440"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-medium text-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Sede:</label>
                  <select
                    value={location}
                    onChange={(e) => setLocation(e.target.value as LocationType)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-bold text-sky-800"
                  >
                    <option value="OPM">OPM</option>
                    <option value="OMEX">OMEX</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Departamento:</label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-medium"
                  >
                    <option value="">(Sin especificar)</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Reportó / Usuario:</label>
                  <input
                    type="text"
                    value={reportedBy}
                    onChange={(e) => setReportedBy(e.target.value)}
                    placeholder="Nombre del solicitante"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Técnico Responsable:</label>
                  <input
                    type="text"
                    value={technician}
                    onChange={(e) => setTechnician(e.target.value)}
                    placeholder="Nombre del técnico TI"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Tipo:</label>
                  <select
                    value={serviceType}
                    onChange={(e) => setServiceType(e.target.value as MaintenanceServiceType)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-medium"
                  >
                    <option value="CORRECTIVO">Correctivo</option>
                    <option value="PREVENTIVO">Preventivo</option>
                    <option value="GARANTIA">Garantía</option>
                    <option value="DIAGNOSTICO">Diagnóstico</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Prioridad:</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as MaintenancePriority)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-medium"
                  >
                    <option value="BAJA">Baja</option>
                    <option value="MEDIA">Media</option>
                    <option value="ALTA">Alta</option>
                    <option value="CRITICA">Crítica</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Estado Orden:</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as MaintenanceStatus)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-medium"
                  >
                    <option value="OPEN">Abierta</option>
                    <option value="IN_PROGRESS">En Proceso</option>
                    <option value="COMPLETED">Completada</option>
                    <option value="CANCELLED">Cancelada</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Fecha Ingreso:</label>
                  <input
                    type="date"
                    value={entryDate}
                    onChange={(e) => setEntryDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Fecha Cierre:</label>
                  <input
                    type="date"
                    value={completionDate}
                    onChange={(e) => setCompletionDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-mono tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Falla Reportada / Motivo del Servicio *:
                </label>
                <textarea
                  rows={2}
                  value={issueDescription}
                  onChange={(e) => setIssueDescription(e.target.value)}
                  placeholder="Describe los síntomas reportados o la rutina de mantenimiento preventivo..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Diagnóstico Técnico:</label>
                  <textarea
                    rows={2}
                    value={diagnosis}
                    onChange={(e) => setDiagnosis(e.target.value)}
                    placeholder="Causa raíz identificada..."
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Trabajos Realizados / Solución:</label>
                  <textarea
                    rows={2}
                    value={actionsTaken}
                    onChange={(e) => setActionsTaken(e.target.value)}
                    placeholder="Limpieza interna, cambio de pasta térmica, formateo, reparación..."
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="font-semibold text-slate-700 block mb-1">
                    Refacciones / Piezas Reemplazadas:
                  </label>
                  <input
                    type="text"
                    value={partsReplaced}
                    onChange={(e) => setPartsReplaced(e.target.value)}
                    placeholder="Ej. Batería 68Wh, SSD 512GB NVMe, Teclado..."
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Costo (MXN):</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={cost}
                    onChange={(e) => setCost(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-mono font-bold tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Observaciones:</label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Notas adicionales para la orden..."
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
                {assetId && (
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      Sincronizar Estado en Inventario:
                    </label>
                    <select
                      value={syncAssetStatus}
                      onChange={(e) => setSyncAssetStatus(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-medium"
                    >
                      <option value="">No cambiar estado del activo</option>
                      <option value="MAINTENANCE">Marcar activo en MAINTENANCE (Taller)</option>
                      <option value="AVAILABLE">Regresar activo a AVAILABLE (Stock)</option>
                      <option value="ASSIGNED">Marcar activo como ASSIGNED (Entregado)</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-[#E6E8F0] flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#E6E8F0] font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-xl border border-[#E6E8F0] bg-white hover:bg-slate-50 font-bold text-slate-800 transition disabled:opacity-50 active:scale-[0.98]"
                >
                  {saving ? 'Guardando...' : 'Guardar'}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => saveOrder(true)}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#5B4FE9] hover:bg-[#4B3FD8] text-white font-bold transition disabled:opacity-50 active:scale-[0.98]"
                >
                  <Printer className="w-4 h-4" weight="duotone" />
                  <span>{saving ? 'Procesando...' : 'Guardar e Imprimir'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Formato Imprimible */}
      {printRecord && (
        <MaintenancePrintModal
          record={printRecord}
          onClose={() => setPrintRecord(null)}
        />
      )}
    </div>
  );
};
