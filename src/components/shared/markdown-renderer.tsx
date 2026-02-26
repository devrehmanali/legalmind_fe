'use client';

import React, { useEffect, useState } from 'react';
import DOMPurify from 'dompurify';
import { marked } from 'marked';

type MarkdownRendererProps = {
  content: string;
  className?: string;
};

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({
  content,
  className = 'message-text',
}) => {
  const [sanitizedHtml, setSanitizedHtml] = useState<string>('');

  useEffect(() => {
    let cancelled = false;

    const renderMarkdown = async () => {
      const rawHtml = await marked.parse(content ?? '');

      if (!cancelled) {
        const cleanHtml = DOMPurify.sanitize(rawHtml, {
          USE_PROFILES: { html: true },
        });
        setSanitizedHtml(cleanHtml);
      }
    };

    renderMarkdown();

    return () => {
      cancelled = true;
    };
  }, [content]);

  return (
    <div
      key={content}
      className={className}
      dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
    />
  );
};
