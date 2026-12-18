import ts from 'typescript';
import { auditFiles, isPrivateEnv, readAuditSource, summarize, type Finding } from './audit-files';

const knownCredential = /(?:\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,}|AIza[A-Za-z0-9_-]{35}|(?:AKIA|ASIA)[A-Z0-9]{16})\b|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----)/;
const sensitiveName = /(?:secret|secret_?access_?key|api_?key|access_?key_?id|access_?token|password|private_?key|signing_?key|bearer_?token)$/i;
const publicFirebaseIdentifier = /^(?:VITE_)?FIREBASE_API_KEY$/i;
const placeholder = /^(?:<[^>]+>|\$\{[A-Z_]+\}|(?:replace|your|example|dummy|fixture|placeholder)(?:[-_ ].*)?)$/i;

function literalCredential(name: string, value: string) {
  return sensitiveName.test(name) && !publicFirebaseIdentifier.test(name)
    && value.trim().length >= 8 && !placeholder.test(value.trim());
}

function sourceFindings(path: string, source: string): Finding[] {
  const findings: Finding[] = [];
  const lines = new Set<number>();
  const flag = (line: number) => {
    if (lines.has(line)) return;
    lines.add(line);
    findings.push({ path, line, rule: 'hardcoded-credential', message: 'Credential-like literal. Move it to trusted server configuration.' });
  };
  for (const [index, line] of source.split(/\r?\n/).entries()) {
    const env = /^\s*([A-Za-z_][\w]*)\s*=\s*(.*)$/.exec(line);
    if (knownCredential.test(line) || (path.includes('.env.') && env?.[1] && env[2]
      && literalCredential(env[1], env[2].trim().replace(/^['"]|['"]$/g, '')))) flag(index + 1);
  }
  const json = path.endsWith('.json');
  if (!json && !/\.[cm]?[jt]sx?$/i.test(path)) return findings;
  const file = json ? ts.parseJsonText(path, source) : ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true);
  function visit(node: ts.Node) {
    if ((ts.isVariableDeclaration(node) || ts.isPropertyAssignment(node)) && node.initializer
      && ts.isStringLiteralLike(node.initializer) && (ts.isIdentifier(node.name) || ts.isStringLiteral(node.name))
      && literalCredential(node.name.text, node.initializer.text)) {
      flag(file.getLineAndCharacterOfPosition(node.initializer.getStart(file)).line + 1);
    }
    ts.forEachChild(node, visit);
  }
  visit(file);
  return findings;
}

export async function checkEnvLeaks(root: string) {
  const inventory = await auditFiles(root);
  const findings: Finding[] = [];
  let scannedFiles = 0;
  for (const path of inventory.paths) {
    if (isPrivateEnv(path)) {
      const tracked = inventory.tracked.has(path);
      findings.push({ path, line: 1, rule: tracked ? 'tracked-private-env' : 'unignored-private-env',
        message: tracked ? 'Private environment file is tracked.' : 'Private environment file is visible to Git.' });
      continue;
    }
    if (/\.(?:[cm]?[jt]sx?|json)$/i.test(path) || /(?:^|\/)\.env\.(?:example|sample|template)$/i.test(path)) {
      if (/(?:^|\/)package-lock\.json$/i.test(path)) continue;
      const source = await readAuditSource(inventory.root, path);
      if (source === null) continue;
      scannedFiles += 1;
      findings.push(...sourceFindings(path, source));
    }
  }
  return summarize(scannedFiles, findings);
}
