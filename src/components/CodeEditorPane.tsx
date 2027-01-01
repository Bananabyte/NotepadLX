import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react';
import {
  Compartment,
  EditorState,
  RangeSet,
  RangeSetBuilder,
  StateEffect,
  StateField,
} from '@codemirror/state';
import {
  Decoration,
  DecorationSet,
  EditorView,
  GutterMarker,
  ViewPlugin,
  ViewUpdate,
  WidgetType,
  crosshairCursor,
  drawSelection,
  dropCursor,
  gutter,
  highlightActiveLine,
  highlightActiveLineGutter,
  highlightSpecialChars,
  highlightWhitespace,
  keymap,
  lineNumbers,
  rectangularSelection,
} from '@codemirror/view';
import {
  copyLineDown,
  defaultKeymap,
  deleteLine,
  history,
  historyKeymap,
  indentWithTab,
  moveLineDown,
  moveLineUp,
  redo,
  selectAll,
  toggleComment,
  undo,
} from '@codemirror/commands';
import {
  bracketMatching,
  foldGutter,
  foldKeymap,
  indentOnInput,
  indentUnit,
} from '@codemirror/language';
import {
  SearchQuery,
  findNext,
  findPrevious,
  highlightSelectionMatches,
  search,
  searchKeymap,
  setSearchQuery,
} from '@codemirror/search';
import {
  autocompletion,
  closeBrackets,
  closeBracketsKeymap,
  completionKeymap,
} from '@codemirror/autocomplete';
import {
  CursorStats,
  EditorSettings,
  EditorTab,
  EolType,
} from '../types/editor';
import { getLanguageExtension } from '../utils/languages';
import { getEditorThemeExtension } from '../utils/themes';
import { countWords } from '../utils/textTransforms';
import { createNotepadAutocompleteSource } from '../utils/autocomplete';

export interface EditorPaneHandle {
  focus: () => void;
  undo: () => void;
  redo: () => void;
  selectAll: () => void;
  duplicateLine: () => void;
  deleteLine: () => void;
  moveLineUp: () => void;
  moveLineDown: () => void;
  toggleComment: () => void;
  gotoLine: (line: number) => void;
  getSelectedText: () => string;
  insertText: (text: string) => void;
  applyTransform: (fn: (text: string) => string) => void;
  findMatch: (
    query: string,
    opts: { caseSensitive: boolean; wholeWord: boolean; regexp: boolean },
    direction: 'next' | 'prev'
  ) => boolean;
  replaceCurrentMatch: (
    query: string,
    replacement: string,
    opts: { caseSensitive: boolean; wholeWord: boolean; regexp: boolean }
  ) => boolean;
  scrollToFraction: (fraction: number) => void;
}

interface CodeEditorPaneProps {
  tab: EditorTab;
  settings: EditorSettings;
  onChangeContent: (tabId: string, content: string) => void;
  onToggleBookmarkLine: (tabId: string, line: number) => void;
  onCursorStats?: (stats: CursorStats) => void;
  onScrollFraction?: (fraction: number, viewportFraction: number) => void;
  onFocus?: () => void;
}

class BookmarkMarker extends GutterMarker {
  eq(other: GutterMarker) {
    return other instanceof BookmarkMarker;
  }
  toDOM() {
    const el = document.createElement('span');
    el.className = 'cm-bookmark-marker';
    el.title = 'Marcador';
    return el;
  }
}

const bookmarkMarkerInstance = new BookmarkMarker();
const setBookmarksEffect = StateEffect.define<number[]>();

function sanitizeBookmarkLines(lines: unknown, maxLines: number): number[] {
  if (!Array.isArray(lines) || maxLines < 1) return [];
  return Array.from(
    new Set(lines.filter((l): l is number => typeof l === 'number' && Number.isInteger(l) && l >= 1 && l <= maxLines))
  ).sort((a, b) => a - b);
}

function buildBookmarkSet(doc: EditorState['doc'], lines: number[]) {
  const unique = sanitizeBookmarkLines(lines, doc.lines);
  if (unique.length === 0) return RangeSet.empty;
  const builder = new RangeSetBuilder<GutterMarker>();
  for (const lineNum of unique) {
    const line = doc.line(lineNum);
    builder.add(line.from, line.from, bookmarkMarkerInstance);
  }
  return builder.finish();
}

