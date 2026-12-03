import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  FolderPlus,
  Crop,
  Upload,
  Search,
  ArrowLeft,
  Folder,
  FileImage,
  FileText,
  MoreVertical,
  FolderOpen,
  Pencil,
  Download,
  Scissors,
  Trash2,
  CheckSquare,
  Square,
  Check,
  Copy,
  FolderInput,
  Info,
  Loader2,
} from 'lucide-react';
import { MediaBreadcrumb, MediaFile, MediaFolder } from '../../types';
import {
  apiMediaList,
  apiMediaCreateFolder,
  apiMediaRename,
  apiMediaMove,
  apiMediaUpload,
  apiMediaDelete,
} from '../../services/api';
import { ImageCropperModal } from './ImageCropperModal';

interface FileManagerDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectFile?: (file: MediaFile) => void;
  title?: string;
}

type ContextTarget =
  | { kind: 'file'; item: MediaFile }
  | { kind: 'folder'; item: MediaFolder };

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const FileManagerDrawer: React.FC<FileManagerDrawerProps> = ({
  isOpen,
  onClose,
  onSelectFile,
  title = 'Quản lý file',
}) => {
  const [currentFolderId, setCurrentFolderId] = useState<string>('');
  const [searchInput, setSearchInput] = useState('');
  const [submittedSearch, setSubmittedSearch] = useState('');
  const [folders, setFolders] = useState<MediaFolder[]>([]);
  const [files, setFiles] = useState<MediaFile[]>([]);
  const [breadcrumbs, setBreadcrumbs] = useState<MediaBreadcrumb[]>([]);
  const [allFolders, setAllFolders] = useState<MediaFolder[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Selection state
  const [multiMode, setMultiMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<{ type: 'folder' | 'file'; id: string }[]>([]);
  const [activeFile, setActiveFile] = useState<MediaFile | null>(null);

  // Sub-modals
  const [createFolderOpen, setCreateFolderOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [renameTarget, setRenameTarget] = useState<ContextTarget | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [moveTargets, setMoveTargets] = useState<{ type: 'folder' | 'file'; id: string }[] | null>(null);
  const [moveDestId, setMoveDestId] = useState<string>('');
  const [previewFile, setPreviewFile] = useState<MediaFile | null>(null);
  const [infoFile, setInfoFile] = useState<MediaFile | null>(null);

  // Cropper state
  const [cropFile, setCropFile] = useState<File | null>(null);
  const [cropUrl, setCropUrl] = useState<string | null>(null);
  const [replaceFileId, setReplaceFileId] = useState<string | undefined>(undefined);
  const [cropOpen, setCropOpen] = useState(false);

  // Context Menu
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    target: ContextTarget;
  } | null>(null);

  const directInputRef = useRef<HTMLInputElement | null>(null);
  const cropInputRef = useRef<HTMLInputElement | null>(null);

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 2600);
  };

  const fetchMedia = useCallback(async () => {
    if (!isOpen) return;
    setIsLoading(true);
    const res = await apiMediaList({
      folderId: submittedSearch ? '' : currentFolderId,
      q: submittedSearch,
    });
    setIsLoading(false);
    if (res.success && res.data) {
      setFolders(res.data.folders);
      setFiles(res.data.files);
      setBreadcrumbs(res.data.breadcrumbs);
      setAllFolders(res.data.allFolders);
      setTotalCount(res.data.totalCount);
    } else if (res.error) {
      showNotice(res.error);
    }
  }, [isOpen, currentFolderId, submittedSearch]);

  useEffect(() => {
    fetchMedia();
  }, [fetchMedia]);

  useEffect(() => {
    const closeMenu = () => setContextMenu(null);
    window.addEventListener('click', closeMenu);
    return () => window.removeEventListener('click', closeMenu);
  }, []);

  if (!isOpen) return null;

  const isSelected = (type: 'folder' | 'file', id: string) =>
    selectedIds.some((s) => s.type === type && s.id === id);

  const toggleSelectItem = (type: 'folder' | 'file', id: string) => {
    setSelectedIds((prev) =>
      prev.some((s) => s.type === type && s.id === id)
        ? prev.filter((s) => !(s.type === type && s.id === id))
        : [...prev, { type, id }]
    );
  };

  const handleGoBack = () => {
    if (submittedSearch) {
      setSearchInput('');
      setSubmittedSearch('');
      return;
    }
    if (breadcrumbs.length <= 1) {
      setCurrentFolderId('');
    } else {
      setCurrentFolderId(breadcrumbs[breadcrumbs.length - 2].id);
    }
  };

  const handleDirectUpload = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setIsUploading(true);
    try {
      const res = await apiMediaUpload(Array.from(fileList), {
        folderId: currentFolderId || null,
      });
      if (res.success && res.files && res.files.length > 0) {
        await fetchMedia();
        setActiveFile(res.files[0]);
        showNotice(`Đã tải lên ${res.files.length} tệp thành công. Bạn có thể chọn tệp để sử dụng.`);
      } else {
        showNotice(res.error || 'Tải tệp thất bại.');
      }
    } finally {
      setIsUploading(false);
    }
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    const res = await apiMediaCreateFolder(newFolderName.trim(), currentFolderId || null);
    if (res.success) {
      setNewFolderName('');
      setCreateFolderOpen(false);
      showNotice('Đã tạo thư mục mới.');
      fetchMedia();
    } else {
      showNotice(res.error || 'Không thể tạo thư mục.');
    }
  };

  const handleRenameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameTarget || !renameValue.trim()) return;
    const res = await apiMediaRename(renameTarget.kind, renameTarget.item.id, renameValue.trim());
    if (res.success) {
      setRenameTarget(null);
      showNotice('Đã đổi tên thành công.');
      fetchMedia();
    } else {
      showNotice(res.error || 'Đổi tên thất bại.');
    }
  };

  const handleMoveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!moveTargets) return;
    const res = await apiMediaMove(moveTargets, moveDestId || null);
    if (res.success) {
      setMoveTargets(null);
      setSelectedIds([]);
      showNotice('Đã di chuyển sang thư mục mới.');
      fetchMedia();
    } else {
      showNotice(res.error || 'Không thể di chuyển.');
    }
  };

  const handleDeleteItems = async (items: { type: 'folder' | 'file'; id: string }[], label?: string) => {
    const ok = confirm(label || `Bạn có chắc muốn xóa ${items.length} mục đã chọn?`);
    if (!ok) return;
    const res = await apiMediaDelete(items);
    if (res.success) {
      setSelectedIds([]);
      if (activeFile && items.some((i) => i.type === 'file' && i.id === activeFile.id)) {
        setActiveFile(null);
      }
      showNotice('Đã xóa thành công.');
      fetchMedia();
    } else {
      showNotice(res.error || 'Xóa thất bại.');
    }
  };

  const openContextMenu = (e: React.MouseEvent, target: ContextTarget) => {
    e.preventDefault();
    e.stopPropagation();
    const menuW = 210;
    const menuH = target.kind === 'file' ? 330 : 160;
    const x = Math.min(e.clientX, window.innerWidth - menuW - 12);
    const y = Math.min(e.clientY, window.innerHeight - menuH - 12);
    setContextMenu({ x, y, target });
  };

  const handleDownloadFile = (file: MediaFile) => {
    const link = document.createElement('a');
    link.href = file.url;
    link.download = `${file.name}.${file.ext.toLowerCase()}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleCopyUrl = (file: MediaFile) => {
    const fullUrl = `${window.location.origin}${file.url}`;
    navigator.clipboard.writeText(fullUrl);
    showNotice('Đã sao chép đường dẫn tệp.');
  };

  const visibleCount = folders.length + files.length;

  return createPortal(
    <div className="fixed inset-0 z-[75] flex justify-end bg-black/45 backdrop-blur-[1px]">
      {/* Backdrop click to close */}
      <div className="flex-1" onClick={onClose} />

      <aside
        className="w-full max-w-4xl bg-white h-full shadow-2xl border-l border-[#E2DFD8] flex flex-col animate-in slide-in-from-right duration-200"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (e.dataTransfer.files?.length) handleDirectUpload(e.dataTransfer.files);
        }}
      >
        {/* Drawer Top Bar */}
        <div className="px-6 py-4 border-b border-[#E2DFD8] flex items-center justify-between bg-white">
          <h2 className="font-serif text-xl font-semibold text-[#1A1A18]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng quản lý tập tin"
            className="p-1.5 text-[#7C7971] hover:text-[#1A1A18] hover:bg-[#F2EFE9] rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub-header & Action Buttons */}
        <div className="px-6 pt-5 pb-3 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-semibold text-[#1A1A18]">Quản lý tập tin</h3>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setCreateFolderOpen(true)}
              className="px-3 py-2 bg-white border border-[#E2DFD8] text-[#1A1A18] font-medium rounded-lg hover:bg-[#F9F8F6] inline-flex items-center gap-1.5 shadow-xs"
            >
              <FolderPlus className="w-3.5 h-3.5 text-[#7C7971]" />
              <span>Tạo thư mục</span>
            </button>

            <button
              type="button"
              onClick={() => cropInputRef.current?.click()}
              className="px-3 py-2 bg-[#1F5E82] text-white font-medium rounded-lg hover:bg-[#174a66] inline-flex items-center gap-1.5 shadow-xs"
            >
              <Crop className="w-3.5 h-3.5" />
              <span>Tải lên &amp; cắt</span>
            </button>

            <button
              type="button"
              disabled={isUploading}
              onClick={() => directInputRef.current?.click()}
              className="px-3.5 py-2 bg-[#256D94] text-white font-medium rounded-lg hover:bg-[#1c5777] inline-flex items-center gap-1.5 shadow-xs disabled:opacity-60"
            >
              {isUploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
              <span>{isUploading ? 'Đang tải...' : 'Tải lên'}</span>
            </button>

            <input
              ref={directInputRef}
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,application/pdf"
              className="hidden"
              onChange={(e) => {
                handleDirectUpload(e.target.files);
                e.target.value = '';
              }}
            />

            <input
              ref={cropInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  setReplaceFileId(undefined);
                  setCropUrl(null);
                  setCropFile(file);
                  setCropOpen(true);
                }
                e.target.value = '';
              }}
            />
          </div>
        </div>

        {/* Full-width Search Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSubmittedSearch(searchInput.trim());
          }}
          className="px-6 pb-3 flex items-center gap-2.5"
        >
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-[#7C7971] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                if (e.target.value === '') setSubmittedSearch('');
              }}
              placeholder="Tìm kiếm tập tin và thư mục..."
              className="w-full pl-10 pr-4 py-2 bg-white border border-[#E2DFD8] rounded-lg text-xs text-[#1A1A18] focus:outline-none focus:border-[#256D94]"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 bg-[#256D94] text-white text-xs font-medium rounded-lg hover:bg-[#1c5777] shrink-0"
          >
            Tìm kiếm
          </button>
        </form>

        {/* Count + Breadcrumb + Multi-select */}
        <div className="px-6 pb-3 space-y-2.5 border-b border-[#F0EFEA]">
          <div className="flex items-center justify-between text-xs text-[#7C7971]">
            <span>
              Hiển thị {visibleCount} / {totalCount} phần tử
            </span>
            {notice && <span className="text-emerald-700 font-medium">{notice}</span>}
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs overflow-x-auto">
              <button
                type="button"
                disabled={!currentFolderId && !submittedSearch}
                onClick={handleGoBack}
                className="p-1.5 border border-[#E2DFD8] rounded-lg hover:bg-[#F9F8F6] disabled:opacity-40"
                title="Quay lại thư mục cha"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-[#1A1A18]" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setSubmittedSearch('');
                  setSearchInput('');
                  setCurrentFolderId('');
                }}
                className={`font-medium hover:underline ${
                  !currentFolderId && !submittedSearch ? 'text-[#256D94]' : 'text-[#524F48]'
                }`}
              >
                Root
              </button>

              {breadcrumbs.map((b, idx) => (
                <React.Fragment key={b.id}>
                  <span className="text-[#A5A198]">/</span>
                  <button
                    type="button"
                    onClick={() => setCurrentFolderId(b.id)}
                    className={`font-medium hover:underline truncate max-w-[140px] ${
                      idx === breadcrumbs.length - 1 ? 'text-[#256D94]' : 'text-[#524F48]'
                    }`}
                  >
                    {b.name}
                  </button>
                </React.Fragment>
              ))}

              {submittedSearch && (
                <>
                  <span className="text-[#A5A198]">/</span>
                  <span className="text-[#256D94] font-medium">Kết quả tìm: &ldquo;{submittedSearch}&rdquo;</span>
                </>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {multiMode && selectedIds.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMoveDestId(currentFolderId);
                      setMoveTargets(selectedIds);
                    }}
                    className="px-2.5 py-1.5 text-xs border border-[#E2DFD8] rounded-lg hover:bg-[#F9F8F6] text-[#1A1A18]"
                  >
                    Di chuyển ({selectedIds.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteItems(selectedIds)}
                    className="px-2.5 py-1.5 text-xs bg-red-50 text-red-700 border border-red-200 rounded-lg hover:bg-red-100"
                  >
                    Xóa ({selectedIds.length})
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => {
                  setMultiMode((m) => !m);
                  setSelectedIds([]);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                  multiMode
                    ? 'bg-[#1A1A18] text-white border-[#1A1A18]'
                    : 'bg-white text-[#1A1A18] border-[#E2DFD8] hover:bg-[#F9F8F6]'
                }`}
              >
                {multiMode ? 'Xong chọn nhiều' : 'Chọn nhiều'}
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6 bg-[#FAFAFA]">
          {isLoading ? (
            <div className="py-16 text-center text-xs text-[#7C7971] flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-[#256D94]" />
              <span>Đang tải danh sách tập tin...</span>
            </div>
          ) : (
            <>
              {/* Folders Section */}
              {folders.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-xs font-semibold text-[#1A1A18] border-b border-indigo-200 pb-1 inline-block">
                    Thư mục
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                    {folders.map((folder) => {
                      const checked = isSelected('folder', folder.id);
                      return (
                        <div
                          key={folder.id}
                          onClick={() => {
                            if (multiMode) toggleSelectItem('folder', folder.id);
                            else {
                              setSubmittedSearch('');
                              setSearchInput('');
                              setCurrentFolderId(folder.id);
                            }
                          }}
                          onContextMenu={(e) => openContextMenu(e, { kind: 'folder', item: folder })}
                          className={`group flex items-center justify-between gap-2.5 p-3.5 bg-white rounded-xl border cursor-pointer transition-all shadow-2xs ${
                            checked
                              ? 'border-[#256D94] ring-2 ring-[#256D94]/20'
                              : 'border-[#E2DFD8] hover:border-[#256D94]/60'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {multiMode && (
                              checked ? (
                                <CheckSquare className="w-4 h-4 text-[#256D94] shrink-0" />
                              ) : (
                                <Square className="w-4 h-4 text-[#A5A198] shrink-0" />
                              )
                            )}
                            <div className="w-9 h-9 rounded-lg bg-amber-50 flex items-center justify-center shrink-0">
                              <Folder className="w-5 h-5 text-amber-400 fill-amber-400" />
                            </div>
                            <span className="text-xs font-semibold text-[#1A1A18] truncate">{folder.name}</span>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => openContextMenu(e, { kind: 'folder', item: folder })}
                            className="p-1 text-[#7C7971] opacity-70 group-hover:opacity-100 hover:bg-[#F2EFE9] rounded"
                          >
                            <MoreVertical className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Files Section */}
              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-[#1A1A18] border-b border-indigo-200 pb-1 inline-block">
                  Tập tin
                </h4>

                {files.length === 0 && folders.length === 0 ? (
                  <div className="py-16 text-center bg-white rounded-2xl border border-dashed border-[#D8D4CC] space-y-2">
                    <Upload className="w-7 h-7 text-[#A5A198] mx-auto" />
                    <p className="text-xs font-medium text-[#524F48]">Chưa có tệp nào trong thư mục này</p>
                    <p className="text-[11px] text-[#7C7971]">
                      Kéo thả ảnh vào đây hoặc nhấn nút &ldquo;Tải lên&rdquo; / &ldquo;Tải lên &amp; cắt&rdquo; ở góc trên.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                    {files.map((file) => {
                      const isImage = file.mimeType.startsWith('image/');
                      const checked = isSelected('file', file.id);
                      const isPicked = activeFile?.id === file.id;
                      return (
                        <div
                          key={file.id}
                          onClick={() => {
                            if (multiMode) {
                              toggleSelectItem('file', file.id);
                            } else {
                              setActiveFile(file);
                            }
                          }}
                          onDoubleClick={() => {
                            if (!multiMode) {
                              if (onSelectFile) {
                                onSelectFile(file);
                                onClose();
                              } else {
                                setPreviewFile(file);
                              }
                            }
                          }}
                          onContextMenu={(e) => openContextMenu(e, { kind: 'file', item: file })}
                          className={`group bg-white rounded-xl border overflow-hidden cursor-pointer transition-all shadow-2xs relative ${
                            checked || isPicked
                              ? 'border-[#256D94] ring-2 ring-[#256D94]/25'
                              : 'border-[#E2DFD8] hover:border-[#256D94]/60'
                          }`}
                        >
                          {/* Preview Thumbnail */}
                          <div className="aspect-video bg-[#F2EFE9] overflow-hidden relative flex items-center justify-center">
                            {isImage ? (
                              <img
                                src={file.url}
                                alt={file.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="flex flex-col items-center gap-1 text-[#7C7971]">
                                <FileText className="w-9 h-9 text-rose-500" />
                                <span className="text-[10px] font-mono uppercase">{file.ext}</span>
                              </div>
                            )}

                            {(checked || isPicked) && (
                              <div className="absolute top-2 left-2 w-6 h-6 rounded-full bg-[#256D94] text-white flex items-center justify-center shadow">
                                <Check className="w-3.5 h-3.5" />
                              </div>
                            )}

                            <button
                              type="button"
                              onClick={(e) => openContextMenu(e, { kind: 'file', item: file })}
                              className="absolute top-2 right-2 p-1 rounded-md bg-white/90 text-[#1A1A18] opacity-0 group-hover:opacity-100 transition-opacity shadow-xs hover:bg-white"
                              title="Thao tác"
                            >
                              <MoreVertical className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {/* Card Metadata */}
                          <div className="p-3 space-y-1.5">
                            <div className="flex items-start gap-2">
                              <FileImage className="w-4 h-4 text-violet-600 shrink-0 mt-0.5" />
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-medium text-[#1A1A18] truncate" title={file.name}>
                                  {file.name}
                                </div>
                                <span className="inline-block mt-1 px-1.5 py-0.5 bg-[#F2EFE9] text-[#524F48] rounded text-[10px] font-mono">
                                  .{file.ext}
                                </span>
                              </div>
                            </div>
                            <div className="text-[11px] text-[#7C7971] flex items-center justify-between pt-0.5">
                              <span>{formatBytes(file.sizeBytes)}</span>
                              {file.width && file.height && (
                                <span className="text-[10px]">
                                  {file.width}×{file.height}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer Confirm Selection Bar (when opened as Picker) */}
        {onSelectFile && (
          <div className="px-6 py-3.5 border-t border-[#E2DFD8] bg-white flex items-center justify-between gap-4 text-xs">
            <div className="flex items-center gap-3 min-w-0">
              {activeFile ? (
                <>
                  <img
                    src={activeFile.url}
                    alt={activeFile.name}
                    className="w-10 h-8 rounded object-cover border border-[#E2DFD8] shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="font-semibold text-[#1A1A18] truncate">
                      {activeFile.name}.{activeFile.ext.toLowerCase()}
                    </div>
                    <div className="text-[11px] text-[#7C7971]">{formatBytes(activeFile.sizeBytes)}</div>
                  </div>
                </>
              ) : (
                <span className="text-[#7C7971]">Nhấp chọn hoặc nhấp đúp vào tệp ảnh muốn sử dụng.</span>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-[#524F48] hover:bg-[#F2EFE9] rounded-lg"
              >
                Đóng
              </button>
              <button
                type="button"
                disabled={!activeFile}
                onClick={() => {
                  if (activeFile) {
                    onSelectFile(activeFile);
                    onClose();
                  }
                }}
                className="px-5 py-2 bg-[#1A1A18] text-white font-medium rounded-lg hover:bg-[#333330] disabled:opacity-40 inline-flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Chọn tệp này</span>
              </button>
            </div>
          </div>
        )}
      </aside>

      {/* Right-Click Context Menu */}
      {contextMenu && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{ left: contextMenu.x, top: contextMenu.y }}
          className="fixed z-[85] w-52 bg-white border border-[#E2DFD8] rounded-xl shadow-xl py-1.5 text-xs text-[#1A1A18] animate-in fade-in duration-100"
        >
          {contextMenu.target.kind === 'file' ? (
            <>
              {onSelectFile && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectFile(contextMenu.target.item as MediaFile);
                    setContextMenu(null);
                    onClose();
                  }}
                  className="w-full px-3.5 py-2 text-left hover:bg-[#F2EFE9] flex items-center gap-2.5 font-semibold text-[#256D94]"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Chọn tệp này</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setPreviewFile(contextMenu.target.item as MediaFile);
                  setContextMenu(null);
                }}
                className="w-full px-3.5 py-2 text-left hover:bg-[#F2EFE9] flex items-center gap-2.5"
              >
                <FolderOpen className="w-3.5 h-3.5 text-[#7C7971]" />
                <span>Mở</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setRenameTarget(contextMenu.target);
                  setRenameValue(contextMenu.target.item.name);
                  setContextMenu(null);
                }}
                className="w-full px-3.5 py-2 text-left hover:bg-[#F2EFE9] flex items-center gap-2.5"
              >
                <Pencil className="w-3.5 h-3.5 text-[#7C7971]" />
                <span>Đổi tên</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  handleDownloadFile(contextMenu.target.item as MediaFile);
                  setContextMenu(null);
                }}
                className="w-full px-3.5 py-2 text-left hover:bg-[#F2EFE9] flex items-center gap-2.5"
              >
                <Download className="w-3.5 h-3.5 text-[#7C7971]" />
                <span>Tải xuống</span>
              </button>
              {(contextMenu.target.item as MediaFile).mimeType.startsWith('image/') && (
                <button
                  type="button"
                  onClick={() => {
                    const mf = contextMenu.target.item as MediaFile;
                    setCropFile(null);
                    setCropUrl(mf.url);
                    setReplaceFileId(mf.id);
                    setCropOpen(true);
                    setContextMenu(null);
                  }}
                  className="w-full px-3.5 py-2 text-left hover:bg-[#F2EFE9] flex items-center gap-2.5"
                >
                  <Scissors className="w-3.5 h-3.5 text-[#7C7971]" />
                  <span>Sửa</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setMoveDestId(currentFolderId);
                  setMoveTargets([{ type: 'file', id: contextMenu.target.item.id }]);
                  setContextMenu(null);
                }}
                className="w-full px-3.5 py-2 text-left hover:bg-[#F2EFE9] flex items-center gap-2.5"
              >
                <FolderInput className="w-3.5 h-3.5 text-[#7C7971]" />
                <span>Di chuyển thư mục</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  handleCopyUrl(contextMenu.target.item as MediaFile);
                  setContextMenu(null);
                }}
                className="w-full px-3.5 py-2 text-left hover:bg-[#F2EFE9] flex items-center gap-2.5"
              >
                <Copy className="w-3.5 h-3.5 text-[#7C7971]" />
                <span>Sao chép đường dẫn</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setInfoFile(contextMenu.target.item as MediaFile);
                  setContextMenu(null);
                }}
                className="w-full px-3.5 py-2 text-left hover:bg-[#F2EFE9] flex items-center gap-2.5"
              >
                <Info className="w-3.5 h-3.5 text-[#7C7971]" />
                <span>Xem thông tin</span>
              </button>
              <div className="my-1 border-t border-[#F0EFEA]" />
              <button
                type="button"
                onClick={() => {
                  const mf = contextMenu.target.item as MediaFile;
                  setContextMenu(null);
                  handleDeleteItems([{ type: 'file', id: mf.id }], `Xóa vĩnh viễn tệp "${mf.name}"?`);
                }}
                className="w-full px-3.5 py-2 text-left hover:bg-red-50 text-red-600 flex items-center gap-2.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Xóa</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setCurrentFolderId(contextMenu.target.item.id);
                  setContextMenu(null);
                }}
                className="w-full px-3.5 py-2 text-left hover:bg-[#F2EFE9] flex items-center gap-2.5"
              >
                <FolderOpen className="w-3.5 h-3.5 text-[#7C7971]" />
                <span>Mở</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setRenameTarget(contextMenu.target);
                  setRenameValue(contextMenu.target.item.name);
                  setContextMenu(null);
                }}
                className="w-full px-3.5 py-2 text-left hover:bg-[#F2EFE9] flex items-center gap-2.5"
              >
                <Pencil className="w-3.5 h-3.5 text-[#7C7971]" />
                <span>Đổi tên</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const dir = contextMenu.target.item as MediaFolder;
                  setContextMenu(null);
                  handleDeleteItems(
                    [{ type: 'folder', id: dir.id }],
                    `Xóa thư mục "${dir.name}" và toàn bộ tệp bên trong?`
                  );
                }}
                className="w-full px-3.5 py-2 text-left hover:bg-red-50 text-red-600 flex items-center gap-2.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Xóa</span>
              </button>
            </>
          )}
        </div>
      )}

      {/* Create Folder Modal */}
      {createFolderOpen && (
        <div className="fixed inset-0 z-[88] bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateFolder}
            className="bg-white rounded-xl border border-[#E2DFD8] max-w-sm w-full p-5 space-y-4 text-xs shadow-xl"
          >
            <h4 className="font-serif text-lg font-medium text-[#1A1A18]">Tạo Thư Mục Mới</h4>
            <input
              type="text"
              required
              autoFocus
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="Nhập tên thư mục..."
              className="w-full px-3 py-2 border border-[#D8D4CC] rounded-lg focus:outline-none focus:border-[#256D94]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreateFolderOpen(false)}
                className="px-3.5 py-2 text-[#524F48] hover:bg-[#F2EFE9] rounded-lg"
              >
                Hủy
              </button>
              <button type="submit" className="px-4 py-2 bg-[#1A1A18] text-white rounded-lg font-medium">
                Tạo
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Rename Modal */}
      {renameTarget && (
        <div className="fixed inset-0 z-[88] bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleRenameSubmit}
            className="bg-white rounded-xl border border-[#E2DFD8] max-w-sm w-full p-5 space-y-4 text-xs shadow-xl"
          >
            <h4 className="font-serif text-lg font-medium text-[#1A1A18]">
              Đổi Tên {renameTarget.kind === 'folder' ? 'Thư Mục' : 'Tập Tin'}
            </h4>
            <input
              type="text"
              required
              autoFocus
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              className="w-full px-3 py-2 border border-[#D8D4CC] rounded-lg focus:outline-none focus:border-[#256D94]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRenameTarget(null)}
                className="px-3.5 py-2 text-[#524F48] hover:bg-[#F2EFE9] rounded-lg"
              >
                Hủy
              </button>
              <button type="submit" className="px-4 py-2 bg-[#1A1A18] text-white rounded-lg font-medium">
                Lưu
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Move Folder Modal */}
      {moveTargets && (
        <div className="fixed inset-0 z-[88] bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleMoveSubmit}
            className="bg-white rounded-xl border border-[#E2DFD8] max-w-sm w-full p-5 space-y-4 text-xs shadow-xl"
          >
            <h4 className="font-serif text-lg font-medium text-[#1A1A18]">Di Chuyển Tới Thư Mục</h4>
            <select
              value={moveDestId}
              onChange={(e) => setMoveDestId(e.target.value)}
              className="w-full px-3 py-2 border border-[#D8D4CC] rounded-lg focus:outline-none"
            >
              <option value="">Thư mục gốc (Root)</option>
              {allFolders.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setMoveTargets(null)}
                className="px-3.5 py-2 text-[#524F48] hover:bg-[#F2EFE9] rounded-lg"
              >
                Hủy
              </button>
              <button type="submit" className="px-4 py-2 bg-[#1A1A18] text-white rounded-lg font-medium">
                Di Chuyển
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Preview Lightbox */}
      {previewFile && (
        <div
          onClick={() => setPreviewFile(null)}
          className="fixed inset-0 z-[92] bg-black/80 flex items-center justify-center p-6"
        >
          <div onClick={(e) => e.stopPropagation()} className="max-w-4xl w-full space-y-3 text-center">
            <div className="flex items-center justify-between text-white text-xs">
              <span className="font-medium truncate">
                {previewFile.name}.{previewFile.ext.toLowerCase()}
              </span>
              <button
                type="button"
                onClick={() => setPreviewFile(null)}
                className="p-1.5 bg-white/10 hover:bg-white/20 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {previewFile.mimeType.startsWith('image/') ? (
              <img
                src={previewFile.url}
                alt={previewFile.name}
                className="max-h-[80vh] mx-auto rounded-xl object-contain bg-black/40"
              />
            ) : (
              <div className="bg-white p-8 rounded-xl text-xs space-y-3">
                <p className="font-medium text-[#1A1A18]">Tài liệu {previewFile.ext}</p>
                <a
                  href={previewFile.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#1A1A18] text-white rounded-lg"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Mở hoặc tải xuống tài liệu</span>
                </a>
              </div>
            )}
          </div>
        </div>
      )}

      {/* File Info Modal */}
      {infoFile && (
        <div className="fixed inset-0 z-[88] bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-[#E2DFD8] max-w-sm w-full p-5 space-y-3 text-xs shadow-xl">
            <div className="flex items-center justify-between">
              <h4 className="font-serif text-lg font-medium text-[#1A1A18]">Thông Tin Tập Tin</h4>
              <button type="button" onClick={() => setInfoFile(null)} className="p-1 text-[#7C7971]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 text-[#524F48]">
              <div><strong className="text-[#1A1A18]">Tên:</strong> {infoFile.name}.{infoFile.ext.toLowerCase()}</div>
              <div><strong className="text-[#1A1A18]">Dung lượng:</strong> {formatBytes(infoFile.sizeBytes)}</div>
              {infoFile.width && infoFile.height && (
                <div><strong className="text-[#1A1A18]">Kích thước:</strong> {infoFile.width} × {infoFile.height} px</div>
              )}
              <div><strong className="text-[#1A1A18]">Đường dẫn:</strong> <span className="font-mono break-all">{infoFile.url}</span></div>
              {infoFile.createdAt && (
                <div><strong className="text-[#1A1A18]">Ngày tải lên:</strong> {new Date(infoFile.createdAt).toLocaleString('vi-VN')}</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Image Cropper Modal (for Upload & Crop AND Context Menu Edit) */}
      <ImageCropperModal
        isOpen={cropOpen}
        sourceFile={cropFile}
        sourceUrl={cropUrl}
        onClose={() => setCropOpen(false)}
        onConfirm={async (croppedFile) => {
          setIsUploading(true);
          try {
            const res = await apiMediaUpload([croppedFile], {
              folderId: currentFolderId || null,
              replaceFileId,
            });
            if (res.success && res.files?.[0]) {
              await fetchMedia();
              setActiveFile(res.files[0]);
              showNotice(replaceFileId ? 'Đã cập nhật ảnh đã chỉnh sửa.' : 'Đã cắt và tải ảnh lên thành công. Bấm "Chọn tệp này" để sử dụng.');
            } else {
              showNotice(res.error || 'Không thể lưu ảnh đã cắt.');
            }
          } finally {
            setIsUploading(false);
          }
        }}
      />
    </div>,
    document.body,
  );
};

