import { useEffect, useRef, useState, type ClipboardEvent, type ReactNode } from "react";
import { useI18n } from "../../../i18n";
import { plainTextToHtml, richTextHasContent, richTextToEditorHtml } from "../../../utils/richText";

type RichTextEditorProps = {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabelledBy?: string;
  minHeight?: number;
};

type ToolButtonProps = {
  label: string;
  pressed?: boolean;
  onClick: () => void;
  children: ReactNode;
  className?: string;
};

function ToolButton({ label, pressed, onClick, children, className }: ToolButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={`flex h-11 min-w-11 items-center justify-center rounded-md border text-sm transition-colors sm:h-8 sm:min-w-8 ${
        pressed
          ? "border-pine bg-pine text-paper"
          : "border-line bg-white text-ink-soft hover:bg-court/60"
      } ${className ?? ""}`}
    >
      {children}
    </button>
  );
}

function queryState(command: string): boolean {
  try {
    return document.queryCommandState(command);
  } catch {
    return false;
  }
}

export function RichTextEditor({
  id,
  value,
  onChange,
  placeholder,
  ariaLabelledBy,
  minHeight = 140,
}: RichTextEditorProps) {
  const { isId } = useI18n();
  const editorRef = useRef<HTMLDivElement>(null);
  const lastEmitted = useRef<string | null>(null);
  const savedRange = useRef<Range | null>(null);
  const toolbarInteraction = useRef(false);
  const [empty, setEmpty] = useState(() => !richTextHasContent(value));
  const [textColor, setTextColor] = useState("#111827");
  const [active, setActive] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor || value === lastEmitted.current) return;
    editor.innerHTML = richTextToEditorHtml(value);
    setEmpty(!richTextHasContent(value));
  }, [value]);

  useEffect(() => {
    function handleSelectionChange() {
      const editor = editorRef.current;
      const selection = window.getSelection();
      if (
        !editor ||
        !selection ||
        selection.rangeCount === 0 ||
        !selection.anchorNode ||
        !editor.contains(selection.anchorNode)
      ) {
        return;
      }
      // While the user is picking from the toolbar, the browser may collapse the
      // editor selection. Keep the range captured on toolbar mousedown.
      if (toolbarInteraction.current || document.activeElement !== editor) return;
      rememberSelection();
      setActive({
        bold: queryState("bold"),
        italic: queryState("italic"),
        underline: queryState("underline"),
        strikeThrough: queryState("strikeThrough"),
        insertUnorderedList: queryState("insertUnorderedList"),
        insertOrderedList: queryState("insertOrderedList"),
      });
    }
    document.addEventListener("selectionchange", handleSelectionChange);
    return () => document.removeEventListener("selectionchange", handleSelectionChange);
  }, []);

  function rememberSelection() {
    const editor = editorRef.current;
    const selection = window.getSelection();
    if (!editor || !selection || selection.rangeCount === 0) return;
    const range = selection.getRangeAt(0);
    if (editor.contains(range.commonAncestorContainer)) {
      savedRange.current = range.cloneRange();
    }
  }

  function restoreSelection() {
    const editor = editorRef.current;
    if (!editor) return;
    const range = savedRange.current;
    editor.focus({ preventScroll: true });
    if (!range) return;
    const selection = window.getSelection();
    if (!selection) return;
    try {
      selection.removeAllRanges();
      selection.addRange(range);
    } catch {
      savedRange.current = null;
    }
  }

  function emit() {
    const editor = editorRef.current;
    if (!editor) return;
    const html = editor.innerHTML;
    lastEmitted.current = html;
    setEmpty(!richTextHasContent(html));
    onChange(html);
  }

  function run(command: string, commandValue?: string) {
    const editor = editorRef.current;
    if (!editor) return;
    restoreSelection();
    try {
      document.execCommand("styleWithCSS", false, "false");
    } catch {
      /* ignore */
    }
    try {
      document.execCommand(command, false, commandValue);
    } catch {
      return;
    }
    rememberSelection();
    emit();
    releaseToolbarInteraction();
  }

  function applyInlineStyle(property: "color" | "font-size", value: string) {
    const editor = editorRef.current;
    if (!editor) return;
    restoreSelection();
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;
    const range = selection.getRangeAt(0);
    if (!editor.contains(range.commonAncestorContainer)) return;

    const span = document.createElement("span");
    span.style.setProperty(property, value);

    if (range.collapsed) {
      span.appendChild(document.createTextNode("\u200b"));
      range.insertNode(span);
      const nextRange = document.createRange();
      nextRange.selectNodeContents(span);
      nextRange.collapse(false);
      selection.removeAllRanges();
      selection.addRange(nextRange);
    } else {
      const fragment = range.extractContents();
      fragment.querySelectorAll("[style], font").forEach((element) => {
        if (!(element instanceof HTMLElement)) return;
        element.style.removeProperty(property);
        if (element.getAttribute("style")?.trim() === "") element.removeAttribute("style");
        if (element.tagName === "FONT") {
          if (property === "color") element.removeAttribute("color");
          if (property === "font-size") element.removeAttribute("size");
        }
      });
      span.appendChild(fragment);
      range.insertNode(span);
      const nextRange = document.createRange();
      nextRange.selectNodeContents(span);
      selection.removeAllRanges();
      selection.addRange(nextRange);
    }

    rememberSelection();
    emit();
    releaseToolbarInteraction();
  }

  function handleInput() {
    const editor = editorRef.current;
    if (!editor) return;
    if (
      !richTextHasContent(editor.innerHTML) &&
      /^(?:<br\s*\/?>|<div><br\s*\/?><\/div>|<p><br\s*\/?><\/p>|&nbsp;|\s)*$/i.test(editor.innerHTML)
    ) {
      editor.innerHTML = "";
    }
    toolbarInteraction.current = false;
    rememberSelection();
    emit();
  }

  function handleBlur() {
    const editor = editorRef.current;
    if (!editor) return;
    setActive({});
    if (richTextHasContent(editor.innerHTML)) return;
    editor.innerHTML = "";
    lastEmitted.current = "";
    setEmpty(true);
    onChange("");
  }

  function handlePaste(event: ClipboardEvent<HTMLDivElement>) {
    event.preventDefault();
    const text = event.clipboardData.getData("text/plain");
    if (!text) return;
    document.execCommand("insertHTML", false, plainTextToHtml(text));
    rememberSelection();
    emit();
  }

  function releaseToolbarInteraction() {
    window.setTimeout(() => {
      toolbarInteraction.current = false;
    }, 0);
  }

  return (
    <div className="overflow-hidden rounded-lg border border-line bg-white transition-shadow focus-within:border-pine focus-within:ring-2 focus-within:ring-lime-deep/60">
      <div
        role="toolbar"
        aria-label={isId ? "Format teks" : "Text formatting"}
        onMouseDown={() => {
          toolbarInteraction.current = true;
          rememberSelection();
        }}
        className="flex flex-wrap items-center gap-1 border-b border-line bg-court/30 px-1.5 py-1.5"
      >
        <ToolButton label={isId ? "Tebal" : "Bold"} pressed={active.bold} onClick={() => run("bold")} className="font-bold">
          B
        </ToolButton>
        <ToolButton label={isId ? "Miring" : "Italic"} pressed={active.italic} onClick={() => run("italic")} className="italic">
          I
        </ToolButton>
        <ToolButton
          label={isId ? "Garis bawah" : "Underline"}
          pressed={active.underline}
          onClick={() => run("underline")}
          className="underline underline-offset-2"
        >
          U
        </ToolButton>
        <ToolButton
          label={isId ? "Coret" : "Strikethrough"}
          pressed={active.strikeThrough}
          onClick={() => run("strikeThrough")}
          className="line-through"
        >
          S
        </ToolButton>

        <span aria-hidden="true" className="mx-1 h-6 w-px bg-line" />

        <ToolButton
          label={isId ? "Daftar poin" : "Bullet list"}
          pressed={active.insertUnorderedList}
          onClick={() => run("insertUnorderedList")}
        >
          <span aria-hidden="true">•</span>
        </ToolButton>
        <ToolButton
          label={isId ? "Daftar bernomor" : "Numbered list"}
          pressed={active.insertOrderedList}
          onClick={() => run("insertOrderedList")}
        >
          1.
        </ToolButton>

        <span aria-hidden="true" className="mx-1 h-6 w-px bg-line" />

        <span role="group" aria-label={isId ? "Ukuran teks" : "Text size"} className="flex items-center gap-1">
          {[12, 14, 18, 24].map((size) => (
            <ToolButton
              key={size}
              label={isId ? `Ukuran teks ${size} piksel` : `Text size ${size} pixels`}
              onClick={() => applyInlineStyle("font-size", `${size}px`)}
              className="text-xs"
            >
              {size}
            </ToolButton>
          ))}
        </span>

        <span aria-hidden="true" className="mx-1 h-6 w-px bg-line" />

        <label
          title={isId ? "Warna teks" : "Text color"}
          className="relative flex h-11 min-w-11 cursor-pointer items-center justify-center rounded-md border border-line bg-white text-sm font-bold text-ink-soft transition-colors hover:bg-court/60 sm:h-8 sm:min-w-8"
        >
          <span aria-hidden="true" className="flex flex-col items-center leading-none">
            <span>A</span>
            <span className="mt-0.5 h-1 w-4 rounded-full" style={{ backgroundColor: textColor }} />
          </span>
          <input
            type="color"
            value={textColor}
            aria-label={isId ? "Pilih warna teks" : "Choose text color"}
            onChange={(event) => {
              setTextColor(event.target.value);
              applyInlineStyle("color", event.target.value);
            }}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </label>

        <ToolButton label={isId ? "Hapus format" : "Clear formatting"} onClick={() => run("removeFormat")} className="px-2 text-[11px]">
          {isId ? "Hapus" : "Clear"}
        </ToolButton>
      </div>

      <div
        ref={editorRef}
        id={id}
        role="textbox"
        aria-multiline="true"
        aria-labelledby={ariaLabelledBy}
        aria-placeholder={placeholder}
        contentEditable
        data-placeholder={placeholder}
        data-empty={empty ? "true" : "false"}
        onInput={handleInput}
        onMouseDown={() => {
          toolbarInteraction.current = false;
        }}
        onKeyUp={rememberSelection}
        onMouseUp={rememberSelection}
        onBlur={handleBlur}
        onPaste={handlePaste}
        style={{ minHeight }}
        className="rich-text rich-text-editor w-full px-3 py-2 text-sm leading-relaxed text-ink outline-none"
      />
    </div>
  );
}
