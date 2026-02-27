'use client';

import React, { useEffect, useState } from 'react';
import { Viewer, Worker } from '@react-pdf-viewer/core';
import { defaultLayoutPlugin } from '@react-pdf-viewer/default-layout';
import '@react-pdf-viewer/core/lib/styles/index.css';
import '@react-pdf-viewer/default-layout/lib/styles/index.css';

interface CitationViewerProps {
    citationUrl: string | null;
    page?: number;
}

export function CitationViewer({ citationUrl, page }: CitationViewerProps) {
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    const defaultLayoutPluginInstance = defaultLayoutPlugin();

    if (!mounted) return null;

    if (!citationUrl) {
        return (
            <div className="flex h-full items-center justify-center p-4 text-sm text-gray-500">
                Click a citation in the chat to view the source document.
            </div>
        );
    }

    const workerUrl = `https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.worker.min.js`;

    return (
        <div className="h-full w-full flex flex-col bg-slate-50 relative border-l border-gray-200">
            <div className="p-3 bg-white border-b border-gray-200 flex justify-between items-center text-sm font-semibold text-gray-700 shadow-sm">
                Source Document
            </div>
            <div className="flex-1 overflow-hidden">
                <Worker workerUrl={workerUrl}>
                    <Viewer
                        fileUrl={citationUrl}
                        plugins={[defaultLayoutPluginInstance]}
                        initialPage={page ? page - 1 : 0}
                    />
                </Worker>
            </div>
        </div>
    );
}
