"use client";

import React from "react";
import { CKEditor } from "@ckeditor/ckeditor5-react";
import {
  ClassicEditor,
  Essentials,
  Paragraph,
  Bold,
  Italic,
  Heading,
  Link,
  List,
  Indent,
  BlockQuote,
  SourceEditing
} from "ckeditor5";
import "ckeditor5/ckeditor5.css";

interface EditorProps {
  value: string;
  onChange: (data: string) => void;
}

const Editor = ({ value, onChange }: EditorProps) => {
  return (
    <div className="w-full custom-editor-container">
      <style>{`
        .custom-editor-container .ck.ck-toolbar {
          border-top-left-radius: 0.75rem !important;
          border-top-right-radius: 0.75rem !important;
          border-color: #e2e8f0 !important;
          background: #f8fafc !important;
          padding: 0.35rem 0.5rem !important;
        }
        .custom-editor-container .ck.ck-editor__main > .ck-editor__editable {
          min-height: 460px;
          max-height: 680px;
          padding: 20px 28px !important;
          border-bottom-left-radius: 0.75rem !important;
          border-bottom-right-radius: 0.75rem !important;
          border-color: #e2e8f0 !important;
          font-size: 15px;
          line-height: 1.7;
          color: #1e293b;
        }
        .custom-editor-container .ck-editor__editable h1 { font-size: 1.5rem; font-weight: 700; margin: 0.75rem 0 0.4rem; }
        .custom-editor-container .ck-editor__editable h2 { font-size: 1.25rem; font-weight: 600; margin: 0.65rem 0 0.35rem; }
        .custom-editor-container .ck-editor__editable h3 { font-size: 1.1rem; font-weight: 600; margin: 0.5rem 0 0.3rem; }
        .custom-editor-container .ck-editor__editable ul { list-style-type: disc; padding-left: 1.5rem; margin: 0.5rem 0; }
        .custom-editor-container .ck-editor__editable ol { list-style-type: decimal; padding-left: 1.5rem; margin: 0.5rem 0; }
        .custom-editor-container .ck-editor {
          width: 100% !important;
        }
      `}</style>
    <CKEditor
      editor={ClassicEditor}
      config={{
        licenseKey: 'GPL',

        plugins: [
          Essentials,
          Paragraph,
          Heading,
          Bold,
          Italic,
          Link,
          List,
          Indent,
          BlockQuote,
          SourceEditing,
        ],

        toolbar: [
          'undo', 'redo', '|',
          'heading',
          '|',
          'bold', 'italic', '|',
          'link',
          '|',
          'bulletedList', 'numberedList',
          '|',
          'outdent', 'indent',
          '|',
          'blockQuote', '|',
          'sourceEditing',
        ],
        sourceEditing: {
          allowCollaborationFeatures: false,
        },

        heading: {
          options: [
            { model: 'paragraph', title: 'Paragraph', class: 'ck-heading_paragraph' },
            { model: 'heading1', view: 'h1', title: 'Heading 1', class: 'ck-heading_heading1' },
            { model: 'heading2', view: 'h2', title: 'Heading 2', class: 'ck-heading_heading2' },
            { model: 'heading3', view: 'h3', title: 'Heading 3', class: 'ck-heading_heading3' },
          ]
        },
      }}
      data={value}
      onChange={(event, editor) => {
        const data = editor.getData();
        onChange(data);
      }}
    />
    </div>
  );
};

export default Editor;
