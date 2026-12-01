import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Printer,
  Upload,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
} from 'lucide-react';
import { ResponsivaPayload } from '../types';
import { api } from '../api';
import { getOptibeltCompany } from '../utils/company';

interface ResponsivaModalProps {
  userId: string;
  initialFormat?: 'ASIGNACION' | 'SWAP';
  onClose: () => void;
  onUploadSuccess?: () => void;
}

interface DeviceRow {
  device: string;
  serialNumber: string;
  condition: string;
  observations: string;
}

export const ResponsivaModal: React.FC<ResponsivaModalProps> = ({
  userId,
  initialFormat = 'ASIGNACION',
  onClose,
  onUploadSuccess,
}) => {
  const [formatType, setFormatType] = useState<'ASIGNACION' | 'SWAP'>(initialFormat);
  const [data, setData] = useState<ResponsivaPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Campos para formato de Asignación (Múltiples Equipos)
  const [deviceRows, setDeviceRows] = useState<DeviceRow[]>([]);
  const [jobTitle, setJobTitle] = useState('');

  // Campos para formato de Cambio (Swap)
  const [oldBrand, setOldBrand] = useState('Dell');
  const [oldModel, setOldModel] = useState('Latitude 5430');
  const [oldSerial, setOldSerial] = useState('');
  const [newBrand, setNewBrand] = useState('Dell');
  const [newModel, setNewModel] = useState('');
  const [newSerial, setNewSerial] = useState('');
  const [prevUser, setPrevUser] = useState('Stock de TI');

  // Estados de subida
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);

  useEffect(() => {
    loadResponsivaData();
  }, [userId]);

  useEffect(() => {
    document.body.classList.add('printing-responsiva');
    return () => {
      document.body.classList.remove('printing-responsiva');
    };
  }, []);

  const loadResponsivaData = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.getResponsivaData(userId);
      setData(res);

      setJobTitle(res.employee.position || res.employee.department || 'Colaborador');

      // Construir tabla inicial de dispositivos asignados
      const rows: DeviceRow[] = [];
      if (res.primary_laptop) {
        rows.push({
          device: `${res.primary_laptop.brand} ${res.primary_laptop.model}`,
          serialNumber: res.primary_laptop.serial_number,
          condition: 'REFURBISHED',
          observations: typeof res.primary_laptop.specs === 'object' && res.primary_laptop.specs?.ram
            ? `${res.primary_laptop.specs.ram}, ${res.primary_laptop.specs.storage || ''}`
            : 'En buen estado operativo',
        });

        // Prefill swap
        setNewBrand(res.primary_laptop.brand);
        setNewModel(res.primary_laptop.model);
        setNewSerial(res.primary_laptop.serial_number);
      }

      res.attached_assets.forEach((ast) => {
        rows.push({
          device: `${ast.brand} ${ast.model} (${ast.category})`,
          serialNumber: ast.serial_number,
          condition: 'REFURBISHED',
          observations: ast.asset_tag,
        });
      });

      setDeviceRows(rows);
    } catch (err: any) {
      setError(err.message || 'Error al obtener datos de la responsiva');
    } finally {
      setLoading(false);
    }
  };

  const handleAddDeviceRow = () => {
    setDeviceRows([
      ...deviceRows,
      { device: 'Dispositivo adicional', serialNumber: '', condition: 'REFURBISHED', observations: '' },
    ]);
  };

  const handleRemoveDeviceRow = (index: number) => {
    setDeviceRows(deviceRows.filter((_, i) => i !== index));
  };

  const handleDeviceChange = (index: number, field: keyof DeviceRow, value: string) => {
    const updated = [...deviceRows];
    updated[index][field] = value;
    setDeviceRows(updated);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    try {
      setUploading(true);
      setError(null);
      const formData = new FormData();
      formData.append('file', file);
      formData.append('user_id', userId);
      if (data?.pending_history_id) {
        formData.append('history_id', data.pending_history_id);
      }

      await api.uploadResponsiva(formData);
      setUploadSuccess(true);
      if (onUploadSuccess) onUploadSuccess();
    } catch (err: any) {
      setError(err.message || 'Error al subir documento firmado');
    } finally {
      setUploading(false);
    }
  };

  const today = new Date();
  const day = today.getDate();
  const monthNames = [
    'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
    'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
  ];
  const month = monthNames[today.getMonth()];
  const year = today.getFullYear();

  const company = getOptibeltCompany(data?.employee.location);

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto print:static print:inset-auto print:bg-white print:p-0 print:block print:overflow-visible">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-4xl max-h-[94vh] flex flex-col my-auto overflow-hidden animate-in fade-in duration-200 print:max-w-none print:max-h-none print:w-full print:border-0 print:shadow-none print:rounded-none print:overflow-visible print:block">
        {/* Header Modal con Selector de Formato */}
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50 print:hidden">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Formato de Responsiva — {company.legalName}
            </h3>
            <p className="text-xs text-slate-500">
              Colaborador: <strong>{data?.employee.full_name}</strong> ({data?.employee.employee_code}) • Sede: <strong>{company.siteCode}</strong>
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Toggle Formato */}
            <div className="flex bg-slate-200/70 p-1 rounded-xl">
              <button
                onClick={() => setFormatType('ASIGNACION')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  formatType === 'ASIGNACION'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Asignación de Equipos
              </button>
              <button
                onClick={() => setFormatType('SWAP')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  formatType === 'SWAP'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Cambio de Laptop (Swap)
              </button>
            </div>

            <button
              onClick={onClose}
              className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-200"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6 bg-slate-100/70 print:p-0 print:bg-white print:overflow-visible print:block">
          {loading && (
            <div className="text-center py-12 text-slate-500 text-sm">
              Cargando datos del colaborador y equipos...
            </div>
          )}

          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {data && (
            <div
              id="printable-content"
              className="bg-white max-w-[816px] w-full mx-auto min-h-[1040px] p-10 sm:p-11 border border-slate-300 border-t-4 border-t-slate-900 rounded-sm font-sans text-slate-900 leading-relaxed shadow-md text-xs sm:text-[13px] flex flex-col justify-between print:max-w-none print:min-h-[250mm] print:p-0 print:border-0 print:border-t-4 print:border-t-slate-900 print:shadow-none print:rounded-none"
            >
              <div>
                {/* Membrete Empresarial Oficial */}
                <div className="flex items-start justify-between gap-4 border-b-2 border-slate-900 pb-4 mb-5 pt-2 print:pt-3">
                  <div className="flex items-center gap-3">
                    <img
                      src="/optibelt-logo.webp"
                      alt="Optibelt"
                      className="h-11 w-auto object-contain"
                    />
                  </div>
                  <div className="text-right">
                    <div className="font-doc-title text-lg sm:text-xl uppercase text-slate-900 leading-tight">
                      {company.legalName}
                    </div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 mt-0.5">
                      Departamento de Tecnologías de la Información (TI) • {company.plantLabel}
                    </div>
                    <div className="text-[11px] text-slate-700 mt-1">
                      San Juan del Río, Qro., a <strong>{day}</strong> de <strong>{month}</strong> de <strong>{year}</strong>
                    </div>
                  </div>
                </div>

                {/* Título Formal del Documento */}
                <div className="border-l-4 border-slate-900 bg-slate-50 px-4 py-2.5 mb-5 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
                      Documento Oficial de Custodia Corporativa
                    </div>
                    <h1 className="font-doc-title text-2xl uppercase text-slate-900 leading-none mt-0.5">
                      {formatType === 'ASIGNACION'
                        ? 'Carta Responsiva de Equipo de Trabajo'
                        : 'Acta de Cambio y Asignación de Laptop (Swap)'}
                    </h1>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[10px] uppercase font-bold text-slate-500">Nómina</div>
                    <div className="font-mono text-xs font-bold text-slate-900">{data.employee.employee_code}</div>
                  </div>
                </div>

                {/* Ficha Corporativa del Colaborador */}
                <div className="grid grid-cols-2 sm:grid-cols-4 border border-slate-800 mb-5 text-[11px]">
                  <div className="p-2.5 border-b sm:border-b-0 border-r border-slate-800">
                    <span className="text-[10px] font-bold uppercase tracking-wide text-slate-500 block">Colaborador</span>
                    <span className="font-bold text-slate-900">{data.employee.full_name}</span>
                  </div>
                  <div className="p-2.5 border-b sm:border-b-0 sm:border-r border-slate-800">
                    <span className="text-[10px] font-bold uppercase tracking-wide text-slate-500 block">Departamento</span>
                    <span className="font-semibold text-slate-900">{data.employee.department || 'General'}</span>
                  </div>
                  <div className="p-2.5 border-r border-slate-800">
                    <span className="text-[10px] font-bold uppercase tracking-wide text-slate-500 block">Sede / Planta</span>
                    <span className="font-bold text-slate-900">{company.siteCode} ({company.shortName})</span>
                  </div>
                  <div className="p-2.5">
                    <span className="text-[10px] font-bold uppercase tracking-wide text-slate-500 block">Correo Corporativo</span>
                    <span className="font-mono text-[10px] text-slate-700 break-all">{data.employee.email || '—'}</span>
                  </div>
                </div>

                {/* ============================================================== */}
                {/* FORMATO 1: RESPONSIVA DEL EQUIPO DE TRABAJO (ASIGNACIÓN)       */}
                {/* ============================================================== */}
                {formatType === 'ASIGNACION' ? (
                  <>
                    <p className="text-justify text-xs sm:text-[13px] text-slate-800">
                      Por medio de la presente confirmo la recepción del siguiente equipo de trabajo, reconociendo que en todo momento el mismo siempre formará parte del activo propiedad de <strong>{company.legalName}</strong>.
                    </p>

                    {/* Tabla de Equipos Asignados */}
                    <div className="my-5 overflow-x-auto print:overflow-visible">
                      <table className="w-full text-left border-collapse border border-slate-900 text-xs font-sans">
                        <thead>
                          <tr className="bg-slate-900 text-white font-doc-title uppercase text-sm tracking-wide">
                            <th className="border border-slate-900 p-2">Equipo / Device</th>
                            <th className="border border-slate-900 p-2">Número de Serie</th>
                            <th className="border border-slate-900 p-2">Condición</th>
                            <th className="border border-slate-900 p-2">Observaciones / Tag</th>
                            <th className="border border-slate-900 p-1 text-center print:hidden w-10"></th>
                          </tr>
                        </thead>
                        <tbody>
                          {deviceRows.map((row, idx) => (
                            <tr key={idx} className="border-b border-slate-800 even:bg-slate-50/70">
                              <td className="border border-slate-800 p-2 font-medium">
                                <input
                                  type="text"
                                  value={row.device}
                                  onChange={(e) => handleDeviceChange(idx, 'device', e.target.value)}
                                  className="w-full bg-transparent border-0 focus:ring-1 focus:ring-[#5B4FE9] rounded p-1 font-sans text-xs print:hidden"
                                />
                                <span className="hidden print:inline font-sans text-xs font-semibold">{row.device}</span>
                              </td>
                              <td className="border border-slate-800 p-2 font-mono">
                                <input
                                  type="text"
                                  value={row.serialNumber}
                                  onChange={(e) => handleDeviceChange(idx, 'serialNumber', e.target.value)}
                                  className="w-full bg-transparent border-0 focus:ring-1 focus:ring-[#5B4FE9] rounded p-1 font-mono text-xs print:hidden"
                                />
                                <span className="hidden print:inline font-mono text-xs">{row.serialNumber}</span>
                              </td>
                              <td className="border border-slate-800 p-2 uppercase">
                                <input
                                  type="text"
                                  value={row.condition}
                                  onChange={(e) => handleDeviceChange(idx, 'condition', e.target.value)}
                                  className="w-full bg-transparent border-0 focus:ring-1 focus:ring-[#5B4FE9] rounded p-1 font-sans text-xs font-semibold print:hidden"
                                />
                                <span className="hidden print:inline font-sans text-xs font-semibold uppercase">{row.condition}</span>
                              </td>
                              <td className="border border-slate-800 p-2 text-slate-600">
                                <input
                                  type="text"
                                  value={row.observations}
                                  onChange={(e) => handleDeviceChange(idx, 'observations', e.target.value)}
                                  placeholder="Notas opcionales"
                                  className="w-full bg-transparent border-0 focus:ring-1 focus:ring-[#5B4FE9] rounded p-1 font-sans text-xs print:hidden"
                                />
                                <span className="hidden print:inline font-sans text-xs text-slate-700">{row.observations}</span>
                              </td>
                              <td className="border border-slate-800 p-1 text-center print:hidden">
                                <button
                                  onClick={() => handleRemoveDeviceRow(idx)}
                                  className="text-slate-400 hover:text-red-600 p-1"
                                  title="Eliminar fila"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>

                      <div className="mt-2 text-right print:hidden">
                        <button
                          onClick={handleAddDeviceRow}
                          className="inline-flex items-center gap-1 text-xs text-[#5B4FE9] hover:text-[#4B3FD8] font-sans font-semibold"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Agregar otro dispositivo / accesorio</span>
                        </button>
                      </div>
                    </div>

                    <div className="border border-slate-300 bg-slate-50/70 p-4 rounded-sm mt-4">
                      <div className="font-doc-title text-sm uppercase tracking-wider text-slate-900 mb-1.5">
                        Cláusula de Responsabilidad y Resguardo
                      </div>
                      <p className="text-justify text-xs sm:text-[13px] text-slate-800">
                        Comprometiéndome a cuidarlo y a utilizarlo únicamente para las tareas relacionadas con mi puesto como{' '}
                        <input
                          type="text"
                          value={jobTitle}
                          onChange={(e) => setJobTitle(e.target.value)}
                          placeholder="Puesto del colaborador"
                          className="border-b border-slate-900 px-1 font-bold text-center focus:outline-none font-sans text-xs sm:text-[13px] inline-block bg-transparent print:hidden"
                        />
                        <span className="hidden print:inline border-b border-slate-900 px-1 font-bold font-sans text-xs sm:text-[13px]">
                          {jobTitle || 'Colaborador'}
                        </span>
                        . En caso contrario, si esto resulta en algún daño al equipo por negligencia o mal uso, acepto cubrir la reparación de la avería, así como reemplazar el equipo en caso de pérdida o extravío. Esta carta responsiva servirá como aceptación de dicha responsabilidad, ya sea de forma directa o mediante deducción salarial en caso de separación del trabajo.
                      </p>
                    </div>
                  </>
                ) : (
                  /* ============================================================== */
                  /* FORMATO 2: CAMBIO Y ASIGNACIÓN DE LAPTOP (SWAP)                */
                  /* ============================================================== */
                  <>
                    <p className="text-justify text-xs sm:text-[13px] leading-relaxed text-slate-800">
                      Por medio de la presente, yo, <strong>{data.employee.full_name}</strong> en calidad de{' '}
                      <input
                        type="text"
                        value={jobTitle}
                        onChange={(e) => setJobTitle(e.target.value)}
                        placeholder="Puesto / Departamento"
                        className="border-b border-slate-900 px-1 font-semibold text-center focus:outline-none font-sans text-xs sm:text-[13px] inline-block print:hidden"
                      />
                      <span className="hidden print:inline border-b border-slate-900 px-1 font-semibold font-sans text-xs sm:text-[13px]">
                        {jobTitle || 'Colaborador'}
                      </span>
                      , entrego formalmente el equipo de marca{' '}
                      <input
                        type="text"
                        value={oldBrand}
                        onChange={(e) => setOldBrand(e.target.value)}
                        className="border-b border-slate-900 px-1 font-semibold text-center focus:outline-none font-sans text-xs sm:text-[13px] inline-block w-24 print:hidden"
                      />
                      <span className="hidden print:inline border-b border-slate-900 px-1 font-semibold font-sans text-xs sm:text-[13px]">
                        {oldBrand}
                      </span>
                      , modelo{' '}
                      <input
                        type="text"
                        value={oldModel}
                        onChange={(e) => setOldModel(e.target.value)}
                        className="border-b border-slate-900 px-1 font-semibold text-center focus:outline-none font-sans text-xs sm:text-[13px] inline-block w-32 print:hidden"
                      />
                      <span className="hidden print:inline border-b border-slate-900 px-1 font-semibold font-sans text-xs sm:text-[13px]">
                        {oldModel}
                      </span>
                      , con el número de serie{' '}
                      <input
                        type="text"
                        value={oldSerial}
                        onChange={(e) => setOldSerial(e.target.value)}
                        placeholder="Serie del equipo anterior"
                        className="border-b border-slate-900 px-1 font-mono font-semibold text-center focus:outline-none text-xs sm:text-[13px] inline-block w-36 print:hidden"
                      />
                      <span className="hidden print:inline border-b border-slate-900 px-1 font-mono font-semibold text-xs sm:text-[13px]">
                        {oldSerial || 'N/A'}
                      </span>
                      , el cual ha sido propiedad de <strong>{company.legalName}</strong> y se entrega para su resguardo e inventario.
                    </p>

                    <p className="text-justify text-xs sm:text-[13px] mt-4 font-semibold text-slate-900">
                      En correspondencia con este acto de entrega, recibo en asignación el siguiente equipo:
                    </p>

                    {/* Campos del nuevo equipo recibido */}
                    <div className="border border-slate-900 font-sans text-xs my-5 overflow-hidden">
                      <div className="bg-slate-900 text-white font-doc-title uppercase text-sm tracking-wide px-4 py-1.5">
                        Especificaciones del Equipo Asignado
                      </div>
                      <div className="p-4 space-y-2.5 bg-slate-50/70">
                        <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-1.5">
                          <span className="font-bold text-slate-700">Marca:</span>
                          <input
                            type="text"
                            value={newBrand}
                            onChange={(e) => setNewBrand(e.target.value)}
                            className="bg-white border border-slate-300 rounded px-2 py-1 font-semibold text-right print:hidden"
                          />
                          <span className="hidden print:inline font-semibold text-slate-900">{newBrand}</span>
                        </div>
                        <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-1.5">
                          <span className="font-bold text-slate-700">Modelo:</span>
                          <input
                            type="text"
                            value={newModel}
                            onChange={(e) => setNewModel(e.target.value)}
                            className="bg-white border border-slate-300 rounded px-2 py-1 font-semibold text-right print:hidden"
                          />
                          <span className="hidden print:inline font-semibold text-slate-900">{newModel}</span>
                        </div>
                        <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-1.5">
                          <span className="font-bold text-slate-700">Número de serie:</span>
                          <input
                            type="text"
                            value={newSerial}
                            onChange={(e) => setNewSerial(e.target.value)}
                            className="bg-white border border-slate-300 rounded px-2 py-1 font-mono font-semibold text-right print:hidden"
                          />
                          <span className="hidden print:inline font-mono font-semibold text-slate-900">{newSerial}</span>
                        </div>
                        <div className="flex items-center justify-between gap-4">
                          <span className="font-bold text-slate-700">Procedencia / Previo Usuario:</span>
                          <input
                            type="text"
                            value={prevUser}
                            onChange={(e) => setPrevUser(e.target.value)}
                            placeholder="Ej. Stock de IT o Nombre previo"
                            className="bg-white border border-slate-300 rounded px-2 py-1 text-right print:hidden"
                          />
                          <span className="hidden print:inline text-slate-900">{prevUser}</span>
                        </div>
                      </div>
                    </div>

                    <p className="text-justify text-xs sm:text-[13px] mt-4 text-slate-700">
                      Este intercambio se realiza conforme a las políticas internas de activos tecnológicos de <strong>{company.legalName}</strong>, asumiendo el colaborador el resguardo y buen uso del equipo recibido.
                    </p>
                  </>
                )}
              </div>

              {/* Bloque inferior de firmas anclado al pie de la hoja */}
              <div className="pt-14 pb-2">
                {formatType === 'ASIGNACION' ? (
                  <div className="grid grid-cols-2 gap-12 font-sans text-center">
                    <div>
                      <div className="border-b border-slate-900 mb-2 h-10"></div>
                      <p className="font-doc-title text-sm uppercase tracking-wide text-slate-900">
                        Entrega • Departamento de TI
                      </p>
                      <p className="text-[11px] text-slate-500">{company.shortName}</p>
                    </div>
                    <div>
                      <div className="border-b border-slate-900 mb-2 h-10"></div>
                      <p className="font-doc-title text-sm uppercase tracking-wide text-slate-900">
                        {data.employee.full_name}
                      </p>
                      <p className="text-[11px] text-slate-500">Recibe de Conformidad (Nombre y Firma)</p>
                      <p className="text-[10px] font-mono text-slate-500">Nómina: {data.employee.employee_code}</p>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-12 font-sans text-center">
                    <div>
                      <div className="border-b border-slate-900 mb-2 h-10"></div>
                      <p className="font-doc-title text-sm uppercase tracking-wide text-slate-900">
                        Responsable de TI
                      </p>
                      <p className="text-[11px] text-slate-500">{company.shortName} • Nombre y Firma</p>
                    </div>
                    <div>
                      <div className="border-b border-slate-900 mb-2 h-10"></div>
                      <p className="font-doc-title text-sm uppercase tracking-wide text-slate-900">
                        {data.employee.full_name}
                      </p>
                      <p className="text-[11px] text-slate-500">Colaborador Solicitante (Nombre y Firma)</p>
                      <p className="text-[10px] font-mono text-slate-500">Nómina: {data.employee.employee_code}</p>
                    </div>
                  </div>
                )}

                <div className="mt-8 pt-3 border-t border-slate-300 flex items-center justify-between text-[10px] font-sans text-slate-500 uppercase tracking-wider">
                  <span className="font-semibold">{company.legalName}</span>
                  <span>Control de Activos de TI • {company.siteCode}</span>
                </div>
              </div>
            </div>
          )}

          {/* Sección de Carga de Archivo Firmado */}
          <div className="mt-6 border-t border-slate-200 pt-5 print:hidden">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide mb-2 flex items-center gap-2">
              <Upload className="w-4 h-4 text-[#5B4FE9]" />
              <span>Adjuntar Carta Firmada (PDF o Imagen Escaneada)</span>
            </h4>

            {uploadSuccess ? (
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  <div>
                    <span className="font-bold block">Documento firmado guardado correctamente.</span>
                    <span>El estatus se ha actualizado a SIGNED.</span>
                  </div>
                </div>
                <button
                  onClick={() => setUploadSuccess(false)}
                  className="text-xs text-emerald-700 font-semibold underline"
                >
                  Subir otro
                </button>
              </div>
            ) : (
              <form onSubmit={handleUpload} className="flex flex-col sm:flex-row items-center gap-3">
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  className="text-xs text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200 cursor-pointer w-full sm:w-auto"
                />
                <button
                  type="submit"
                  disabled={!file || uploading}
                  className="w-full sm:w-auto bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-4 py-2.5 rounded-lg disabled:opacity-50 flex items-center justify-center gap-2 shadow-sm"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploading ? 'Guardando...' : 'Subir Documento Firmado'}</span>
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-slate-200 flex items-center justify-between bg-slate-50 print:hidden">
          <span className="text-xs text-slate-500">
            Formato oficial: <strong>{formatType === 'ASIGNACION' ? 'Responsiva de Asignación' : 'Cambio y Asignación de Laptop'}</strong> ({company.shortName})
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              disabled={!data}
              className="flex items-center gap-2 bg-[#5B4FE9] hover:bg-[#4B3FD8] text-white text-xs font-bold px-4 py-2 rounded-xl shadow-sm transition"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimir Formato</span>
            </button>
            <button
              onClick={onClose}
              className="bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold px-4 py-2 rounded-xl"
            >
              Cerrar
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