const bookmarkField = StateField.define<RangeSet<GutterMarker>>({
  create() {
    return RangeSet.empty;
  },
  update(set, tr) {
    set = set.map(tr.changes);
    for (const effect of tr.effects) {
      if (effect.is(setBookmarksEffect)) {
        set = buildBookmarkSet(tr.state.doc, effect.value);
      }
    }
    return set;
  },
});

class EolWidget extends WidgetType {
  constructor(readonly label: EolType) {
    super();
  }
  eq(other: EolWidget) {
    return other.label === this.label;
  }
  toDOM() {
    const span = document.createElement('span');
    span.className = 'cm-eol-badge';
    span.textContent = this.label;
    return span;
  }
}

function createEolPlugin(eol: EolType) {
  const widget = new EolWidget(eol);
  return ViewPlugin.fromClass(
    class {
      decorations: DecorationSet;
      constructor(view: EditorView) {
        this.decorations = this.build(view);
      }
      update(update: ViewUpdate) {
        if (update.docChanged || update.viewportChanged) {
          this.decorations = this.build(update.view);
        }
      }
      build(view: EditorView) {
        const builder = new RangeSetBuilder<Decoration>();
        for (const { from, to } of view.visibleRanges) {
          let pos = from;
          while (pos <= to) {
            const line = view.state.doc.lineAt(pos);
            if (line.number < view.state.doc.lines) {
              builder.add(line.to, line.to, Decoration.widget({ widget, side: 1 }));
            }
            pos = line.to + 1;
          }
        }
        return builder.finish();
      }
    },
    { decorations: (v) => v.decorations }
  );
}

