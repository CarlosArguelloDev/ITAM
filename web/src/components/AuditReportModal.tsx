import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Printer, CheckCircle2, AlertTriangle, XCircle, FileText } from 'lucide-react';
import { AuditCampaign } from '../types';
import { getOptibeltCompany } from '../utils/company';

interface AuditReportModalProps {
  campaign: AuditCampaign;
  onClose: () => void;
}

export const AuditReportModal: React.FC<AuditReportModalProps> = ({ campaign, onClose }) => {
  useEffect(() => {
    document.body.classList.add('printing-responsiva');
    return () => {
      document.body.classList.remove('printing-responsiva');
    };
  }, []);

  const handlePrint = () => {
    window.print();
  };

  const matches = (campaign.scans || []).filter((s) => s.discrepancy_type === 'MATCH');
  const discrepancies = (campaign.scans || []).filter(
    (s) => s.discrepancy_type !== 'MATCH' && s.discrepancy_type !== 'MISSING'
  );
  const missing = (campaign.scans || []).filter((s) => s.discrepancy_type === 'MISSING');
  const company = getOptibeltCompany(campaign.target_location || campaign.target_name);

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto print:static print:inset-auto print:bg-white print:p-0 print:block print:overflow-visible">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl overflow-hidden my-auto flex flex-col max-h-[92vh] print:max-w-none print:max-h-none print:w-full print:border-0 print:shadow-none print:rounded-none print:overflow-visible print:block">
        {/* Header Toolbar (no imprimible) */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50 print:hidden shrink-0">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#5B4FE9]" />
            <h3 className="text-sm font-bold text-slate-900">
              Acta de Auditoría de Hardware — {company.shortName}
            </h3>
            <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-slate-200 text-slate-700">
              {campaign.id}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 bg-[#5B4FE9] hover:bg-[#4B3FD8] text-white text-xs font-bold px-3.5 py-2 rounded-xl shadow-sm transition"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimir Acta</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Document Body (Imprimible) */}
        <div className="p-6 overflow-y-auto flex-1 bg-slate-100/70 print:p-0 print:bg-white print:overflow-visible print:block">
          <div className="bg-white max-w-[816px] w-full mx-auto min-h-[1040px] p-10 border border-slate-300 border-t-4 border-t-slate-900 space-y-5 text-slate-800 text-xs flex flex-col justify-between shadow-md print:max-w-none print:min-h-[250mm] print:p-0 print:border-0 print:border-t-4 print:border-t-slate-900 print:shadow-none">
            <div className="space-y-5">
              {/* Encabezado Corporativo */}
              <div className="border-b-2 border-slate-900 pb-4 pt-2 print:pt-3 flex items-start justify-between gap-4">
                <img
                  src="/optibelt-logo.webp"
                  alt="Optibelt"
                  className="h-11 w-auto object-contain"
                />
                <div className="text-right">
                  <div className="font-doc-title text-lg sm:text-xl text-slate-900 uppercase leading-tight">
                    {company.legalName}
                  </div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 mt-0.5">
                    Departamento de Tecnologías de la Información (TI) • {company.plantLabel}
                  </p>
                </div>
              </div>

              {/* Banda Formal del Acta */}
              <div className="border-l-4 border-slate-900 bg-slate-50 px-4 py-2.5 flex items-center justify-between gap-4">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 block">
                    Control y Conciliación de Activos
                  </span>
                  <h1 className="font-doc-title text-2xl uppercase text-slate-900 leading-none mt-0.5">
                    Acta Oficial de Auditoría Física de Hardware
                  </h1>
                </div>
                <div className="text-right shrink-0">
                  <span className="font-mono text-sm font-bold text-slate-900 block">{campaign.id}</span>
                  <span
                    className={`inline-block text-[10px] font-bold uppercase mt-1 px-2 py-0.5 rounded border ${
                      campaign.status === 'CLOSED'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-amber-50 text-amber-800 border-amber-200'
                    }`}
                  >
                    {campaign.status === 'CLOSED' ? 'AUDITORÍA CONCLUIDA' : 'EN PROCESO'}
                  </span>
                </div>
              </div>

              {/* Ficha de la Auditoría */}
              <div className="grid grid-cols-2 sm:grid-cols-4 border border-slate-900 text-[11px]">
                <div className="p-2.5 border-b sm:border-b-0 border-r border-slate-900">
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">Objetivo Auditado</span>
                  <span className="font-bold text-slate-900">{campaign.target_name || campaign.name}</span>
                </div>
                <div className="p-2.5 border-b sm:border-b-0 sm:border-r border-slate-900">
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">Tipo / Sede</span>
                  <span className="font-semibold text-slate-900">
                    {campaign.target_type === 'USER' ? 'Colaborador' : 'Sede'} • {company.siteCode}
                  </span>
                </div>
                <div className="p-2.5 border-r border-slate-900">
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">Fecha Inicio</span>
                  <span className="font-mono text-slate-700 tabular-nums">
                    {new Date(campaign.created_at).toLocaleString('es-MX')}
                  </span>
                </div>
                <div className="p-2.5">
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">Fecha Conclusión</span>
                  <span className="font-mono text-slate-700 tabular-nums">
                    {campaign.closed_at ? new Date(campaign.closed_at).toLocaleString('es-MX') : 'En proceso'}
                  </span>
                </div>
              </div>

              {/* Resumen Numérico de Resultados */}
              <div className="grid grid-cols-4 gap-3">
                <div className="p-3 border border-slate-800 bg-white">
                  <span className="text-[10px] text-slate-500 font-bold uppercase block">Esperados</span>
                  <span className="font-doc-title text-2xl text-slate-900 tabular-nums">{campaign.total_expected || 0}</span>
                </div>
                <div className="p-3 border border-emerald-700 bg-emerald-50/40">
                  <span className="text-[10px] text-emerald-800 font-bold uppercase block">Verificados (OK)</span>
                  <span className="font-doc-title text-2xl text-emerald-800 tabular-nums">{campaign.total_matches || matches.length}</span>
                </div>
                <div className="p-3 border border-amber-700 bg-amber-50/40">
                  <span className="text-[10px] text-amber-800 font-bold uppercase block">Discrepancias</span>
                  <span className="font-doc-title text-2xl text-amber-800 tabular-nums">{campaign.discrepancies_count || discrepancies.length}</span>
                </div>
                <div className="p-3 border border-red-700 bg-red-50/40">
                  <span className="text-[10px] text-red-800 font-bold uppercase block">Faltantes</span>
                  <span className="font-doc-title text-2xl text-red-800 tabular-nums">{campaign.total_missing || missing.length}</span>
                </div>
              </div>

              {/* Tabla de Activos Auditados */}
              <div className="space-y-2">
                <h4 className="font-doc-title text-base text-slate-900 uppercase tracking-wide">
                  Detalle de Equipos Auditados
                </h4>
                <table className="w-full text-left border-collapse border border-slate-900">
                  <thead className="bg-slate-900 text-white font-doc-title text-xs uppercase tracking-wider">
                    <tr>
                      <th className="py-2 px-3 border border-slate-900">Asset Tag</th>
                      <th className="py-2 px-3 border border-slate-900">Equipo / Modelo</th>
                      <th className="py-2 px-3 border border-slate-900">ID Registro</th>
                      <th className="py-2 px-3 border border-slate-900">Resultado</th>
                      <th className="py-2 px-3 border border-slate-900">Observaciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-[11px]">
                    {(campaign.scans || []).map((sc) => {
                      let badge = 'bg-slate-100 text-slate-700';
                      let icon = null;
                      if (sc.discrepancy_type === 'MATCH') {
                        badge = 'bg-emerald-100 text-emerald-800';
                        icon = <CheckCircle2 className="w-3 h-3 text-emerald-600 inline mr-1" />;
                      } else if (sc.discrepancy_type === 'MISSING') {
                        badge = 'bg-red-100 text-red-800';
                        icon = <XCircle className="w-3 h-3 text-red-600 inline mr-1" />;
                      } else {
                        badge = 'bg-amber-100 text-amber-800';
                        icon = <AlertTriangle className="w-3 h-3 text-amber-600 inline mr-1" />;
                      }

                      return (
                        <tr key={sc.id} className="even:bg-slate-50/70">
                          <td className="py-2 px-3 border border-slate-800 font-mono font-bold text-slate-900">{sc.asset_tag}</td>
                          <td className="py-2 px-3 border border-slate-800">{sc.asset_brand} {sc.asset_model}</td>
                          <td className="py-2 px-3 border border-slate-800 font-mono text-slate-600">{sc.id ? sc.asset_id : '-'}</td>
                          <td className="py-2 px-3 border border-slate-800">
                            <span className={`inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded ${badge}`}>
                              {icon}
                              {sc.discrepancy_type}
                            </span>
                          </td>
                          <td className="py-2 px-3 border border-slate-800 text-slate-600">{sc.notes || '-'}</td>
                        </tr>
                      );
                    })}
                    {(!campaign.scans || campaign.scans.length === 0) && (
                      <tr>
                        <td colSpan={5} className="py-6 text-center text-slate-400 italic">
                          No hay registros de escaneo en esta sesión.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Notas Generales */}
              {campaign.notes && (
                <div className="p-3 bg-slate-50 border border-slate-800">
                  <span className="font-doc-title text-xs uppercase tracking-wide text-slate-700 block mb-1">
                    Notas de la Auditoría
                  </span>
                  <p className="text-slate-700">{campaign.notes}</p>
                </div>
              )}
            </div>

            {/* Firmas de Conformidad */}
            <div className="pt-10 mt-6">
              <div className="grid grid-cols-2 gap-12 text-center text-xs">
                <div>
                  <div className="h-11 border-b border-slate-900 mb-1.5" />
                  <div className="font-doc-title text-sm uppercase tracking-wide text-slate-900">
                    Auditor de TI / Sistemas
                  </div>
                  <p className="text-[10px] text-slate-500">{company.shortName} • Nombre, Firma y Fecha</p>
                </div>
                <div>
                  <div className="h-11 border-b border-slate-900 mb-1.5" />
                  <div className="font-doc-title text-sm uppercase tracking-wide text-slate-900">
                    {campaign.target_type === 'USER' ? 'Colaborador Auditado' : 'Responsable de Sede'}
                  </div>
                  <p className="text-[10px] text-slate-500">{campaign.target_name || 'Nombre, Firma y Fecha'}</p>
                </div>
              </div>
              <div className="mt-6 text-[10px] text-slate-500 flex items-center justify-between uppercase tracking-wider border-t border-slate-300 pt-2">
                <span className="font-semibold">{company.legalName}</span>
                <span>Auditoría Física de Activos TI • {company.siteCode}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
