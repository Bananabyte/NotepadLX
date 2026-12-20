import { Extension } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { tags as t } from '@lezer/highlight';
import { ColorSchemeId } from '../types/editor';

export interface ThemeOption {
  id: ColorSchemeId;
  label: string;
  isDark: boolean;
  swatch: string;
  accent: string;
}

export const THEME_OPTIONS: ThemeOption[] = [
  { id: 'adwaita-dark', label: 'Adwaita Escuro (Linux)', isDark: true, swatch: '#181a1d', accent: '#2ec27e' },
  { id: 'npp-light', label: 'Clássico Claro (N++)', isDark: false, swatch: '#ffffff', accent: '#1d8348' },
  { id: 'monokai', label: 'Obsidian / Monokai', isDark: true, swatch: '#22231e', accent: '#a6e22e' },
  { id: 'nord', label: 'Nord', isDark: true, swatch: '#242933', accent: '#88c0d0' },
  { id: 'solarized-light', label: 'Solarized Claro', isDark: false, swatch: '#fdf6e3', accent: '#2aa198' },
];

export function isSchemeDark(id: ColorSchemeId): boolean {
  return THEME_OPTIONS.find((x) => x.id === id)?.isDark ?? true;
}

function makeBaseTheme(opts: {
  dark: boolean;
  bg: string;
  fg: string;
  caret: string;
  selection: string;
  activeLine: string;
  gutterBg: string;
  gutterFg: string;
  gutterActiveFg: string;
  gutterBorder: string;
}) {
  return EditorView.theme(
    {
      '&': {
        backgroundColor: opts.bg,
        color: opts.fg,
        height: '100%',
      },
      '.cm-content': {
        caretColor: opts.caret,
        padding: '10px 0 40px 0',
      },
      '.cm-cursor, .cm-dropCursor': {
        borderLeftColor: opts.caret,
        borderLeftWidth: '2px',
      },
      '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection': {
        backgroundColor: opts.selection,
      },
      '.cm-activeLine': {
        backgroundColor: opts.activeLine,
      },
      '.cm-gutters': {
        backgroundColor: opts.gutterBg,
        color: opts.gutterFg,
        borderRight: `1px solid ${opts.gutterBorder}`,
      },
      '.cm-activeLineGutter': {
        backgroundColor: opts.activeLine,
        color: opts.gutterActiveFg,
        fontWeight: '600',
      },
      '.cm-foldPlaceholder': {
        backgroundColor: opts.gutterBg,
        border: `1px solid ${opts.gutterBorder}`,
        color: opts.gutterActiveFg,
        borderRadius: '3px',
        padding: '0 4px',
        margin: '0 2px',
      },
      '.cm-tooltip': {
        backgroundColor: opts.gutterBg,
        border: `1px solid ${opts.gutterBorder}`,
        color: opts.fg,
      },
    },
    { dark: opts.dark }
  );
}

const adwaitaHighlight = HighlightStyle.define([
  { tag: t.keyword, color: '#ff7b72', fontWeight: '500' },
  { tag: [t.name, t.deleted, t.character, t.macroName], color: '#d8dee9' },
  { tag: [t.function(t.variableName), t.labelName], color: '#79c0ff' },
  { tag: [t.color, t.constant(t.name), t.standard(t.name)], color: '#d2a8ff' },
  { tag: [t.definition(t.name), t.separator], color: '#e6e9ee' },
  { tag: [t.typeName, t.className, t.number, t.changed, t.annotation, t.modifier, t.self, t.namespace], color: '#ffa657' },
  { tag: [t.operator, t.operatorKeyword, t.url, t.escape, t.regexp, t.link, t.special(t.string)], color: '#7ee787' },
  { tag: [t.meta, t.comment], color: '#7c8491', fontStyle: 'italic' },
  { tag: t.strong, fontWeight: 'bold' },
  { tag: t.emphasis, fontStyle: 'italic' },
  { tag: t.heading, fontWeight: 'bold', color: '#79c0ff' },
  { tag: [t.atom, t.bool, t.special(t.variableName)], color: '#ff9b70' },
  { tag: [t.processingInstruction, t.string, t.inserted], color: '#8ee59b' },
  { tag: t.propertyName, color: '#a5d6ff' },
  { tag: t.tagName, color: '#7ee787' },
  { tag: t.attributeName, color: '#ffa657' },
  { tag: t.invalid, color: '#ff6b6b', textDecoration: 'underline' },
]);

const nppLightHighlight = HighlightStyle.define([
  { tag: t.keyword, color: '#0000ff', fontWeight: '600' },
  { tag: [t.name, t.deleted, t.character, t.macroName], color: '#1f2328' },
  { tag: [t.function(t.variableName), t.labelName], color: '#0550ae' },
  { tag: [t.color, t.constant(t.name), t.standard(t.name)], color: '#6f42c1' },
  { tag: [t.typeName, t.className], color: '#800080', fontWeight: '500' },
  { tag: t.number, color: '#d14c00' },
  { tag: [t.operator, t.operatorKeyword], color: '#000080' },
  { tag: [t.meta, t.comment], color: '#008000', fontStyle: 'italic' },
  { tag: [t.atom, t.bool], color: '#0000cc' },
  { tag: [t.string, t.inserted], color: '#808080' },
  { tag: t.special(t.string), color: '#a31515' },
  { tag: t.propertyName, color: '#800040' },
  { tag: t.tagName, color: '#0000cc', fontWeight: '600' },
  { tag: t.attributeName, color: '#cc0000' },
  { tag: t.heading, color: '#1d8348', fontWeight: '700' },
  { tag: t.strong, fontWeight: 'bold' },
  { tag: t.emphasis, fontStyle: 'italic' },
  { tag: t.invalid, color: '#cf222e', textDecoration: 'underline' },
]);

