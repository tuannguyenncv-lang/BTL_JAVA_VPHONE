import React, { useEffect, useRef, useState } from 'react';
import {
  Bold,
  Code,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Pilcrow,
  Quote,
  RemoveFormatting,
  Underline,
} from 'lucide-react';
import { FileManagerDrawer } from './FileManagerDrawer';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
}

export function RichTextEditor({
  value,
  onChange,
  placeholder = 'Nhập nội dung bài viết...',
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [sourceMode, setSourceMode] = useState(false);
  const [showMediaPicker, setShowMediaPicker] = useState(false);
  const lastExternalValue = useRef<string>(value);

  useEffect(() => {
    if (!sourceMode && editorRef.current && value !== lastExternalValue.current) {
      if (editorRef.current.innerHTML !== value) {
        editorRef.current.innerHTML = value || '';
      }
      lastExternalValue.current = value;
    }
  }, [value, sourceMode]);

  useEffect(() => {
    if (!sourceMode && editorRef.current && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value || '';
    }
  }, [sourceMode]);

  const emitChange = () => {
    if (!editorRef.current) return;
    const html = editorRef.current.innerHTML;
    lastExternalValue.current = html;
    onChange(html);
  };

  const exec = (command: string, commandValue?: string) => {
    if (sourceMode) return;
    editorRef.current?.focus();
    document.execCommand(command, false, commandValue);
    emitChange();
  };

  const handleAddLink = () => {
    const url = window.prompt('Nhập đường dẫn liên kết (URL):', 'https://');
    if (url && url.trim()) {
      exec('createLink', url.trim());
    }
  };

  const handleInsertImage = (url: string) => {
    setShowMediaPicker(false);
    if (!url) return;
    if (sourceMode) {
      onChange(`${value}\n<p><img src="${url}" alt="" /></p>`);
      return;
    }
    editorRef.current?.focus();
    document.execCommand(
      'insertHTML',
      false,
      `<figure class="my-4"><img src="${url}" alt="Hình minh họa" class="max-w-full rounded-sm border border-[#E5E2DC]" /></figure><p><br/></p>`,
    );
    emitChange();
  };

  const toolbarBtnClass =
    'p-1.5 rounded-sm text-[#1A1A18] hover:bg-[#F2EFE9] hover:text-[#9E1B1E] transition-colors cursor-pointer disabled:opacity-40';

  return (
    <div className="border border-[#E5E2DC] rounded-sm bg-white overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-1 px-2.5 py-2 bg-[#F9F8F6] border-b border-[#E5E2DC]">
        <div className="flex flex-wrap items-center gap-0.5">
          <button
            type="button"
            disabled={sourceMode}
            onClick={() => exec('formatBlock', 'h2')}
            title="Tiêu đề H2"
            className={toolbarBtnClass}
          >
            <Heading2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={sourceMode}
            onClick={() => exec('formatBlock', 'h3')}
            title="Tiêu đề H3"
            className={toolbarBtnClass}
          >
            <Heading3 className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={sourceMode}
            onClick={() => exec('formatBlock', 'p')}
            title="Đoạn văn"
            className={toolbarBtnClass}
          >
            <Pilcrow className="w-4 h-4" />
          </button>

          <span className="w-px h-4 bg-[#E5E2DC] mx-1" />

          <button
            type="button"
            disabled={sourceMode}
            onClick={() => exec('bold')}
            title="In đậm (Ctrl+B)"
            className={toolbarBtnClass}
          >
            <Bold className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={sourceMode}
            onClick={() => exec('italic')}
            title="In nghiêng (Ctrl+I)"
            className={toolbarBtnClass}
          >
            <Italic className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={sourceMode}
            onClick={() => exec('underline')}
            title="Gạch chân (Ctrl+U)"
            className={toolbarBtnClass}
          >
            <Underline className="w-4 h-4" />
          </button>

          <span className="w-px h-4 bg-[#E5E2DC] mx-1" />

          <button
            type="button"
            disabled={sourceMode}
            onClick={() => exec('insertUnorderedList')}
            title="Danh sách gạch đầu dòng"
            className={toolbarBtnClass}
          >
            <List className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={sourceMode}
            onClick={() => exec('insertOrderedList')}
            title="Danh sách đánh số"
            className={toolbarBtnClass}
          >
            <ListOrdered className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={sourceMode}
            onClick={() => exec('formatBlock', 'blockquote')}
            title="Trích dẫn"
            className={toolbarBtnClass}
          >
            <Quote className="w-4 h-4" />
          </button>

          <span className="w-px h-4 bg-[#E5E2DC] mx-1" />

          <button
            type="button"
            disabled={sourceMode}
            onClick={handleAddLink}
            title="Chèn liên kết"
            className={toolbarBtnClass}
          >
            <LinkIcon className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setShowMediaPicker(true)}
            title="Chèn hình ảnh từ kho tập tin"
            className={toolbarBtnClass}
          >
            <ImageIcon className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={sourceMode}
            onClick={() => exec('removeFormat')}
            title="Xóa định dạng"
            className={toolbarBtnClass}
          >
            <RemoveFormatting className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setSourceMode((prev) => !prev)}
          className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold uppercase tracking-wider border rounded-sm cursor-pointer transition-colors ${
            sourceMode
              ? 'bg-[#1A1A18] text-white border-[#1A1A18]'
              : 'bg-white text-[#666560] border-[#E5E2DC] hover:text-[#1A1A18]'
          }`}
        >
          <Code className="w-3.5 h-3.5" />
          <span>{sourceMode ? 'Trình soạn thảo' : 'Mã HTML'}</span>
        </button>
      </div>

      {/* Editable Surface */}
      {sourceMode ? (
        <textarea
          rows={12}
          value={value}
          onChange={(e) => {
            lastExternalValue.current = e.target.value;
            onChange(e.target.value);
          }}
          placeholder="<p>Nhập mã HTML bài viết...</p>"
          className="w-full p-4 text-xs font-mono text-[#1A1A18] bg-[#F9F8F6] focus:outline-none resize-y"
        />
      ) : (
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onInput={emitChange}
          data-placeholder={placeholder}
          className="min-h-[260px] max-h-[420px] overflow-y-auto p-4 text-sm leading-relaxed text-[#1A1A18] focus:outline-none [&_h2]:text-xl [&_h2]:font-bold [&_h2]:mt-4 [&_h2]:mb-2 [&_h3]:text-lg [&_h3]:font-bold [&_h3]:mt-3 [&_h3]:mb-1.5 [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:mb-3 [&_blockquote]:border-l-4 [&_blockquote]:border-[#9E1B1E] [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:text-[#666560] [&_blockquote]:my-3 [&_a]:text-[#9E1B1E] [&_a]:underline [&_img]:max-w-full [&_img]:rounded-sm [&_img]:my-2"
        />
      )}

      {showMediaPicker && (
        <FileManagerDrawer
          isOpen={showMediaPicker}
          onClose={() => setShowMediaPicker(false)}
          onSelectFile={(file) => handleInsertImage(file.url)}
        />
      )}
    </div>
  );
}

