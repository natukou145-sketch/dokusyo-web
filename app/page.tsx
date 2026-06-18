"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import rehypeSlug from "rehype-slug";
import remarkBreaks from "remark-breaks";
import GithubSlugger from "github-slugger";

interface Heading {
  id: string;
  text: string;
  level: number;
}

function extractHeadings(markdown: string): Heading[] {
  const slugger = new GithubSlugger();
  const headings: Heading[] = [];
  for (const line of markdown.split("\n")) {
    const match = line.match(/^(#{1,6})\s+(.+)$/);
    if (match) {
      headings.push({
        id: slugger.slug(match[2].trim()),
        text: match[2].trim(),
        level: match[1].length,
      });
    }
  }
  return headings;
}

export default function Home() {
  const FONT_SIZES = [14, 16, 18, 20, 22];
  const [content, setContent] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");
  const [tocOpen, setTocOpen] = useState(false);
  const [fontSize, setFontSize] = useState(16);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem("dokusyo-font-size");
    if (saved) setFontSize(Number(saved));
  }, []);

  const changeFontSize = useCallback((delta: number) => {
    setFontSize((prev) => {
      const idx = FONT_SIZES.indexOf(prev);
      const next = FONT_SIZES[Math.max(0, Math.min(FONT_SIZES.length - 1, idx + delta))];
      localStorage.setItem("dokusyo-font-size", String(next));
      return next;
    });
  }, []);

  const openFilePicker = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        setContent(ev.target?.result as string);
        setFileName(file.name.replace(/\.(md|txt)$/, ""));
        setTocOpen(false);
        window.scrollTo(0, 0);
      };
      reader.readAsText(file);
      e.target.value = "";
    },
    []
  );

  const scrollTo = useCallback((id: string) => {
    setTocOpen(false);
    requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    });
  }, []);

  const headings = content ? extractHeadings(content) : [];

  // ファイル未選択
  if (!content) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center p-6">
        <h1 className="text-2xl font-bold mb-8">読書ビューア</h1>
        <button
          onClick={openFilePicker}
          className="px-6 py-3 bg-blue-600 text-white rounded-xl text-base font-medium active:bg-blue-700 transition-colors"
        >
          ファイルを選択
        </button>
        <p className="mt-4 text-sm text-gray-500 dark:text-gray-400 text-center">
          iCloudからマークダウンファイルを
          <br />
          選んでください
        </p>
        <input
          ref={fileInputRef}
          type="file"
          accept=".md,.txt"
          onChange={handleFileChange}
          className="hidden"
        />
      </main>
    );
  }

  // ファイル表示
  return (
    <div className="min-h-screen flex flex-col">
      {/* ヘッダー */}
      <header className="sticky top-0 z-20 bg-white/95 dark:bg-gray-950/95 backdrop-blur border-b border-gray-200 dark:border-gray-800">
        <div className="flex items-center h-11 px-3 gap-2">
          <button
            onClick={openFilePicker}
            className="flex-none text-blue-600 dark:text-blue-400 text-sm py-1"
          >
            別のファイル
          </button>
          <h1 className="flex-1 text-sm font-bold truncate text-center">
            {fileName}
          </h1>
          <div className="flex-none flex items-center">
            <button
              onClick={openFilePicker}
              className="w-8 h-8 flex items-center justify-center text-base rounded-full active:bg-gray-100 dark:active:bg-gray-800"
              aria-label="再読み込み"
            >
              ↻
            </button>
            <button
              onClick={() => changeFontSize(-1)}
              disabled={fontSize <= FONT_SIZES[0]}
              className="w-8 h-8 flex items-center justify-center text-xs rounded-full active:bg-gray-100 dark:active:bg-gray-800 disabled:opacity-30"
              aria-label="文字を小さく"
            >
              A-
            </button>
            <button
              onClick={() => changeFontSize(1)}
              disabled={fontSize >= FONT_SIZES[FONT_SIZES.length - 1]}
              className="w-8 h-8 flex items-center justify-center text-sm font-bold rounded-full active:bg-gray-100 dark:active:bg-gray-800 disabled:opacity-30"
              aria-label="文字を大きく"
            >
              A+
            </button>
          </div>
        </div>
      </header>

      {/* 目次 */}
      <div className="sticky top-11 z-10 bg-white/95 dark:bg-gray-950/95 backdrop-blur border-b border-gray-200 dark:border-gray-800">
        <button
          onClick={() => setTocOpen((prev) => !prev)}
          className="w-full px-4 py-2 text-left text-sm font-medium flex items-center gap-1 active:bg-gray-50 dark:active:bg-gray-800"
        >
          <span className="text-xs">{tocOpen ? "▼" : "▶"}</span>
          <span>目次 ({headings.length})</span>
        </button>
        {tocOpen && (
          <nav className="max-h-[45vh] overflow-y-auto px-3 pb-2 border-t border-gray-100 dark:border-gray-800">
            {headings.map((h, i) => (
              <button
                key={i}
                onClick={() => scrollTo(h.id)}
                className="block w-full text-left py-1.5 text-sm text-blue-600 dark:text-blue-400 active:text-blue-800 dark:active:text-blue-300 truncate"
                style={{ paddingLeft: `${(h.level - 1) * 16}px` }}
              >
                {h.text}
              </button>
            ))}
          </nav>
        )}
      </div>

      {/* 本文 */}
      <main className="flex-1 px-4 py-6">
        <article
          className="prose dark:prose-invert max-w-none prose-headings:font-bold prose-p:leading-relaxed prose-p:my-3"
          style={{ fontSize: `${fontSize}px` }}
        >
          <ReactMarkdown remarkPlugins={[remarkBreaks]} rehypePlugins={[rehypeSlug]}>{content}</ReactMarkdown>
        </article>
      </main>

      <input
        ref={fileInputRef}
        type="file"
        accept=".md,.txt"
        onChange={handleFileChange}
        className="hidden"
      />
    </div>
  );
}
