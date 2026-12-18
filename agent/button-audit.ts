import ts from 'typescript';
import { auditFiles, isTestSource, readAuditSource, summarize, type Finding } from './audit-files';

type Element = ts.JsxOpeningElement | ts.JsxSelfClosingElement;
const clickAttributes = ['onClick', 'onClickCapture', 'onPointerUp', 'onMouseUp', 'onKeyDown'];

function attribute(node: Element, name: string) {
  return node.attributes.properties.find((prop): prop is ts.JsxAttribute =>
    ts.isJsxAttribute(prop) && prop.name.getText() === name);
}

function expression(node: ts.JsxAttribute | undefined) {
  return node?.initializer && ts.isJsxExpression(node.initializer) ? node.initializer.expression : undefined;
}

function literal(node: ts.JsxAttribute | undefined) {
  if (node?.initializer && ts.isStringLiteral(node.initializer)) return node.initializer.text;
  const value = expression(node);
  if (value && ts.isStringLiteralLike(value)) return value.text;
  return undefined;
}

function dynamicValue(value: ts.Expression | undefined) {
  return value && !ts.isStringLiteralLike(value) && !ts.isNumericLiteral(value)
    && !['undefined', 'null', 'false', 'true'].includes(value.getText());
}

function hasNameAttribute(node: Element, name: string) {
  const property = attribute(node, name);
  return Boolean(literal(property)?.trim() || dynamicValue(expression(property)));
}

function childName(children: readonly ts.JsxChild[]): boolean {
  return children.some((child) => {
    if (ts.isJsxText(child)) return Boolean(child.text.trim());
    if (ts.isJsxExpression(child)) {
      const value = child.expression;
      return Boolean(value && (ts.isStringLiteralLike(value) ? value.text.trim() : dynamicValue(value)));
    }
    if (ts.isJsxFragment(child)) return childName(child.children);
    const opening = ts.isJsxElement(child) ? child.openingElement : child;
    const tag = opening.tagName.getText();
    if (literal(attribute(opening, 'aria-hidden')) === 'true'
      || expression(attribute(opening, 'aria-hidden'))?.kind === ts.SyntaxKind.TrueKeyword || tag === 'svg') return false;
    if (tag === 'img') return hasNameAttribute(opening, 'alt');
    return ts.isJsxElement(child) && childName(child.children);
  });
}

function inspectButtons(path: string, source: string): Finding[] {
  const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const findings: Finding[] = [];
  function visit(node: ts.Node) {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tag = node.tagName.getText();
      const flag = (rule: string, message: string) => {
        findings.push({ path, line: file.getLineAndCharacterOfPosition(node.getStart(file)).line + 1, rule, message });
      };
      const role = literal(attribute(node, 'role'));
      const clickable = clickAttributes.some((name) => attribute(node, name));
      if (tag !== 'button' && (role === 'button' || (clickable && /^[a-z]+$/.test(tag)
        && !['input', 'select', 'textarea', 'summary'].includes(tag) && !(tag === 'a' && attribute(node, 'href'))))) {
        flag('non-native-button', 'Use a semantic button for a non-navigation action.');
      }
      if (tag === 'button') {
        const children = ts.isJsxOpeningElement(node) && ts.isJsxElement(node.parent) ? node.parent.children : [];
        if (!hasNameAttribute(node, 'aria-label') && !hasNameAttribute(node, 'aria-labelledby') && !childName(children)) {
          flag('button-name-missing', 'Give the button visible text or a valid accessible name.');
        }
        const pressed = attribute(node, 'aria-pressed');
        const name = literal(attribute(node, 'aria-label')) ?? children.map((child) => ts.isJsxText(child) ? child.text : '').join('');
        if (!pressed && /^(?:(?:like|liked|unlike|verify|verified)(?:\s|$)|share post by\s)/i.test(name.trim())) {
          flag('missing-aria-pressed', 'Give this feed control an explicit pressed state.');
        }
        const pressedLiteral = literal(pressed);
        const pressedExpression = expression(pressed);
        if (pressed && !(pressedLiteral === 'true' || pressedLiteral === 'false' || pressedLiteral === 'mixed'
          || pressedExpression?.kind === ts.SyntaxKind.TrueKeyword || pressedExpression?.kind === ts.SyntaxKind.FalseKeyword
          || dynamicValue(pressedExpression))) {
          flag('invalid-aria-pressed', 'Use true, false, mixed, or a dynamic pressed state.');
        }
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(file);
  return findings;
}

export async function auditWcagButtons(root: string) {
  const inventory = await auditFiles(root);
  const findings: Finding[] = [];
  let scannedFiles = 0;
  for (const path of inventory.paths) {
    if (!path.startsWith('src/') || !/\.[jt]sx$/i.test(path) || isTestSource(path)) continue;
    const source = await readAuditSource(inventory.root, path);
    if (source === null) continue;
    scannedFiles += 1;
    findings.push(...inspectButtons(path, source));
  }
  return summarize(scannedFiles, findings);
}
