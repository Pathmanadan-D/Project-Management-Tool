"use client";

import { useEffect } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  Bold,
  Heading1,
  Heading2,
  Heading3,
  Link as LinkIcon,
  List,
  ListOrdered,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { PROJECT_DESCRIPTION_MAX_LENGTH } from "@/constants/projects";
import { cn } from "@/lib/utils";
import type { ProjectDescriptionDoc } from "@/types/project";
import {
  emptyProjectDescription,
  sanitizeProjectDescription,
  tiptapPlainText,
} from "@/utils/project-description";

const EDITOR_EXTENSIONS = [
  StarterKit.configure({
    italic: false,
    strike: false,
    code: false,
    codeBlock: false,
    blockquote: false,
    hardBreak: false,
    horizontalRule: false,
    underline: false,
    heading: { levels: [1, 2, 3] },
    link: {
      openOnClick: false,
      autolink: true,
      protocols: ["http", "https"],
      defaultProtocol: "https",
      HTMLAttributes: {
        target: "_blank",
        rel: "noopener noreferrer nofollow",
        class: null,
      },
      isAllowedUri: (url) => /^https?:\/\//i.test(url),
    },
  }),
];

interface ProjectDescriptionEditorProps {
  id: string;
  value: ProjectDescriptionDoc | null;
  disabled?: boolean;
  invalid?: boolean;
  onChange: (value: ProjectDescriptionDoc | null) => void;
}

export function ProjectDescriptionEditor({
  id,
  value,
  disabled = false,
  invalid = false,
  onChange,
}: ProjectDescriptionEditorProps) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: EDITOR_EXTENSIONS,
    content: value ?? emptyProjectDescription(),
    editable: !disabled,
    editorProps: {
      attributes: {
        id,
        class:
          "min-h-28 px-2.5 py-2 text-sm text-foreground outline-none [&_a]:text-primary [&_a]:underline [&_h1]:text-lg [&_h1]:font-semibold [&_h2]:text-base [&_h2]:font-semibold [&_h3]:text-sm [&_h3]:font-semibold [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5",
        "aria-invalid": invalid ? "true" : "false",
      },
      handlePaste: (_view, event) => {
        const text = event.clipboardData?.getData("text/plain") ?? "";
        if (tiptapPlainText(value).length + text.length > PROJECT_DESCRIPTION_MAX_LENGTH) {
          event.preventDefault();
          return true;
        }
        return false;
      },
    },
    onUpdate: ({ editor: current }) => {
      const sanitized = sanitizeProjectDescription(current.getJSON());
      if (tiptapPlainText(sanitized).length > PROJECT_DESCRIPTION_MAX_LENGTH) {
        current.commands.undo();
        return;
      }
      onChange(sanitized);
    },
  });

  useEffect(() => {
    if (!editor) return;
    editor.setEditable(!disabled);
  }, [disabled, editor]);

  useEffect(() => {
    if (!editor) return;
    const current = sanitizeProjectDescription(editor.getJSON());
    if (JSON.stringify(current) !== JSON.stringify(value)) {
      editor.commands.setContent(value ?? emptyProjectDescription(), { emitUpdate: false });
    }
  }, [editor, value]);

  const length = tiptapPlainText(value).length;

  function setLink(): void {
    if (!editor) return;
    const previous = editor.getAttributes("link").href;
    const href = window.prompt("Enter an HTTP or HTTPS link", typeof previous === "string" ? previous : "https://");
    if (href == null) return;
    if (!href.trim()) {
      editor.chain().focus().unsetLink().run();
      return;
    }
    if (!/^https?:\/\//i.test(href.trim())) return;
    editor.chain().focus().setLink({ href: href.trim() }).run();
  }

  return (
    <div
      className={cn(
        "rounded-lg border border-input bg-transparent dark:bg-input/30",
        invalid && "border-destructive ring-3 ring-destructive/20"
      )}
    >
      <div className="flex flex-wrap gap-1 border-b border-border p-1">
        <ToolbarButton
          label="Bold"
          active={editor?.isActive("bold")}
          disabled={!editor || disabled}
          onClick={() => editor?.chain().focus().toggleBold().run()}
        >
          <Bold />
        </ToolbarButton>
        <ToolbarButton
          label="Heading 1"
          active={editor?.isActive("heading", { level: 1 })}
          disabled={!editor || disabled}
          onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()}
        >
          <Heading1 />
        </ToolbarButton>
        <ToolbarButton
          label="Heading 2"
          active={editor?.isActive("heading", { level: 2 })}
          disabled={!editor || disabled}
          onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
        >
          <Heading2 />
        </ToolbarButton>
        <ToolbarButton
          label="Heading 3"
          active={editor?.isActive("heading", { level: 3 })}
          disabled={!editor || disabled}
          onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}
        >
          <Heading3 />
        </ToolbarButton>
        <ToolbarButton
          label="Bullet list"
          active={editor?.isActive("bulletList")}
          disabled={!editor || disabled}
          onClick={() => editor?.chain().focus().toggleBulletList().run()}
        >
          <List />
        </ToolbarButton>
        <ToolbarButton
          label="Numbered list"
          active={editor?.isActive("orderedList")}
          disabled={!editor || disabled}
          onClick={() => editor?.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered />
        </ToolbarButton>
        <ToolbarButton
          label="Link"
          active={editor?.isActive("link")}
          disabled={!editor || disabled}
          onClick={setLink}
        >
          <LinkIcon />
        </ToolbarButton>
      </div>
      <EditorContent editor={editor} />
      <p className="px-2.5 pb-2 text-xs text-muted-foreground">
        {length}/{PROJECT_DESCRIPTION_MAX_LENGTH}
      </p>
    </div>
  );
}

interface ToolbarButtonProps {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}

function ToolbarButton({ label, active, disabled, onClick, children }: ToolbarButtonProps) {
  return (
    <Button
      type="button"
      size="icon-sm"
      variant={active ? "secondary" : "ghost"}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}
