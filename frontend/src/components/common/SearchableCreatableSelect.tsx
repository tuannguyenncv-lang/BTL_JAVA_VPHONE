import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Loader2, Plus, Search, X } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
  description?: string;
}

interface SearchableCreatableSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  createLabel?: string;
  onCreateOption?: (name: string) => Promise<SelectOption | null> | SelectOption | null;
  disabled?: boolean;
  className?: string;
}

function normalizeText(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export function SearchableCreatableSelect({
  value,
  onChange,
  options,
  placeholder = 'Chọn...',
  searchPlaceholder = 'Tìm kiếm...',
  emptyMessage = 'Không tìm thấy kết quả phù hợp.',
  createLabel = 'Thêm mới',
  onCreateOption,
  disabled = false,
  className = '',
}: SearchableCreatableSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [inlineNewName, setInlineNewName] = useState('');
  const [showInlineInput, setShowInlineInput] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const inlineInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setShowInlineInput(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        setShowInlineInput(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  useEffect(() => {
    if (isOpen) {
      setSearch('');
      setShowInlineInput(false);
      setInlineNewName('');
      setTimeout(() => searchInputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  useEffect(() => {
    if (showInlineInput) {
      setTimeout(() => inlineInputRef.current?.focus(), 20);
    }
  }, [showInlineInput]);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value),
    [options, value],
  );

  const filteredOptions = useMemo(() => {
    const q = normalizeText(search);
    if (!q) return options;
    return options.filter(
      (opt) =>
        normalizeText(opt.label).includes(q) ||
        normalizeText(opt.value).includes(q) ||
        (opt.description && normalizeText(opt.description).includes(q)),
    );
  }, [options, search]);

  const exactMatchExists = useMemo(() => {
    const q = normalizeText(search);
    if (!q) return true;
    return options.some(
      (opt) => normalizeText(opt.label) === q || normalizeText(opt.value) === q,
    );
  }, [options, search]);

  const handleSelect = (val: string) => {
    onChange(val);
    setIsOpen(false);
    setShowInlineInput(false);
  };

  const handleCreate = async (rawName: string) => {
    const clean = rawName.trim();
    if (!clean || !onCreateOption || isCreating) return;
    setIsCreating(true);
    try {
      const created = await onCreateOption(clean);
      if (created) {
        onChange(created.value);
        setIsOpen(false);
        setShowInlineInput(false);
        setInlineNewName('');
        setSearch('');
      }
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        className={`w-full h-10 px-3 text-sm border rounded-sm bg-white flex items-center justify-between gap-2 text-left transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
          isOpen
            ? 'border-[#9E1B1E] ring-1 ring-[#9E1B1E]/20'
            : 'border-[#E5E2DC] hover:border-[#1A1A18]'
        }`}
      >
        <span className={`truncate ${selectedOption || value ? 'text-[#1A1A18]' : 'text-[#9A9891]'}`}>
          {selectedOption ? selectedOption.label : value || placeholder}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-[#666560] shrink-0 transition-transform duration-150 ${
            isOpen ? 'rotate-180 text-[#9E1B1E]' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute left-0 right-0 z-50 mt-1 bg-white border border-[#E5E2DC] rounded-sm shadow-xl overflow-hidden">
          {/* Search Bar */}
          <div className="p-2 border-b border-[#E5E2DC] bg-[#F9F8F6]">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#666560] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && search.trim() && !exactMatchExists && onCreateOption) {
                    e.preventDefault();
                    handleCreate(search);
                  }
                }}
                placeholder={searchPlaceholder}
                className="w-full h-8 pl-8 pr-7 text-xs bg-white border border-[#E5E2DC] rounded-sm text-[#1A1A18] placeholder-[#9A9891] focus:outline-none focus:border-[#9E1B1E]"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[#666560] hover:text-[#1A1A18] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Options List */}
          <div className="max-h-52 overflow-y-auto divide-y divide-[#E5E2DC]/40">
            {filteredOptions.length === 0 ? (
              <div className="px-3 py-4 text-center text-xs text-[#666560]">
                {emptyMessage}
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleSelect(opt.value)}
                    className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#9E1B1E]/5 text-[#9E1B1E] font-semibold'
                        : 'text-[#1A1A18] hover:bg-[#F2EFE9]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate">{opt.label}</p>
                      {opt.description && (
                        <p className="text-[11px] text-[#666560] truncate">{opt.description}</p>
                      )}
                    </div>
                    {isSelected && <Check className="w-3.5 h-3.5 text-[#9E1B1E] shrink-0" />}
                  </button>
                );
              })
            )}
          </div>

          {/* Inline Quick-Add Footer */}
          {onCreateOption && (
            <div className="border-t border-[#E5E2DC] bg-[#F9F8F6] p-2">
              {search.trim() && !exactMatchExists ? (
                <button
                  type="button"
                  disabled={isCreating}
                  onClick={() => handleCreate(search)}
                  className="w-full px-2.5 py-2 text-xs font-semibold text-[#9E1B1E] hover:bg-[#9E1B1E] hover:text-white rounded-sm flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isCreating ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  ) : (
                    <Plus className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span className="truncate">
                    {createLabel} &ldquo;{search.trim()}&rdquo;
                  </span>
                </button>
              ) : showInlineInput ? (
                <div className="flex items-center gap-1.5">
                  <input
                    ref={inlineInputRef}
                    type="text"
                    value={inlineNewName}
                    onChange={(e) => setInlineNewName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleCreate(inlineNewName);
                      }
                    }}
                    placeholder="Nhập tên mới..."
                    className="flex-1 h-8 px-2.5 text-xs bg-white border border-[#E5E2DC] rounded-sm focus:outline-none focus:border-[#9E1B1E]"
                  />
                  <button
                    type="button"
                    disabled={isCreating || !inlineNewName.trim()}
                    onClick={() => handleCreate(inlineNewName)}
                    className="h-8 px-3 text-[11px] font-semibold uppercase tracking-wider bg-[#9E1B1E] hover:bg-[#7A1215] text-white rounded-sm disabled:opacity-50 cursor-pointer shrink-0"
                  >
                    {isCreating ? '...' : 'Thêm'}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowInlineInput(true)}
                  className="w-full px-2.5 py-1.5 text-xs font-semibold text-[#9E1B1E] hover:bg-[#F2EFE9] rounded-sm flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{createLabel} nhanh</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