const monokaiHighlight = HighlightStyle.define([
  { tag: t.keyword, color: '#f92672' },
  { tag: [t.function(t.variableName), t.labelName], color: '#a6e22e' },
  { tag: [t.typeName, t.className], color: '#66d9ef', fontStyle: 'italic' },
  { tag: [t.number, t.bool, t.atom], color: '#ae81ff' },
  { tag: [t.string, t.inserted], color: '#e6db74' },
  { tag: [t.meta, t.comment], color: '#75715e', fontStyle: 'italic' },
  { tag: t.operator, color: '#f92672' },
  { tag: t.propertyName, color: '#66d9ef' },
  { tag: t.tagName, color: '#f92672' },
  { tag: t.attributeName, color: '#a6e22e' },
  { tag: t.heading, color: '#a6e22e', fontWeight: '700' },
  { tag: t.strong, fontWeight: 'bold' },
  { tag: t.emphasis, fontStyle: 'italic' },
]);

const nordHighlight = HighlightStyle.define([
  { tag: t.keyword, color: '#81a1c1', fontWeight: '500' },
  { tag: [t.function(t.variableName), t.labelName], color: '#88c0d0' },
  { tag: [t.typeName, t.className], color: '#8fbcbb' },
  { tag: [t.number, t.bool, t.atom], color: '#b48ead' },
  { tag: [t.string, t.inserted], color: '#a3be8c' },
  { tag: [t.meta, t.comment], color: '#616e88', fontStyle: 'italic' },
  { tag: t.operator, color: '#81a1c1' },
  { tag: t.propertyName, color: '#8fbcbb' },
  { tag: t.tagName, color: '#81a1c1' },
  { tag: t.attributeName, color: '#8fbcbb' },
  { tag: t.heading, color: '#88c0d0', fontWeight: '700' },
]);

const solarizedLightHighlight = HighlightStyle.define([
  { tag: t.keyword, color: '#859900', fontWeight: '600' },
  { tag: [t.function(t.variableName), t.labelName], color: '#268bd2' },
  { tag: [t.typeName, t.className], color: '#b58900' },
  { tag: [t.number, t.bool, t.atom], color: '#d33682' },
  { tag: [t.string, t.inserted], color: '#2aa198' },
  { tag: [t.meta, t.comment], color: '#93a1a1', fontStyle: 'italic' },
  { tag: t.operator, color: '#859900' },
  { tag: t.propertyName, color: '#268bd2' },
  { tag: t.tagName, color: '#268bd2' },
  { tag: t.attributeName, color: '#b58900' },
  { tag: t.heading, color: '#cb4b16', fontWeight: '700' },
]);

export function getEditorThemeExtension(scheme: ColorSchemeId): Extension[] {
  switch (scheme) {
    case 'npp-light':
      return [
        makeBaseTheme({
          dark: false,
          bg: '#ffffff',
          fg: '#1f2328',
          caret: '#000000',
          selection: 'rgba(29, 131, 72, 0.2)',
          activeLine: 'rgba(232, 240, 254, 0.65)',
          gutterBg: '#f3f4f6',
          gutterFg: '#6e7781',
          gutterActiveFg: '#1f2328',
          gutterBorder: '#d8dee4',
        }),
        syntaxHighlighting(nppLightHighlight),
      ];
    case 'monokai':
      return [
        makeBaseTheme({
          dark: true,
          bg: '#22231e',
          fg: '#f8f8f2',
          caret: '#f8f8f0',
          selection: 'rgba(166, 226, 46, 0.2)',
          activeLine: 'rgba(255, 255, 255, 0.045)',
          gutterBg: '#1c1d18',
          gutterFg: '#75715e',
          gutterActiveFg: '#f8f8f2',
          gutterBorder: '#34362e',
        }),
        syntaxHighlighting(monokaiHighlight),
      ];
    case 'nord':
      return [
        makeBaseTheme({
          dark: true,
          bg: '#242933',
          fg: '#d8dee9',
          caret: '#eceff4',
          selection: 'rgba(136, 192, 208, 0.24)',
          activeLine: 'rgba(236, 239, 244, 0.045)',
          gutterBg: '#1f242d',
          gutterFg: '#616e88',
          gutterActiveFg: '#e5e9f0',
          gutterBorder: '#333a47',
        }),
        syntaxHighlighting(nordHighlight),
      ];
    case 'solarized-light':
      return [
        makeBaseTheme({
          dark: false,
          bg: '#fdf6e3',
          fg: '#586e75',
          caret: '#073642',
          selection: 'rgba(42, 161, 152, 0.2)',
          activeLine: '#eee8d5',
          gutterBg: '#eee8d5',
          gutterFg: '#93a1a1',
          gutterActiveFg: '#073642',
          gutterBorder: '#ded6c0',
        }),
        syntaxHighlighting(solarizedLightHighlight),
      ];
    case 'adwaita-dark':
    default:
      return [
        makeBaseTheme({
          dark: true,
          bg: '#181a1d',
          fg: '#e6e9ee',
          caret: '#2ec27e',
          selection: 'rgba(46, 194, 126, 0.22)',
          activeLine: 'rgba(255, 255, 255, 0.04)',
          gutterBg: '#1e2125',
          gutterFg: '#6f7785',
          gutterActiveFg: '#e6e9ee',
          gutterBorder: '#2c3138',
        }),
        syntaxHighlighting(adwaitaHighlight),
      ];
  }
}
