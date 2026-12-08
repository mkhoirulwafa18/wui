"use client";

import React, { useState } from "react";
import { Check, Copy, FileCode2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";

export interface CodeViewerFile {
  name: string;
  code: string;
  highlightedHtml?: string;
  language?: string;
}

export interface CodeViewerProps {
  files: CodeViewerFile[];
  cliCommand?: string;
}

export function CodeViewer({ files, cliCommand }: CodeViewerProps) {
  const [copiedFile, setCopiedFile] = useState<string | null>(null);
  const [copiedCli, setCopiedCli] = useState(false);
  const [activeTab, setActiveTab] = useState(files[0]?.name || "");

  const handleCopy = (fileName: string, code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedFile(fileName);
    setTimeout(() => setCopiedFile(null), 2000);
  };

  const handleCopyCli = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCli(true);
    setTimeout(() => setCopiedCli(false), 2000);
  };

  if (files.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-lg border border-border/40 bg-card/40 text-sm text-muted-foreground">
        No code files available for this section.
      </div>
    );
  }

  return (
    <div className="flex flex-col rounded-xl border border-border/60 bg-card overflow-hidden">
      {/* CLI Copy Bar */}
      {cliCommand && (
        <div className="flex items-center justify-between border-b border-border/60 bg-muted/30 px-4 py-2.5">
          <div className="flex items-center gap-2 font-mono text-xs text-foreground/90 overflow-x-auto py-1">
            <span className="text-muted-foreground select-none">$</span>
            <code className="whitespace-nowrap">{cliCommand}</code>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleCopyCli(cliCommand)}
            className="h-7 gap-1 px-2 text-[11px] font-mono cursor-pointer shrink-0 ml-2"
          >
            {copiedCli ? (
              <>
                <Check className="h-3 w-3 text-emerald-400" />
                <span className="text-emerald-400">Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" />
                <span>Copy CLI</span>
              </>
            )}
          </Button>
        </div>
      )}

      {/* Tabs and Code Viewer */}
      <Tabs
        value={activeTab || files[0]?.name}
        onValueChange={setActiveTab}
        className="w-full flex flex-col"
      >
        <div className="flex items-center justify-between border-b border-border/40 bg-muted/20 px-3 py-1.5">
          <TabsList className="h-8 bg-transparent p-0 gap-1 overflow-x-auto">
            {files.map((file) => (
              <TabsTrigger
                key={file.name}
                value={file.name}
                className="h-7 px-2.5 text-xs font-mono data-[state=active]:bg-background data-[state=active]:text-foreground gap-1.5 cursor-pointer rounded-md border border-transparent data-[state=active]:border-border/60"
              >
                <FileCode2 className="h-3.5 w-3.5 opacity-70" />
                <span>{file.name}</span>
              </TabsTrigger>
            ))}
          </TabsList>

          {activeTab && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                const current = files.find((f) => f.name === activeTab) || files[0];
                if (current) handleCopy(current.name, current.code);
              }}
              className="h-7 gap-1 px-2 text-[11px] font-mono cursor-pointer shrink-0"
            >
              {copiedFile === activeTab ? (
                <>
                  <Check className="h-3 w-3 text-emerald-400" />
                  <span className="text-emerald-400">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  <span>Copy Code</span>
                </>
              )}
            </Button>
          )}
        </div>

        {files.map((file) => (
          <TabsContent
            key={file.name}
            value={file.name}
            className="m-0 p-0 focus-visible:outline-none bg-[#0d1117]"
          >
            <ScrollArea className="h-[480px] w-full">
              {file.highlightedHtml ? (
                <div
                  className="w-full p-4 font-mono text-xs leading-relaxed overflow-x-auto [&_pre]:!bg-transparent [&_pre]:!m-0 [&_pre]:!p-0 [&_code]:block [&_code]:w-fit [&_code]:min-w-full"
                  dangerouslySetInnerHTML={{ __html: file.highlightedHtml }}
                />
              ) : (
                <pre className="p-4 font-mono text-xs leading-relaxed text-foreground/90 overflow-x-auto">
                  <code>{file.code}</code>
                </pre>
              )}
            </ScrollArea>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}

export default CodeViewer;
