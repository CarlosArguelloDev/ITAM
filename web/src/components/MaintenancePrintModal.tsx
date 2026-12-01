import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Printer, X } from '@phosphor-icons/react';
import { MaintenanceRecord } from '../types';
import { getOptibeltCompany } from '../utils/company';

interface MaintenancePrintModalProps {
  record: MaintenanceRecord;
  onClose: () => void;
}

const SERVICE_TYPE_LABELS: Record<string, string> = {
  PREVENTIVO: 'Mantenimiento Preventivo',
  CORRECTIVO: 'Mantenimiento Correctivo / Reparación',
  GARANTIA: 'Trámite de Garantía',
  DIAGNOSTICO: 'Diagnóstico Técnico',
};

const PRIORITY_LABELS: Record<string, string> = {
  BAJA: 'Baja',
  MEDIA: 'Media',
  ALTA: 'Alta',
  CRITICA: 'Crítica',
};

const STATUS_LABELS: Record<string, string> = {
  OPEN: 'Abierta',
  IN_PROGRESS: 'En Proceso',
  COMPLETED: 'Completada',
  CANCELLED: 'Cancelada',
};

export const MaintenancePrintModal: React.FC<MaintenancePrintModalProps> = ({
  record,
  onClose,
}) => {
  useEffect(() => {
    document.body.classList.add('printing-responsiva');
    return () => {
      document.body.classList.remove('printing-responsiva');
    };
  }, []);

  const handlePrint = () => {
    window.print();
  };

  const company = getOptibeltCompany(record.location);

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto print:static print:inset-auto print:bg-white print:p-0 print:block print:overflow-visible">
      <div className="bg-white rounded-2xl shadow-xl border border-[#E6E8F0] w-full max-w-4xl max-h-[94vh] flex flex-col my-auto overflow-hidden print:max-w-none print:max-h-none print:w-full print:border-0 print:shadow-none print:rounded-none print:overflow-visible print:block">
        {/* Barra superior de acciones (oculta al imprimir) */}
        <div className="px-6 py-4 border-b border-[#E6E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 print:hidden">
          <div>
            <h3 className="text-sm font-display font-bold text-slate-900">
              Orden de Mantenimiento y Reparación — {record.folio} ({company.shortName})
            </h3>
            <p className="text-xs text-slate-500">
              Formato oficial {company.legalName} listo para imprimir o guardar en PDF
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-2 bg-[#5B4FE9] hover:bg-[#4B3FD8] text-white text-xs font-bold px-4 py-2 rounded-xl transition active:scale-[0.98]"
            >
              <Printer weight="duotone" className="w-4 h-4" />
              <span>Imprimir / Guardar PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar vista de impresión"
              className="text-slate-400 hover:text-slate-600 p-2 rounded-xl hover:bg-slate-200/70 transition"
            >
              <X weight="bold" className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Contenido Imprimible Tamaño Carta */}
        <div className="p-6 overflow-y-auto flex-1 bg-slate-100/70 print:p-0 print:bg-white print:overflow-visible print:block">
          <div
            id="printable-content"
            className="bg-white max-w-[816px] w-full mx-auto min-h-[1040px] p-10 border border-slate-300 border-t-4 border-t-slate-900 text-slate-900 text-xs flex flex-col justify-between shadow-md print:max-w-none print:min-h-[250mm] print:p-0 print:border-0 print:border-t-4 print:border-t-slate-900 print:shadow-none"
          >
            <div className="space-y-4">
              {/* Membrete Empresarial Oficial */}
              <div className="flex items-start justify-between gap-4 border-b-2 border-slate-900 pb-4 pt-2 print:pt-3">
                <img
                  src="/optibelt-logo.webp"
                  alt="Optibelt"
                  className="h-11 w-auto object-contain"
                />
                <div className="text-right">
                  <div className="font-doc-title text-lg sm:text-xl uppercase text-slate-900 leading-tight">
                    {company.legalName}
                  </div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 mt-0.5">
                    Departamento de Tecnologías de la Información (TI) • {company.plantLabel}
                  </div>
                </div>
              </div>

              {/* Banda Formal de Título */}
              <div className="border-l-4 border-slate-900 bg-slate-50 px-4 py-2.5 flex items-center justify-between gap-4">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
                    Registro Oficial de Soporte Técnico
                  </div>
                  <h1 className="font-doc-title text-2xl uppercase text-slate-900 leading-none mt-0.5">
                    Orden de Mantenimiento y Reparación de TI
                  </h1>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[10px] font-bold uppercase text-slate-500">Folio</div>
                  <div className="font-mono text-sm font-bold text-slate-900">{record.folio}</div>
                </div>
              </div>

              {/* Resumen de Folio / Estado */}
              <div className="grid grid-cols-4 border border-slate-900 text-[11px]">
                <div className="p-2.5 border-r border-slate-900">
                  <div className="text-[10px] uppercase font-bold text-slate-500">Tipo de Servicio</div>
                  <div className="font-bold text-slate-900 mt-0.5">
                    {SERVICE_TYPE_LABELS[record.service_type] || record.service_type}
                  </div>
                </div>
                <div className="p-2.5 border-r border-slate-900">
                  <div className="text-[10px] uppercase font-bold text-slate-500">Prioridad / Estado</div>
                  <div className="font-bold text-slate-900 mt-0.5">
                    {PRIORITY_LABELS[record.priority] || record.priority} •{' '}
                    {STATUS_LABELS[record.status] || record.status}
                  </div>
                </div>
                <div className="p-2.5 border-r border-slate-900">
                  <div className="text-[10px] uppercase font-bold text-slate-500">Fecha Ingreso</div>
                  <div className="font-mono font-bold text-slate-900 mt-0.5 tabular-nums">
                    {record.entry_date || '—'}
                  </div>
                </div>
                <div className="p-2.5">
                  <div className="text-[10px] uppercase font-bold text-slate-500">Fecha Entrega / Cierre</div>
                  <div className="font-mono font-bold text-slate-900 mt-0.5 tabular-nums">
                    {record.completion_date || 'Pendiente'}
                  </div>
                </div>
              </div>

              {/* Datos del Equipo y Datos de Atención */}
              <div className="grid grid-cols-2 gap-4">
                <div className="border border-slate-900">
                  <div className="bg-slate-900 text-white font-doc-title uppercase text-sm tracking-wide px-3 py-1.5">
                    Datos del Equipo
                  </div>
                  <div className="p-3 space-y-1.5 text-[11px]">
                    <div className="flex justify-between gap-2">
                      <span className="font-semibold text-slate-600">Equipo / Modelo:</span>
                      <span className="font-bold text-slate-900 text-right">{record.equipment_name || '—'}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="font-semibold text-slate-600">Asset Tag:</span>
                      <span className="font-mono font-bold text-slate-900">{record.asset_tag || 'Sin tag'}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="font-semibold text-slate-600">Número de Serie:</span>
                      <span className="font-mono font-bold text-slate-900">{record.serial_number || '—'}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="font-semibold text-slate-600">Planta / Área:</span>
                      <span className="font-semibold text-slate-900">
                        {company.siteCode}
                        {record.department ? ` / ${record.department}` : ''}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="border border-slate-900">
                  <div className="bg-slate-900 text-white font-doc-title uppercase text-sm tracking-wide px-3 py-1.5">
                    Datos de Atención
                  </div>
                  <div className="p-3 space-y-1.5 text-[11px]">
                    <div className="flex justify-between gap-2">
                      <span className="font-semibold text-slate-600">Usuario / Solicitante:</span>
                      <span className="font-bold text-slate-900 text-right">{record.reported_by || '—'}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="font-semibold text-slate-600">Técnico Responsable:</span>
                      <span className="font-bold text-slate-900 text-right">{record.technician || '—'}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="font-semibold text-slate-600">Costo Estimado / Real:</span>
                      <span className="font-mono font-bold text-slate-900 tabular-nums">
                        {record.cost > 0 ? `$${record.cost.toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN` : '$0.00 (Interno / N/A)'}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="font-semibold text-slate-600">Registro en Sistema:</span>
                      <span className="font-mono text-slate-700 tabular-nums">
                        {new Date(record.created_at).toLocaleDateString('es-MX')}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Detalle Técnico */}
              <div className="space-y-3">
                <div className="border border-slate-900">
                  <div className="bg-slate-100 border-b border-slate-900 px-3 py-1.5 font-doc-title text-sm uppercase tracking-wide text-slate-900">
                    1. Falla Reportada / Motivo del Servicio
                  </div>
                  <div className="p-3 min-h-[58px] whitespace-pre-wrap text-[11px] leading-relaxed">
                    {record.issue_description || 'Sin descripción registrada.'}
                  </div>
                </div>

                <div className="border border-slate-900">
                  <div className="bg-slate-100 border-b border-slate-900 px-3 py-1.5 font-doc-title text-sm uppercase tracking-wide text-slate-900">
                    2. Diagnóstico Técnico
                  </div>
                  <div className="p-3 min-h-[58px] whitespace-pre-wrap text-[11px] leading-relaxed">
                    {record.diagnosis || ' '}
                  </div>
                </div>

                <div className="border border-slate-900">
                  <div className="bg-slate-100 border-b border-slate-900 px-3 py-1.5 font-doc-title text-sm uppercase tracking-wide text-slate-900">
                    3. Trabajos Realizados / Solución Aplicada
                  </div>
                  <div className="p-3 min-h-[68px] whitespace-pre-wrap text-[11px] leading-relaxed">
                    {record.actions_taken || ' '}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="border border-slate-900">
                    <div className="bg-slate-100 border-b border-slate-900 px-3 py-1.5 font-doc-title text-sm uppercase tracking-wide text-slate-900">
                      4. Refacciones / Piezas Reemplazadas
                    </div>
                    <div className="p-3 min-h-[52px] whitespace-pre-wrap text-[11px] leading-relaxed">
                      {record.parts_replaced || 'Ninguna'}
                    </div>
                  </div>
                  <div className="border border-slate-900">
                    <div className="bg-slate-100 border-b border-slate-900 px-3 py-1.5 font-doc-title text-sm uppercase tracking-wide text-slate-900">
                      5. Observaciones Adicionales
                    </div>
                    <div className="p-3 min-h-[52px] whitespace-pre-wrap text-[11px] leading-relaxed">
                      {record.notes || 'Sin observaciones adicionales.'}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Firmas */}
            <div className="pt-8 mt-6">
              <div className="grid grid-cols-3 gap-6 text-center text-[11px]">
                <div>
                  <div className="h-11 border-b border-slate-900 mb-1.5" />
                  <div className="font-doc-title text-sm uppercase tracking-wide text-slate-900">Técnico de TI</div>
                  <div className="text-[10px] text-slate-600">{record.technician || 'Nombre y Firma'}</div>
                </div>
                <div>
                  <div className="h-11 border-b border-slate-900 mb-1.5" />
                  <div className="font-doc-title text-sm uppercase tracking-wide text-slate-900">Usuario / Solicitante</div>
                  <div className="text-[10px] text-slate-600">{record.reported_by || 'Nombre y Firma'}</div>
                </div>
                <div>
                  <div className="h-11 border-b border-slate-900 mb-1.5" />
                  <div className="font-doc-title text-sm uppercase tracking-wide text-slate-900">Vo. Bo. / Conformidad</div>
                  <div className="text-[10px] text-slate-600">Entrega / Recepción de Equipo</div>
                </div>
              </div>
              <div className="mt-5 text-[10px] text-slate-500 flex items-center justify-between uppercase tracking-wider border-t border-slate-300 pt-2">
                <span className="font-semibold">{company.legalName}</span>
                <span>Soporte Técnico y Mantenimiento TI • {company.siteCode}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
