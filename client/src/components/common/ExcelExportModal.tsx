import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckSquare,
  Download,
  FileSpreadsheet,
  RotateCcw,
  Square,
  X,
} from 'lucide-react';
import {
  ExcelFieldDef,
  exportToCsv,
  exportToExcelXml,
} from '../../utils/excelExport';
import { formatVND } from '../../utils/storeLogic';

interface ExcelExportModalProps<T> {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  sheetName?: string;
  fileNamePrefix: string;
  data: T[];
  fields: ExcelFieldDef<T>[];
}

export function ExcelExportModal<T>({
  isOpen,
  onClose,
  title,
  sheetName = 'BaoCao',
  fileNamePrefix,
  data,
  fields,
}: ExcelExportModalProps<T>) {
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [fileName, setFileName] = useState('');
  const [format, setFormat] = useState<'xls' | 'csv'>('xls');

  useEffect(() => {
    if (isOpen) {
      const defaults = fields
        .filter((f) => f.defaultSelected !== false)
        .map((f) => f.key);
      setSelectedKeys(defaults.length > 0 ? defaults : fields.map((f) => f.key));
      const today = new Date().toISOString().slice(0, 10);
      setFileName(`${fileNamePrefix}_${today}`);
    }
  }, [isOpen, fields, fileNamePrefix]);

  const activeFields = useMemo(
    () => fields.filter((f) => selectedKeys.includes(f.key)),
    [fields, selectedKeys]
  );

  if (!isOpen) return null;

  const toggleKey = (key: string) => {
    setSelectedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const selectAll = () => setSelectedKeys(fields.map((f) => f.key));
  const clearAll = () => setSelectedKeys([]);
  const resetDefault = () => {
    const defaults = fields
      .filter((f) => f.defaultSelected !== false)
      .map((f) => f.key);
    setSelectedKeys(defaults.length > 0 ? defaults : fields.map((f) => f.key));
  };

  const handleConfirmExport = () => {
    if (activeFields.length === 0) return;
    if (format === 'xls') {
      exportToExcelXml({
        title,
        sheetName,
        fileName,
        data,
        fields: activeFields,
      });
    } else {
      exportToCsv({
        fileName,
        data,
        fields: activeFields,
      });
    }
    onClose();
  };

  const previewRows = data.slice(0, 3);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-[#E5E2DC] rounded-sm shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="bg-[#F2EFE9] border-b border-[#E5E2DC] px-6 py-4 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-sm bg-[#9E1B1E] text-white flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#1A1A18]">
                {title}
              </h2>
              <p className="text-xs text-[#666560] mt-0.5">
                Chọn các trường dữ liệu muốn kết xuất ({data.length} bản ghi theo danh sách hiện tại)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại kết xuất"
            className="p-1.5 text-[#666560] hover:text-[#1A1A18] rounded-sm cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* File Name & Format */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-[#F9F8F6] border border-[#E5E2DC] p-4 rounded-sm">
            <div className="md:col-span-2">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#666560] mb-1">
                Tên tập tin kết xuất
              </label>
              <input
                type="text"
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                className="w-full h-9 px-3 text-xs bg-white border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#666560] mb-1">
                Định dạng tập tin
              </label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as 'xls' | 'csv')}
                className="w-full h-9 px-3 text-xs bg-white border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
              >
                <option value="xls">Excel Bảng tính (.xls)</option>
                <option value="csv">CSV Chuẩn UTF-8 (.csv)</option>
              </select>
            </div>
          </div>

          {/* Field Selection Toolbar */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#1A1A18]">
                  Chọn trường kết xuất
                </span>
                <span className="px-2 py-0.5 text-[11px] font-bold bg-[#FDF2F2] text-[#9E1B1E] border border-[#F5D5D6] rounded-sm tabular-nums">
                  Đã chọn {activeFields.length}/{fields.length} trường
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={selectAll}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold border border-[#E5E2DC] bg-white hover:border-[#1A1A18] rounded-sm cursor-pointer"
                >
                  <CheckSquare className="w-3.5 h-3.5 text-[#9E1B1E]" />
                  <span>Chọn tất cả</span>
                </button>
                <button
                  type="button"
                  onClick={resetDefault}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold border border-[#E5E2DC] bg-white hover:border-[#1A1A18] rounded-sm cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#666560]" />
                  <span>Mặc định</span>
                </button>
                <button
                  type="button"
                  onClick={clearAll}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold border border-[#E5E2DC] bg-white hover:border-[#1A1A18] text-[#666560] rounded-sm cursor-pointer"
                >
                  <Square className="w-3.5 h-3.5" />
                  <span>Bỏ chọn hết</span>
                </button>
              </div>
            </div>

            {/* Checkbox Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
              {fields.map((field) => {
                const checked = selectedKeys.includes(field.key);
                return (
                  <label
                    key={field.key}
                    className={`flex items-center gap-2.5 p-2.5 border rounded-sm text-xs cursor-pointer transition-colors select-none ${
                      checked
                        ? 'bg-[#FDF2F2]/60 border-[#9E1B1E] text-[#1A1A18] font-semibold'
                        : 'bg-white border-[#E5E2DC] text-[#666560] hover:border-[#1A1A18]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleKey(field.key)}
                      className="accent-[#9E1B1E] w-3.5 h-3.5 shrink-0"
                    />
                    <span className="truncate">{field.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Live Preview */}
          {activeFields.length > 0 && previewRows.length > 0 && (
            <div className="space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#666560]">
                Xem trước {previewRows.length} dòng đầu tiên ({activeFields.length} cột)
              </p>
              <div className="overflow-x-auto border border-[#E5E2DC] rounded-sm">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#9E1B1E] text-white text-[11px] uppercase tracking-wider">
                      {activeFields.map((f) => (
                        <th key={f.key} className="py-2 px-3 whitespace-nowrap font-semibold">
                          {f.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E2DC]">
                    {previewRows.map((row, idx) => (
                      <tr key={idx} className="bg-white">
                        {activeFields.map((f) => {
                          const v = f.getValue(row, idx);
                          const display =
                            v === null || v === undefined
                              ? ''
                              : f.type === 'currency' && typeof v === 'number'
                              ? formatVND(v)
                              : String(v);
                          return (
                            <td
                              key={f.key}
                              className="py-2 px-3 max-w-[200px] truncate text-[#1A1A18]"
                            >
                              {display || '—'}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="bg-[#F9F8F6] border-t border-[#E5E2DC] px-6 py-4 flex items-center justify-between gap-4 shrink-0">
          <span className="text-xs text-[#666560]">
            {activeFields.length === 0
              ? 'Vui lòng chọn ít nhất 1 trường để kết xuất.'
              : `Sẵn sàng xuất ${data.length} dòng × ${activeFields.length} cột.`}
          </span>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold border border-[#E5E2DC] bg-white hover:border-[#1A1A18] text-[#1A1A18] rounded-sm cursor-pointer"
            >
              Hủy bỏ
            </button>
            <button
              type="button"
              disabled={activeFields.length === 0 || data.length === 0}
              onClick={handleConfirmExport}
              className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold uppercase tracking-wider bg-[#9E1B1E] hover:bg-[#7A1215] text-white rounded-sm cursor-pointer disabled:opacity-45 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Xác nhận Kết xuất</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

