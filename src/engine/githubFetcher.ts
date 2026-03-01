import type { GitHubFile } from '../types';
import { getOfflineFiles } from '../data/offlineCode';

const SOURCE_EXTENSIONS = new Set([
  '.py', '.ts', '.tsx', '.js', '.jsx', '.go', '.rs', '.java', '.rb',
  '.c', '.cpp', '.h', '.hpp', '.swift', '.kt', '.ex', '.exs', '.hs',
  '.ml', '.cs', '.scala', '.lua', '.php', '.sh', '.bash', '.zsh',
  '.vim', '.el', '.clj', '.r', '.sql', '.css', '.scss', '.html',
]);

const EXCLUDED_PATHS = [
  'node_modules/', 'vendor/', 'dist/', 'build/', '.git/',
  '__pycache__/', '.tox/', '.eggs/', 'venv/', '.venv/',
  'test/', 'tests/', 'spec/', '__tests__/',
  '.min.', '.bundle.', '.map',
  'package-lock.json', 'yarn.lock', 'pnpm-lock.yaml',
];

const MIN_FILE_LENGTH = 200;
const MAX_FILE_LENGTH = 3000;

export function parseRepoUrl(url: string): { owner: string; repo: string } | null {
  const cleaned = url.trim().replace(/\/+$/, '');

  // https://github.com/owner/repo or github.com/owner/repo
  const match = cleaned.match(/(?:https?:\/\/)?github\.com\/([^/]+)\/([^/]+)/);
  if (!match) return null;

  return { owner: match[1], repo: match[2].replace(/\.git$/, '') };
}

interface TreeItem {
  path: string;
  type: string;
  size?: number;
}

function getExtension(path: string): string {
  const lastDot = path.lastIndexOf('.');
  if (lastDot === -1) return '';
  return path.slice(lastDot).toLowerCase();
}

function isSourceFile(path: string): boolean {
  const ext = getExtension(path);
  if (!SOURCE_EXTENSIONS.has(ext)) return false;

  const lower = path.toLowerCase();
  for (const excluded of EXCLUDED_PATHS) {
    if (lower.includes(excluded)) return false;
  }

  return true;
}

function shuffle<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function trimCodeContent(content: string): string {
  const lines = content.split('\n');

  let start = 0;
  while (start < lines.length && lines[start].trim() === '') {
    start++;
  }

  let end = lines.length;
  while (end > start && lines[end - 1].trim() === '') {
    end--;
  }

  const trimmedLines = lines.slice(start, end);
  const full = trimmedLines.join('\n');

  if (full.length <= MAX_FILE_LENGTH) return full;

  // Pick a random starting line that leaves enough content
  let charSum = 0;
  let maxStartLine = 0;
  for (let i = 0; i < trimmedLines.length; i++) {
    charSum += trimmedLines[i].length + 1;
    if (full.length - charSum >= MAX_FILE_LENGTH) {
      maxStartLine = i + 1;
    } else {
      break;
    }
  }

  const startLine = Math.floor(Math.random() * (maxStartLine + 1));
  let excerpt = trimmedLines.slice(startLine).join('\n');

  if (excerpt.length > MAX_FILE_LENGTH) {
    excerpt = excerpt.slice(0, MAX_FILE_LENGTH);
    const lastNl = excerpt.lastIndexOf('\n');
    if (lastNl > 0) {
      excerpt = excerpt.slice(0, lastNl);
    }
  }

  return excerpt;
}

export async function fetchRandomFile(
  owner: string,
  repo: string,
  branch = 'main'
): Promise<GitHubFile> {
  // Try main first, then master
  let treeData: { tree: TreeItem[] };
  try {
    treeData = await fetchTree(owner, repo, branch);
  } catch {
    if (branch === 'main') {
      treeData = await fetchTree(owner, repo, 'master');
      branch = 'master';
    } else {
      throw new Error(`Could not fetch file tree for ${owner}/${repo}`);
    }
  }

  const sourceFiles = treeData.tree.filter(
    (item) => item.type === 'blob' && isSourceFile(item.path)
  );

  if (sourceFiles.length === 0) {
    throw new Error(`No source files found in ${owner}/${repo}`);
  }

  // Shuffle and try files until we find one with enough content
  const candidates = shuffle(sourceFiles).slice(0, 10);

  for (const candidate of candidates) {
    try {
      const content = await fetchFileContent(owner, repo, branch, candidate.path);
      const trimmed = trimCodeContent(content);
      if (trimmed.length >= MIN_FILE_LENGTH) {
        return { path: candidate.path, content: trimmed };
      }
    } catch {
      continue;
    }
  }

  // Fallback: concatenate multiple short files
  const combined: string[] = [];
  let combinedPath = '';
  for (const candidate of shuffle(sourceFiles).slice(0, 5)) {
    try {
      const content = await fetchFileContent(owner, repo, branch, candidate.path);
      const trimmed = trimCodeContent(content);
      if (trimmed.length > 50) {
        combined.push(trimmed);
        combinedPath = combinedPath ? `${combinedPath}, ${candidate.path}` : candidate.path;
        if (combined.join('\n\n').length >= MIN_FILE_LENGTH) break;
      }
    } catch {
      continue;
    }
  }

  if (combined.length > 0) {
    return { path: combinedPath, content: combined.join('\n\n') };
  }

  throw new Error(`No files with sufficient content in ${owner}/${repo}`);
}

async function fetchTree(owner: string, repo: string, branch: string): Promise<{ tree: TreeItem[] }> {
  const url = `https://api.github.com/repos/${owner}/${repo}/git/trees/${branch}?recursive=1`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`GitHub API error: ${res.status} ${res.statusText}`);
  }
  return res.json();
}

async function fetchFileContent(owner: string, repo: string, branch: string, path: string): Promise<string> {
  const url = `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${path}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch file: ${res.status}`);
  }
  return res.text();
}

function isBoilerplateLine(line: string): boolean {
  const t = line.trim();
  if (t === '') return true;
  if (t.startsWith('#') && !t.startsWith('#!')) return true;
  if (t.startsWith('//')) return true;
  if (t.startsWith('/*') || t.startsWith('*') || t.startsWith('*/')) return true;
  if (t.startsWith('"""') || t.startsWith("'''")) return true;
  if (/^(import |from |require\(|export \{)/.test(t)) return true;
  if (/^(using |package )/.test(t)) return true;
  return false;
}

function skipBoilerplate(content: string): string {
  const lines = content.split('\n');
  let firstInteresting = 0;

  for (let i = 0; i < lines.length; i++) {
    if (!isBoilerplateLine(lines[i])) {
      firstInteresting = i;
      break;
    }
    firstInteresting = i + 1;
  }

  if (firstInteresting >= lines.length) return content;

  const interesting = lines.slice(firstInteresting);
  const result = interesting.join('\n');
  return result.length >= MIN_FILE_LENGTH ? result : content;
}

export function getOfflineFile(repoUrl: string): GitHubFile | null {
  const files = getOfflineFiles(repoUrl);
  if (!files || files.length === 0) return null;

  const picked = files[Math.floor(Math.random() * files.length)];
  const withoutBoilerplate = skipBoilerplate(picked.content);
  const trimmed = trimCodeContent(withoutBoilerplate);
  if (trimmed.length < MIN_FILE_LENGTH) return null;

  return { path: picked.path, content: trimmed };
}