export const CodeEditorPane = forwardRef<EditorPaneHandle, CodeEditorPaneProps>(
  (
    {
      tab,
      settings,
      onChangeContent,
      onToggleBookmarkLine,
      onCursorStats,
      onScrollFraction,
      onFocus,
    },
    ref
  ) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const viewRef = useRef<EditorView | null>(null);
    const tabIdRef = useRef(tab.id);
    const overwriteRef = useRef(false);
    const callbacksRef = useRef({
      onChangeContent,
      onToggleBookmarkLine,
      onCursorStats,
      onScrollFraction,
      onFocus,
    });
    callbacksRef.current = {
      onChangeContent,
      onToggleBookmarkLine,
      onCursorStats,
      onScrollFraction,
      onFocus,
    };

    const compartments = useRef({
      theme: new Compartment(),
      language: new Compartment(),
      fontSize: new Compartment(),
      wrap: new Compartment(),
      whitespace: new Compartment(),
      lineNumbers: new Compartment(),
      fold: new Compartment(),
      activeLine: new Compartment(),
      brackets: new Compartment(),
      indent: new Compartment(),
      readOnly: new Compartment(),
      closeBrackets: new Compartment(),
      autocomplete: new Compartment(),
    });

    const emitStats = (view: EditorView) => {
      if (!callbacksRef.current.onCursorStats) return;
      const sel = view.state.selection.main;
      const lineObj = view.state.doc.lineAt(sel.head);
      const startLine = view.state.doc.lineAt(sel.from).number;
      const endLine = view.state.doc.lineAt(sel.to).number;
      const docStr = view.state.doc.toString();
      callbacksRef.current.onCursorStats({
        line: lineObj.number,
        column: sel.head - lineObj.from + 1,
        selectionLength: sel.to - sel.from,
        selectedLines: sel.to > sel.from ? endLine - startLine + 1 : 0,
        totalLines: view.state.doc.lines,
        totalChars: view.state.doc.length,
        totalWords: countWords(docStr),
        overwriteMode: overwriteRef.current,
      });
    };

    const emitScroll = (view: EditorView) => {
      if (!callbacksRef.current.onScrollFraction) return;
      const scroller = view.scrollDOM;
      const maxScroll = Math.max(1, scroller.scrollHeight - scroller.clientHeight);
      const fraction = scroller.scrollTop / maxScroll;
      const viewportFraction = Math.min(1, scroller.clientHeight / Math.max(1, scroller.scrollHeight));
      callbacksRef.current.onScrollFraction(fraction, viewportFraction);
    };

    // Initialize CodeMirror instance once
    useEffect(() => {
      if (!containerRef.current) return;
      const c = compartments.current;

      const bookmarkGutter = gutter({
        class: 'cm-bookmark-gutter',
        markers: (v) => v.state.field(bookmarkField),
        initialSpacer: () => bookmarkMarkerInstance,
        domEventHandlers: {
          mousedown(view, line) {
            const lineNum = view.state.doc.lineAt(line.from).number;
            callbacksRef.current.onToggleBookmarkLine(tabIdRef.current, lineNum);
            return true;
          },
        },
      });

      const state = EditorState.create({
        doc: tab.content,
        extensions: [
          bookmarkField,
          bookmarkGutter,
          history(),
          drawSelection(),
          dropCursor(),
          EditorState.allowMultipleSelections.of(true),
          indentOnInput(),
          highlightSpecialChars(),
          rectangularSelection(),
          crosshairCursor(),
          highlightSelectionMatches(),
          search({ top: false }),
          c.autocomplete.of(
            settings.autocomplete
              ? [
                  autocompletion({
                    activateOnTyping: true,
                    maxRenderedOptions: 18,
                  }),
                  EditorState.languageData.of(() => [
                    { autocomplete: createNotepadAutocompleteSource(tab.language) },
                  ]),
                ]
              : []
          ),
          c.closeBrackets.of(settings.autoCloseBrackets ? closeBrackets() : []),
          c.lineNumbers.of(settings.showLineNumbers ? lineNumbers() : []),
          c.fold.of(settings.codeFolding ? foldGutter() : []),
          c.activeLine.of(
            settings.highlightActiveLine ? [highlightActiveLine(), highlightActiveLineGutter()] : []
          ),
          c.brackets.of(settings.bracketMatching ? bracketMatching() : []),
          c.wrap.of(settings.wordWrap ? EditorView.lineWrapping : []),
          c.whitespace.of(
            settings.showWhitespace ? [highlightWhitespace(), createEolPlugin(tab.eol)] : []
          ),
          c.indent.of(
            indentUnit.of(settings.useTabs ? '\t' : ' '.repeat(settings.tabSize))
          ),
          c.readOnly.of(EditorState.readOnly.of(Boolean(tab.readOnly))),
          c.fontSize.of(
            EditorView.theme({
              '.cm-content, .cm-gutters': { fontSize: `${settings.fontSize}px` },
            })
          ),
          c.theme.of(getEditorThemeExtension(settings.colorScheme)),
          c.language.of(getLanguageExtension(tab.language)),
          keymap.of([
            ...closeBracketsKeymap,
            ...defaultKeymap,
            ...searchKeymap,
            ...historyKeymap,
            ...foldKeymap,
            ...completionKeymap,
            indentWithTab,
          ]),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) {
              callbacksRef.current.onChangeContent(
                tabIdRef.current,
                update.state.doc.toString()
              );
            }
            if (update.selectionSet || update.docChanged) {
              emitStats(update.view);
            }
            if (update.geometryChanged || update.docChanged) {
              emitScroll(update.view);
            }
          }),
          EditorView.domEventHandlers({
            focus: () => {
              callbacksRef.current.onFocus?.();
            },
            keydown: (e, view) => {
              if (e.key === 'Insert') {
                overwriteRef.current = !overwriteRef.current;
                emitStats(view);
              }
            },
          }),
        ],
      });

      const view = new EditorView({
        state,
        parent: containerRef.current,
      });

      try {
        view.dispatch({ effects: setBookmarksEffect.of(tab.bookmarks) });
      } catch {
        // Ignore invalid bookmark state on init
      }

      const handleScroll = () => emitScroll(view);
      view.scrollDOM.addEventListener('scroll', handleScroll, { passive: true });

      viewRef.current = view;
      emitStats(view);
      emitScroll(view);

      return () => {
        view.scrollDOM.removeEventListener('scroll', handleScroll);
        view.destroy();
        viewRef.current = null;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Sync document when switching tabs or when external content changes (e.g. transform/reload)
    useEffect(() => {
      const view = viewRef.current;
      if (!view) return;
      const switchedTab = tabIdRef.current !== tab.id;
      tabIdRef.current = tab.id;

      const currentDoc = view.state.doc.toString();
      if (currentDoc !== tab.content) {
        const anchor = switchedTab ? 0 : Math.min(view.state.selection.main.anchor, tab.content.length);
        view.dispatch({
          changes: { from: 0, to: view.state.doc.length, insert: tab.content },
          selection: { anchor },
        });
        if (switchedTab) {
          view.scrollDOM.scrollTop = 0;
        }
        emitStats(view);
        emitScroll(view);
      } else if (switchedTab) {
        emitStats(view);
        emitScroll(view);
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tab.id, tab.content]);

    // Sync bookmarks independently to avoid redundant stats/scroll recomputations
    useEffect(() => {
      const view = viewRef.current;
      if (!view) return;
      try {
        view.dispatch({ effects: setBookmarksEffect.of(tab.bookmarks) });
      } catch {
        // Ignore invalid bookmark state
      }
    }, [tab.id, tab.bookmarks]);

    // Reconfigure language
    useEffect(() => {
      viewRef.current?.dispatch({
        effects: compartments.current.language.reconfigure(getLanguageExtension(tab.language)),
      });
    }, [tab.language]);

    // Reconfigure theme
    useEffect(() => {
      viewRef.current?.dispatch({
        effects: compartments.current.theme.reconfigure(getEditorThemeExtension(settings.colorScheme)),
      });
    }, [settings.colorScheme]);

    // Reconfigure fontSize
    useEffect(() => {
      viewRef.current?.dispatch({
        effects: compartments.current.fontSize.reconfigure(
          EditorView.theme({
            '.cm-content, .cm-gutters': { fontSize: `${settings.fontSize}px` },
          })
        ),
      });
    }, [settings.fontSize]);

    // Reconfigure wrap
    useEffect(() => {
      viewRef.current?.dispatch({
        effects: compartments.current.wrap.reconfigure(
          settings.wordWrap ? EditorView.lineWrapping : []
        ),
      });
    }, [settings.wordWrap]);

    // Reconfigure whitespace + EOL
    useEffect(() => {
      viewRef.current?.dispatch({
        effects: compartments.current.whitespace.reconfigure(
          settings.showWhitespace ? [highlightWhitespace(), createEolPlugin(tab.eol)] : []
        ),
      });
    }, [settings.showWhitespace, tab.eol]);

    // Reconfigure lineNumbers
    useEffect(() => {
      viewRef.current?.dispatch({
        effects: compartments.current.lineNumbers.reconfigure(
          settings.showLineNumbers ? lineNumbers() : []
        ),
      });
    }, [settings.showLineNumbers]);

    // Reconfigure folding
    useEffect(() => {
      viewRef.current?.dispatch({
        effects: compartments.current.fold.reconfigure(
          settings.codeFolding ? foldGutter() : []
        ),
      });
    }, [settings.codeFolding]);

    // Reconfigure activeLine
    useEffect(() => {
      viewRef.current?.dispatch({
        effects: compartments.current.activeLine.reconfigure(
          settings.highlightActiveLine ? [highlightActiveLine(), highlightActiveLineGutter()] : []
        ),
      });
    }, [settings.highlightActiveLine]);

    // Reconfigure brackets
    useEffect(() => {
      viewRef.current?.dispatch({
        effects: compartments.current.brackets.reconfigure(
          settings.bracketMatching ? bracketMatching() : []
        ),
      });
    }, [settings.bracketMatching]);

    // Reconfigure closeBrackets
    useEffect(() => {
      viewRef.current?.dispatch({
        effects: compartments.current.closeBrackets.reconfigure(
          settings.autoCloseBrackets ? closeBrackets() : []
        ),
      });
    }, [settings.autoCloseBrackets]);

    // Reconfigure autocomplete
    useEffect(() => {
      viewRef.current?.dispatch({
        effects: compartments.current.autocomplete.reconfigure(
          settings.autocomplete
            ? [
                autocompletion({
                  activateOnTyping: true,
                  maxRenderedOptions: 18,
                }),
                EditorState.languageData.of(() => [
                  { autocomplete: createNotepadAutocompleteSource(tab.language) },
                ]),
              ]
            : []
        ),
      });
    }, [settings.autocomplete, tab.language]);

    // Reconfigure indent
    useEffect(() => {
      viewRef.current?.dispatch({
        effects: compartments.current.indent.reconfigure(
          indentUnit.of(settings.useTabs ? '\t' : ' '.repeat(settings.tabSize))
        ),
      });
    }, [settings.useTabs, settings.tabSize]);

    useImperativeHandle(ref, () => ({
      focus: () => viewRef.current?.focus(),
      undo: () => {
        if (viewRef.current) {
          undo(viewRef.current);
          viewRef.current.focus();
        }
      },
      redo: () => {
        if (viewRef.current) {
          redo(viewRef.current);
          viewRef.current.focus();
        }
      },
      selectAll: () => {
        if (viewRef.current) {
          selectAll(viewRef.current);
          viewRef.current.focus();
        }
      },
      duplicateLine: () => {
        if (viewRef.current) {
          copyLineDown(viewRef.current);
          viewRef.current.focus();
        }
      },
      deleteLine: () => {
        if (viewRef.current) {
          deleteLine(viewRef.current);
          viewRef.current.focus();
        }
      },
      moveLineUp: () => {
        if (viewRef.current) {
          moveLineUp(viewRef.current);
          viewRef.current.focus();
        }
      },
      moveLineDown: () => {
        if (viewRef.current) {
          moveLineDown(viewRef.current);
          viewRef.current.focus();
        }
      },
      toggleComment: () => {
        if (viewRef.current) {
          toggleComment(viewRef.current);
          viewRef.current.focus();
        }
      },
      gotoLine: (lineNumber: number) => {
        const view = viewRef.current;
        if (!view) return;
        const clamped = Math.max(1, Math.min(view.state.doc.lines, lineNumber));
        const line = view.state.doc.line(clamped);
        view.dispatch({
          selection: { anchor: line.from },
          effects: EditorView.scrollIntoView(line.from, { y: 'center' }),
        });
        view.focus();
      },
      getSelectedText: () => {
        const view = viewRef.current;
        if (!view) return '';
        const { from, to } = view.state.selection.main;
        return from < to ? view.state.sliceDoc(from, to) : '';
      },
      insertText: (text: string) => {
        const view = viewRef.current;
        if (!view) return;
        const { from, to } = view.state.selection.main;
        view.dispatch({
          changes: { from, to, insert: text },
          selection: { anchor: from + text.length },
          effects: EditorView.scrollIntoView(from + text.length, { y: 'center' }),
        });
        view.focus();
      },
      applyTransform: (fn: (text: string) => string) => {
        const view = viewRef.current;
        if (!view) return;
        const { from, to } = view.state.selection.main;
        if (from < to) {
          const selected = view.state.sliceDoc(from, to);
          const next = fn(selected);
          view.dispatch({
            changes: { from, to, insert: next },
            selection: { anchor: from, head: from + next.length },
          });
        } else {
          const full = view.state.doc.toString();
          const next = fn(full);
          if (next !== full) {
            view.dispatch({
              changes: { from: 0, to: full.length, insert: next },
            });
          }
        }
        view.focus();
      },
      findMatch: (query, opts, direction) => {
        const view = viewRef.current;
        if (!view || !query) return false;
        const sq = new SearchQuery({
          search: query,
          caseSensitive: opts.caseSensitive,
          wholeWord: opts.wholeWord,
          regexp: opts.regexp,
        });
        if (!sq.valid) return false;
        view.dispatch({ effects: setSearchQuery.of(sq) });
        const found = direction === 'next' ? findNext(view) : findPrevious(view);
        if (found) {
          view.dispatch({
            effects: EditorView.scrollIntoView(view.state.selection.main.from, {
              y: 'center',
            }),
          });
        }
        return found;
      },
      replaceCurrentMatch: (query, replacement, opts) => {
        const view = viewRef.current;
        if (!view || !query) return false;
        const sq = new SearchQuery({
          search: query,
          replace: replacement,
          caseSensitive: opts.caseSensitive,
          wholeWord: opts.wholeWord,
          regexp: opts.regexp,
        });
        if (!sq.valid) return false;
        const { from, to } = view.state.selection.main;
        const selText = view.state.sliceDoc(from, to);
        try {
          const flags = opts.caseSensitive ? '' : 'i';
          const pattern = opts.regexp
            ? query
            : query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const wrapped = opts.wholeWord ? `\\b(?:${pattern})\\b` : pattern;
          const exactRe = new RegExp(`^(?:${wrapped})$`, flags);
          if (selText && exactRe.test(selText)) {
            const nextText = opts.regexp ? selText.replace(new RegExp(pattern, flags), replacement) : replacement;
            view.dispatch({
              changes: { from, to, insert: nextText },
              selection: { anchor: from + nextText.length },
            });
            view.dispatch({ effects: setSearchQuery.of(sq) });
            findNext(view);
            return true;
          }
        } catch {
          return false;
        }
        view.dispatch({ effects: setSearchQuery.of(sq) });
        return findNext(view);
      },
      scrollToFraction: (fraction: number) => {
        const view = viewRef.current;
        if (!view) return;
        const maxScroll = Math.max(0, view.scrollDOM.scrollHeight - view.scrollDOM.clientHeight);
        view.scrollDOM.scrollTop = Math.max(0, Math.min(1, fraction)) * maxScroll;
      },
    }));

    return <div ref={containerRef} className="h-full w-full overflow-hidden" />;
  }
);

CodeEditorPane.displayName = 'CodeEditorPane';
