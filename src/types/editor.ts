export type LanguageId =
  | 'plaintext'
  | 'javascript'
  | 'typescript'
  | 'python'
  | 'bash'
  | 'cpp'
  | 'html'
  | 'css'
  | 'json'
  | 'sql'
  | 'xml'
  | 'yaml'
  | 'markdown'
  | 'rust'
  | 'go'
  | 'php'
  | 'ini'
  | 'dockerfile';

export type EolType = 'LF' | 'CRLF' | 'CR';

export type EncodingType = 'UTF-8' | 'UTF-8-BOM' | 'ISO-8859-1' | 'ASCII';

export type ColorSchemeId =
  | 'adwaita-dark'
  | 'npp-light'
  | 'monokai'
  | 'nord'
  | 'solarized-light';

export type SidebarTab = 'files' | 'workspace' | 'functions' | 'bookmarks' | 'search' | 'ftp';

export type FtpProtocol = 'sftp' | 'ftps' | 'ftp';

export interface FtpProfile {
  id: string;
  name: string;
  protocol: FtpProtocol;
  host: string;
  port: number;
  username: string;
  initialPath: string;
}

export interface FtpCredentials {
  password: string;
  privateKey?: string;
}

export interface FtpEntry {
  name: string;
  path: string;
  type: 'file' | 'dir' | 'link';
  size: number;
  modifyTime: number | null;
}

export interface RemoteFileRef {
  profileId: string;
  profileName: string;
  protocol: FtpProtocol;
  host: string;
  port: number;
  username: string;
  remotePath: string;
}

export interface WorkspaceFileRef {
  workspaceId: string;
  workspaceKind: 'disk' | 'local' | 'readonly';
  path: string; // POSIX-style relative path inside the workspace, e.g. "src/index.ts"
}

export interface WorkspaceNode {
  name: string;
  path: string; // Relative POSIX path inside workspace
  kind: 'file' | 'dir';
  children?: WorkspaceNode[];
}

export interface LocalWorkspace {
  id: string;
  name: string;
  folders: string[]; // Relative POSIX paths of all folders (including empty ones)
  files: Record<string, string>; // Map of relative POSIX file path -> text content
  createdAt: number;
  updatedAt: number;
}

export interface EditorTab {
  id: string;
  name: string;
  content: string;
  savedContent: string;
  language: LanguageId;
  eol: EolType;
  encoding: EncodingType;
  bookmarks: number[]; // 1-indexed line numbers
  readOnly?: boolean;
  filePath?: string;
  remote?: RemoteFileRef;
  workspace?: WorkspaceFileRef;
  lastModified: number;
}

export interface EditorSettings {
  colorScheme: ColorSchemeId;
  fontSize: number; // px (9–32)
  tabSize: number; // 2, 4, 8
  useTabs: boolean;
  wordWrap: boolean;
  showWhitespace: boolean;
  showLineNumbers: boolean;
  showToolbar: boolean;
  showSidebar: boolean;
  sidebarTab: SidebarTab;
  showMinimap: boolean;
  showStatusBar: boolean;
  highlightActiveLine: boolean;
  bracketMatching: boolean;
  codeFolding: boolean;
  autoCloseBrackets: boolean;
  autocomplete: boolean;
}

export interface CursorStats {
  line: number;
  column: number;
  selectionLength: number;
  selectedLines: number;
  totalLines: number;
  totalChars: number;
  totalWords: number;
  overwriteMode: boolean;
}

export interface FunctionSymbol {
  name: string;
  kind: 'função' | 'classe' | 'seção' | 'chave' | 'tabela' | 'seletor';
  line: number;
}

export interface SearchMatch {
  tabId: string;
  tabName: string;
  line: number;
  column: number;
  preview: string;
  matchText: string;
}

export type MacroActionType =
  | 'trimTrailing'
  | 'removeEmptyLines'
  | 'removeDuplicateLines'
  | 'sortAsc'
  | 'sortDesc'
  | 'toUpper'
  | 'toLower'
  | 'toTitle'
  | 'tabsToSpaces'
  | 'spacesToTabs'
  | 'formatJson'
  | 'minifyJson'
  | 'joinLines'
  | 'duplicateLine'
  | 'deleteLine'
  | 'toggleComment'
  | 'convertEolLF'
  | 'convertEolCRLF';

export interface RecordedMacro {
  name: string;
  actions: MacroActionType[];
  createdAt: number;
}

export type DialogMode =
  | null
  | 'find'
  | 'replace'
  | 'findInFiles'
  | 'gotoLine'
  | 'stats'
  | 'hashUuid'
  | 'shortcuts'
  | 'about'
  | 'renameTab'
  | 'diff'
  | 'confirmClose'
  | 'createWorkspace';

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'info' | 'success' | 'warning' | 'error';
}
