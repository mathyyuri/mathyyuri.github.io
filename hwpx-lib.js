// Auto-extracted from studentnote.html — shared HWPX parsing/rendering
// core used by both studentnote.html (오답노트 생성) and problembank.html
// (업로드 사전검증). Keep in sync by re-running
// scratchpad/extract_lib.js after any change to the corresponding
// function in studentnote.html — do not let the two drift.

// problembank.html의 "문제 수정"(직접 타이핑, renderEditedText 참고)에서
// "선분 AB"를 표시하려다 \overline{AB} 대신 실수로 \A, \B처럼 점 이름
// 앞에 백슬래시를 붙이는 경우가 실제로 확인됨(원장님 리포트) — KaTeX엔
// \A/\B 같은 명령이 없어서 그 자리 전체가 빨간 오류로 깨져 보였다.
// \A~\Z(대문자 점 이름은 이 사이트에서 항상 이렇게 씀)를 그냥 그 글자
// 자신으로 렌더링되게 미리 정의해두면, 이런 실수를 했을 때도 의도한
// 대로("점 A") 조용히 정상 표시된다 — \alpha 등 그리스 문자 명령과는
// 철자가 전혀 겹치지 않아 다른 실수를 가리는 부작용도 없다. 소문자
// a~z는 등록하지 않는다 — HWP 원본 변환기(convertHwpEquationToLatex)가
// 실제로 \rm 접두사 등에 소문자를 쓰는 경우가 있어 겹칠 위험이 있고,
// 실제로 확인된 실수 사례는 전부 대문자 점 이름이었다.
const KATEX_SAFE_MACROS = (() => {
  const m = {};
  for (let i = 65; i <= 90; i++) { const ch = String.fromCharCode(i); m['\\' + ch] = ch; }
  return m;
})();

function findTopLevelBlocks(xml, tagName) {
  const blocks = [];
  let depth = 0, start = -1;
  const tokenRe = new RegExp(`<${tagName}\\b[^>]*?/>|<${tagName}\\b[^>]*?>|</${tagName}>`, 'g');
  let m;
  const closeTag = `</${tagName}>`;
  while ((m = tokenRe.exec(xml)) !== null) {
    const tok = m[0];
    if (tok.endsWith('/>')) continue;
    if (tok === closeTag) {
      if (depth > 0) {
        depth--;
        if (depth === 0) blocks.push({ start, end: m.index + tok.length, text: xml.slice(start, m.index + tok.length) });
      }
    } else {
      if (depth === 0) start = m.index;
      depth++;
    }
  }
  return blocks;
}

function stripTags(s) { return s.replace(/<[^>]+>/g, ''); }

// The endnote's own auto-numbering marker (its "1)" reference label) is a
// <hp:ctrl><hp:autoNum .../></hp:ctrl> tied to that ORIGINAL location —
// copying it onto the quick-answer page (which already has its own "N번"
// label) would duplicate/misplace that marker, so strip just that ctrl and
// keep everything else (the actual answer text/equation) intact.
function stripAutoNumCtrls(runXml) {
  const ctrls = findTopLevelBlocks(runXml, 'hp:ctrl');
  let out = runXml;
  for (const c of ctrls) {
    if (c.text.includes('<hp:autoNum')) out = out.replace(c.text, '');
  }
  return out;
}

// A run's own <hp:ctrl> can wrap an entire <hp:endNote> (or footnote/header/
// footer) subtree, which itself contains ordinary <hp:t>/<hp:equation> —
// e.g. the endnote's "[정답] ② ... [풀이] ..." answer text. Since
// extractOrderedChildren just scans the WHOLE run string for those tags
// regardless of nesting depth, an unstripped ctrl leaks the endnote's
// answer/explanation text into the visible question body, ahead of the
// question's own real text. Ctrl-wrapped content is never part of a
// question's visible body, so it's dropped wholesale before extraction
// (the endnote's own content is separately pulled via
// extractQuickAnswerXml/extractEndnoteFullBodyXml for the answer/
// explanation sections).
function stripCtrlBlocks(runXml) {
  const ctrls = findTopLevelBlocks(runXml, 'hp:ctrl');
  let out = runXml;
  for (const c of ctrls) out = out.replace(c.text, '');
  return out;
}

// "그냥 복붙" — copy the endnote's own first NON-BLANK line (a paragraph
// inside its <hp:subList>) verbatim, AS REAL CONTENT — including any
// <hp:equation> objects, not just their stripped text, so a rendered
// fraction/coordinate pair shows as an actual equation instead of raw
// script syntax. Returns the paragraph's inner <hp:run> XML (unwrapped —
// caller embeds it directly into its own paragraph).
function extractQuickAnswerXml(blockXml) {
  // NOT indexOf('<hp:endNote') — that also matches the unrelated
  // document-wide <hp:endNotePr> (endnote FORMATTING definition, appears
  // once per document) whenever it precedes the real instance in this
  // block. Only broke question 1 (the only block starting from the very
  // top of the section, where that boilerplate lives).
  const enMatch = blockXml.match(/<hp:endNote\s+number=/);
  if (!enMatch) return '';
  const subListIdx = blockXml.indexOf('<hp:subList', enMatch.index);
  if (subListIdx === -1) return '';
  const closeRe = /<hp:subList\b[^>]*?\/>|<hp:subList\b[^>]*?>|<\/hp:subList>/g;
  closeRe.lastIndex = subListIdx;
  let depth = 0, m, subListEnd = -1;
  while ((m = closeRe.exec(blockXml)) !== null) {
    const tok = m[0];
    if (tok.endsWith('/>')) continue;
    if (tok === '</hp:subList>') { depth--; if (depth === 0) { subListEnd = m.index + tok.length; break; } }
    else depth++;
  }
  if (subListEnd === -1) return '';
  const subListXml = blockXml.slice(subListIdx, subListEnd);
  const paras = findTopLevelBlocks(subListXml, 'hp:p');
  for (const p of paras) {
    // "수식입니다." is just an equation's generic alt-text label ("this is
    // an equation"), not part of the actual content — pure noise here for
    // deciding whether this paragraph counts as blank.
    const stripped = stripTags(p.text).replace(/수식입니다\./g, '').replace(/\s+/g, ' ').trim();
    if (!stripped) continue;
    const runs = findTopLevelBlocks(p.text, 'hp:run');
    return runs.map(r => stripAutoNumCtrls(r.text)).join('');
  }
  return '';
}

// Like extractQuickAnswerXml, but returns the endnote's ENTIRE subList
// content (every paragraph, not just the first non-blank one) — used for
// the HTML export's 해설(explanation) section, since HTML has no
// equivalent to HWP's own "auto-collect every endnote at the document
// end" feature; that page is built explicitly from this instead.
function extractEndnoteFullBodyXml(blockXml) {
  const enMatch = blockXml.match(/<hp:endNote\s+number=/);
  if (!enMatch) return '';
  const subListIdx = blockXml.indexOf('<hp:subList', enMatch.index);
  if (subListIdx === -1) return '';
  const closeRe = /<hp:subList\b[^>]*?\/>|<hp:subList\b[^>]*?>|<\/hp:subList>/g;
  closeRe.lastIndex = subListIdx;
  let depth = 0, m, subListEnd = -1;
  while ((m = closeRe.exec(blockXml)) !== null) {
    const tok = m[0];
    if (tok.endsWith('/>')) continue;
    if (tok === '</hp:subList>') { depth--; if (depth === 0) { subListEnd = m.index + tok.length; break; } }
    else depth++;
  }
  if (subListEnd === -1) return '';
  const subListXml = blockXml.slice(subListIdx, subListEnd);
  const paras = findTopLevelBlocks(subListXml, 'hp:p');
  return paras.map(p => stripAutoNumCtrls(p.text)).join('');
}

// ---------- HWP 콘텐츠 → HTML 변환 (오답노트 HTML 내보내기용) ----------
// HWP 수식 편집기 스크립트는 troff/eqn 계열 문법을 쓴다 — LEFT(/RIGHT),
// over(분수), sqrt/bar/hat/vec(단항 함수, 다음 원자에 적용), rm/it(글꼴
// 모드 전환, 렌더링에는 큰 영향 없어 생략), 그리스 문자·부등호 등은
// 영문 키워드. 실제 파일 1500개 수식 스크립트로 검증한 변환기.
function findAtomBefore(str, pos) {
  let i = pos;
  while (i > 0 && /\s/.test(str[i - 1])) i--;
  const end = i;
  if (i > 0 && str[i - 1] === '}') {
    let depth = 1, j = i - 2;
    while (j >= 0 && depth > 0) {
      if (str[j] === '}') depth++;
      else if (str[j] === '{') depth--;
      j--;
    }
    i = j + 1;
    // A trailing {...} is often just a sub/superscript group tacked onto
    // a preceding identifier ("y_{1}"), OR the argument of an already-
    // converted \command{...} ("\boxed{(나)}") — absorb the identifier/
    // _/^ chars (and a leading backslash, for the command case) directly
    // before it too, so the WHOLE thing becomes the operand instead of
    // just the bare "{1}"/"{(나)}".
    while (i > 0 && /[A-Za-z0-9_^]/.test(str[i - 1])) i--;
    if (i > 0 && str[i - 1] === '\\') i--;
    return [i, str.slice(i, end)];
  }
  if (i > 0 && str[i - 1] === ')') {
    let depth = 1, j = i - 2;
    while (j >= 0 && depth > 0) {
      if (str[j] === ')') depth++;
      else if (str[j] === '(') depth--;
      j--;
    }
    return [j + 1, str.slice(j + 1, end)];
  }
  let j = i;
  while (j > 0 && !/\s/.test(str[j - 1]) && !'{}()'.includes(str[j - 1])) j--;
  return [j, str.slice(j, end)];
}

// Consumes one atom starting at str[i] (no leading whitespace) — a {...}
// group, a (...) group, or an already-converted \command optionally
// followed directly by one or more {...} argument groups — and returns
// the position right after it.
function consumeAtomForward(str, i) {
  if (str[i] === '\\') {
    let j = i + 1;
    while (j < str.length && /[A-Za-z]/.test(str[j])) j++;
    while (str[j] === '{') j = consumeAtomForward(str, j);
    return j;
  }
  if (str[i] === '{' || str[i] === '(') {
    const open = str[i], close = open === '{' ? '}' : ')';
    let depth = 1, j = i + 1;
    while (j < str.length && depth > 0) {
      if (str[j] === open) depth++;
      else if (str[j] === close) depth--;
      j++;
    }
    return j;
  }
  return i + 1;
}

function findAtomAfter(str, pos) {
  let i = pos;
  while (i < str.length && /\s/.test(str[i])) i++;
  // {...}/(...) groups and \command{...} are each a single atom on their
  // own (confirmed bug otherwise: a bare-run scan doesn't stop at "(" or
  // ")", so "box(나)cdoty_" got swept up as box's WHOLE argument instead
  // of just "(나)").
  if (str[i] === '{' || str[i] === '(' || str[i] === '\\') {
    const end = consumeAtomForward(str, i);
    return [end, str.slice(i, end)];
  }
  // Bare run (no enclosing group) — e.g. the "2+\boxed{(나)}" in
  // "over 2+box (나)" once box has already become \boxed{(나)}. Runs
  // until whitespace or a bare brace/paren, but a \command encountered
  // MID-RUN is consumed as one step (command name + its own {...} args)
  // rather than stopping at its opening "{", so the run keeps going
  // past it instead of leaving the command's argument stranded outside.
  let j = i;
  while (j < str.length && !/\s/.test(str[j]) && str[j] !== '{' && str[j] !== '}' && str[j] !== '(' && str[j] !== ')') {
    j = str[j] === '\\' ? consumeAtomForward(str, j) : j + 1;
  }
  return [j, str.slice(i, j)];
}

function stripOuterBraces(s) {
  s = s.trim();
  if (s.startsWith('{') && s.endsWith('}')) return s.slice(1, -1);
  return s;
}

// "A over B" -> "\dfrac{A}{B}" — operand boundaries are brace-group-aware
// (so nested fractions inside a numerator/denominator resolve correctly)
// via findAtomBefore/After, not naive whitespace splitting. \dfrac (not
// \frac) specifically — inline math defaults to "textstyle", which KaTeX
// (matching real LaTeX) shrinks \frac's numerator/denominator down a
// size; \dfrac forces the same full-size rendering a displayed equation
// would get, while leaving exponents/subscripts (a separate, always-small
// "script style") untouched.
function resolveOverFractions(script) {
  let s = script;
  let guard = 0;
  while (guard++ < 300) {
    const m = s.match(/(?<![A-Za-z])over(?![A-Za-z])/);
    if (!m) break;
    const idx = m.index;
    const [leftStart] = findAtomBefore(s, idx);
    const leftRaw = s.slice(leftStart, idx);
    const afterOver = idx + 4;
    const [rightEnd, rightRaw] = findAtomAfter(s, afterOver);
    const left = stripOuterBraces(leftRaw);
    const right = stripOuterBraces(rightRaw);
    s = s.slice(0, leftStart) + `{\\dfrac{${left}}{${right}}}` + s.slice(rightEnd);
  }
  return s;
}

// Unary keyword (sqrt/bar/hat/...) applies to the NEXT atom only. The
// "(?<!\\)" guard is essential — without it, the regex would keep
// re-matching the "sqrt"/"bar" substring inside the \sqrt{...}/\bar{...}
// text this function just inserted, growing backslashes forever.
function applyUnary(s, keyword, latexCmd, caseInsensitive, loose) {
  // Both \b's matter for MOST of these — "dot" without the leading one
  // would also match inside "cdot" (HWP's \cdot keyword), corrupting it
  // into "c" + a dot-accent. sqrt/bar/root are safe to drop BOTH for (no
  // other keyword contains them as a substring) and confirmed NEED to —
  // HWP glues a coefficient directly onto them on one side ("3barBC",
  // "7root3") AND glues the following argument directly onto them with
  // no space on the other ("barBC" itself has no boundary between "bar"
  // and "BC" either, both being letters) — \b can't fire between two
  // \w characters (digit-letter OR letter-letter) on either side, so
  // \bbar\b / \broot\b never matched glued cases like this at all.
  const lead = loose ? '' : '\\b';
  const trail = loose ? '' : '\\b';
  const re = new RegExp('(?<!\\\\)' + lead + keyword + trail, caseInsensitive ? 'i' : '');
  let guard = 0;
  while (guard++ < 300) {
    const m = s.match(re);
    if (!m) break;
    const idx = m.index;
    const after = idx + keyword.length;
    const [end, argRaw] = findAtomAfter(s, after);
    const arg = stripOuterBraces(argRaw);
    s = s.slice(0, idx) + `${latexCmd}{${arg}}` + s.slice(end);
  }
  return s;
}

// vec(벡터 화살표)는 applyUnary 로 다루지 않는다 — 실제 교재에는 "vecAB"·"veca"·
// "VEC OB'"·"2vecPB"·"vecOA=vecOB" 처럼 붙여 쓰거나 대문자로 쓴 것이 아주 많아서
// \b 로 찾으면 "vec" 글자가 그대로 남거나, 뒤 심볼 치환에서 "vecAP"가
// "ve\cap" 로 쪼개진다(기하 교재 확인). 그래서 어디에 붙어 있든 찾고, 화살표를
// 씌울 이름(점 이름 AB·A'·P_{1}Q, 소문자 a·e_1, 0)만큼만 정확히 잘라 낸다.
const VEC_STOP = /^(?:vec|times|cdot|bul|perp|over|prime|rarrow|left|right)/i;
const VEC_SUFFIX = /^(?:'+|prime|_\s*(?:\{[^{}]*\}|[A-Za-z0-9]))/i;
const VEC_GREEK = /^(?:alpha|beta|gamma|delta|epsilon|theta|lambda|omega|mu|pi)(?![a-z])/i;

// 이름 하나의 길이(이름이 아니면 0)
function vecNameLength(rest) {
  const greek = rest.match(VEC_GREEK);
  if (greek) return greek[0].length;
  if (/^0(?![0-9A-Za-z])/.test(rest)) return 1;
  // 대문자(점 이름)와 소문자(벡터 이름)는 섞지 않는다
  const letter = /^[A-Z]/.test(rest) ? /^[A-Z]/ : /^[a-z]/.test(rest) ? /^[a-z]/ : null;
  if (!letter) return 0;
  let n = 0;
  while (n < rest.length) {
    const tail = rest.slice(n);
    const suffix = n && tail.match(VEC_SUFFIX);
    if (suffix) { n += suffix[0].length; continue; }
    if (!letter.test(tail) || (n && VEC_STOP.test(tail))) break;
    n++;
  }
  return n;
}

function resolveVec(script) {
  // "{5} over {6vec} {AB}" 처럼 vec 만 앞 묶음 끝에 남은 것은 뒤 묶음으로 옮김
  let s = script.replace(/vec\s*\}(\s*)\{/gi, '}$1vec{'), from = 0, guard = 0;
  while (guard++ < 500) {
    const re = /vec/gi;
    re.lastIndex = from;
    const m = re.exec(s);
    if (!m) break;
    const idx = m.index;
    from = idx + 3;
    // 이미 \vec 이거나 \text{...}(따옴표 글자) 안이면 그대로
    if (s[idx - 1] === '\\' || /\\text\{[^{}]*$/.test(s.slice(0, idx))) continue;
    let i = idx + 3;
    const skip = () => { while (i < s.length && /[\s~]/.test(s[i])) i++; };
    skip();
    // "vec rmAB"·"vec it a" 의 글꼴 지정은 이름과 함께 안으로(뒤에서 지워짐)
    const font = (s.slice(i).match(/^(?:(?:rm|RM|it|bold)\s*)+/) || [''])[0];
    i += font.length;
    let coef = '', arg = '', end = i;
    if (s[i] === '{') {
      end = consumeAtomForward(s, i);
      arg = font ? font + s.slice(i, end) : stripOuterBraces(s.slice(i, end));
    } else if (s[i] === '(') {
      end = consumeAtomForward(s, i);
      const group = s.slice(i, end);
      // "vec(OA -vecOP)" 는 괄호 전체가 아니라 첫 이름에 화살표
      if (/vec/i.test(group)) { s = s.slice(0, idx) + '(vec ' + s.slice(i + 1); from = idx; continue; }
      arg = font + group;
    } else {
      const num = s.slice(i).match(/^([1-9]\d*)\s*(?=[A-Za-z])/); // "vec2PB" = 2·vecPB
      if (num) { coef = num[1]; i += num[0].length; }
      const len = vecNameLength(s.slice(i));
      if (len) {
        end = i + len;
        arg = font + s.slice(i, end);
      } else {
        const [e, raw] = findAtomAfter(s, i);
        if (!raw) continue; // 씌울 것이 없으면 그대로 둠
        end = e;
        arg = font + stripOuterBraces(raw);
      }
    }
    // "6vecAB"·"mvec a" 처럼 붙은 앞 글자와는 띄운다(분수에서 한 덩어리로 묶이지 않게)
    const gap = !coef && /[0-9A-Za-z]/.test(s[idx - 1] || '') ? ' ' : '';
    s = s.slice(0, idx) + `${gap}${coef}\\vec{${arg}}` + s.slice(end);
  }
  return s;
}

// Brace-depth-aware split on a top-level separator char (ignores the char
// when it's inside a nested {...} group — e.g. an eqalign block's own '#').
function splitTopLevel(s, sepChar) {
  const parts = [];
  let depth = 0, start = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '{') depth++;
    else if (c === '}') depth--;
    else if (c === sepChar && depth === 0) { parts.push(s.slice(start, i)); start = i + 1; }
  }
  parts.push(s.slice(start));
  return parts;
}

// eqalign{...} groups a run of '#'-separated sub-rows for vertical
// alignment; nested inside a cases row it just marks "these lines belong
// together", so it's flattened into however many rows its own '#'-split
// produces rather than kept as its own LaTeX construct — any text before/
// after the eqalign{} within the same row is spliced onto the first/last
// sub-row respectively.
function flattenEqalignRows(rowStr) {
  const m = rowStr.match(/\beqalign\s*\{/);
  if (!m) return [rowStr];
  const braceStart = rowStr.indexOf('{', m.index);
  const [end, inner] = findAtomAfter(rowStr, braceStart);
  const innerContent = stripOuterBraces(inner);
  const subRows = splitTopLevel(innerContent, '#').map(s => s.trim()).filter(Boolean);
  const before = rowStr.slice(0, m.index);
  // A row can hold MORE THAN ONE eqalign{} block (confirmed against a real
  // file: "eqalign{x-1 LEQ 2x#}&eqalign{#}" — two of them glued together
  // with '&', the second one an empty leftover HWP editor artifact).
  // Recursing into whatever follows this first eqalign{} — instead of
  // treating it as plain trailing text — catches any FURTHER eqalign{}
  // blocks in the same row too; without this, that second one's raw
  // "eqalign{...}" text survived completely unconverted and broke the
  // whole equation's LaTeX (KaTeX has no "eqalign" command).
  const afterRows = flattenEqalignRows(rowStr.slice(end));
  if (subRows.length === 0) {
    return [before + (afterRows[0] || ''), ...afterRows.slice(1)].map(s => s.trim()).filter(Boolean);
  }
  return subRows.map((r, i) => {
    let piece = r;
    if (i === 0) piece = before + piece;
    if (i === subRows.length - 1) piece = piece + (afterRows[0] || '');
    return piece.trim();
  }).concat(afterRows.slice(1)).filter(Boolean);
}

// HWP's "cases{ row1 # row2 # ... }" (연립방정식/구간별 정의 등) — '#'
// separates rows, '&' separates columns within a row (both already match
// LaTeX's own cases/array row & column separators once rows are joined
// with '\\', so no further translation of '&' itself is needed).
function resolveCases(script) {
  let s = script;
  let guard = 0;
  while (guard++ < 50) {
    const m = s.match(/\bcases\s*\{/);
    if (!m) break;
    const braceStart = s.indexOf('{', m.index);
    const [end, inner] = findAtomAfter(s, braceStart);
    const innerContent = stripOuterBraces(inner);
    let rows = splitTopLevel(innerContent, '#').map(r => r.trim()).filter(Boolean);
    rows = rows.flatMap(flattenEqalignRows).map(r => r.trim()).filter(Boolean);
    const rowsLatex = rows.map(r => splitTopLevel(r, '&').map(c => c.trim()).join(' & '));
    const replacement = `\\begin{cases}${rowsLatex.join(' \\\\ ')}\\end{cases}`;
    s = s.slice(0, m.index) + replacement + s.slice(end);
  }
  return s;
}

// Same brace-depth-aware split as splitTopLevel, but for a 2-character
// separator ("&&") instead of one — pile{}'s own column separator (below).
function splitTopLevelStr(s, sep) {
  const parts = [];
  let depth = 0, start = 0, i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === '{') { depth++; i++; continue; }
    if (c === '}') { depth--; i++; continue; }
    if (depth === 0 && s.startsWith(sep, i)) { parts.push(s.slice(start, i)); i += sep.length; start = i; continue; }
    i++;
  }
  parts.push(s.slice(start));
  return parts;
}

// HWP's "pile{ row1 # row2 # ... }" (행렬 나열) — '#'이 행을 나누고, 그
// 안에서 '&&'(두 글자)가 열을 나눈다 — cases{}가 홑 '&'를 쓰는 것과 다른
// 구분자다(실제 파일 확인: "pile{ 6 && a+1 # 8 && 1 }" = 2×2 행렬).
// 자체 괄호가 없는 순수 격자라 \begin{matrix}...\end{matrix}로만 감싸고,
// 실제 괄호 모양은 같은 스크립트 안의 LEFT(/RIGHT) 키워드가 담당한다.
// 이 함수 없이는 "pile"이 문자 단위 키워드 스캐너에 그대로 넘어가
// "pi"(π) + "le"(≤)로 잘못 쪼개져 깨진 LaTeX가 나왔다(실제 파일 확인:
// 25년 9월 기출.hwpx 2번 — "행렬 A = left( pile{...} right)"가 "\pi
// \leq{...}"로 깨짐). "rpile{...}"(둥근 괄호용 변형 — 같은 파일에서
// "pile"보다 오히려 훨씬 더 자주 쓰임)도 같은 구문이라 같이 잡는다;
// "r"과 "pile" 사이엔 공백이 없어 \b가 "pile" 앞에서 안 걸리므로 별도로
// 필요했다.
function resolvePile(script) {
  let s = script;
  let guard = 0;
  while (guard++ < 50) {
    const m = s.match(/\br?pile\s*\{/i);
    if (!m) break;
    const braceStart = s.indexOf('{', m.index);
    const [end, inner] = findAtomAfter(s, braceStart);
    const innerContent = stripOuterBraces(inner);
    const rows = splitTopLevel(innerContent, '#').map(r => r.trim()).filter(Boolean);
    const rowsLatex = rows.map(r => splitTopLevelStr(r, '&&').map(c => c.trim()).join(' & '));
    const replacement = `\\begin{matrix}${rowsLatex.join(' \\\\ ')}\\end{matrix}`;
    s = s.slice(0, m.index) + replacement + s.slice(end);
  }
  return s;
}

// A THIRD, separate HWP matrix syntax family — "matrix{ row1 # row2 }" /
// "pmatrix{...}" — confirmed used in a different real file than
// pile{}/rpile{} (25년 9월 변형.hwpx), sometimes even in the SAME document
// as pile{} elsewhere, so both families have to be supported side by side.
// Same '#' row separator as pile{}, but a SINGLE '&' for columns (matching
// cases{}'s convention), not pile{}'s doubled '&&'. "matrix{}" has no
// parens of its own (the surrounding LEFT(/RIGHT) in the script draws
// them, same as pile{}); "pmatrix{}" draws its own round parens, so it
// maps to LaTeX's own \begin{pmatrix} rather than a bare \begin{matrix}.
// Without this, "matrix{"/"pmatrix{" passed straight through to KaTeX
// as literal text with a bare, unenclosed '&' in it, which KaTeX rejects
// outright ("Expected '}', got '&'") — the whole equation failed to
// render at all, worse than the pile{} mis-tokenization case.
function resolveMatrixLike(script, keyword, env) {
  let s = script;
  let guard = 0;
  const re = new RegExp('\\b' + keyword + '\\s*\\{', 'i');
  while (guard++ < 50) {
    const m = s.match(re);
    if (!m) break;
    const braceStart = s.indexOf('{', m.index);
    const [end, inner] = findAtomAfter(s, braceStart);
    const innerContent = stripOuterBraces(inner);
    const rows = splitTopLevel(innerContent, '#').map(r => r.trim()).filter(Boolean);
    const rowsLatex = rows.map(r => splitTopLevel(r, '&').map(c => c.trim()).join(' & '));
    const replacement = `\\begin{${env}}${rowsLatex.join(' \\\\ ')}\\end{${env}}`;
    s = s.slice(0, m.index) + replacement + s.slice(end);
  }
  return s;
}
function resolvePmatrix(script) { return resolveMatrixLike(script, 'pmatrix', 'pmatrix'); }
function resolveMatrix(script) { return resolveMatrixLike(script, 'matrix', 'matrix'); }

// A 4th matrix-syntax variant, confirmed in a real file ([비상교육] 1.
// 평면좌표 교과서 데이터.hwpx, 103/107/108번 "연립방정식을 풀면" 풀이): instead
// of its own matrix{...} braces, the author writes the literal word "matrix"
// right before an ordinary LEFT{...RIGHT} delimiter block and reuses THAT
// single brace pair to hold '#'-separated rows — so there's no bare
// "matrix{" for resolveMatrix() above to find (its regex needs "matrix"
// immediately followed by "{", not "matrix LEFT {"). Left alone, the
// leading "matrix" word survives as stray literal text in front of the
// bracket and the bare '#' passes straight through untouched, which KaTeX
// rejects outright ("Expected '\right', got '#'") — the whole equation
// failed to render.
function resolveMatrixLeftRight(script) {
  let s = script;
  let guard = 0;
  const re = /\bmatrix\s+LEFT\s*\{/i;
  while (guard++ < 50) {
    const m = s.match(re);
    if (!m) break;
    const braceStart = s.indexOf('{', m.index);
    const [end, inner] = findAtomAfter(s, braceStart);
    let innerContent = stripOuterBraces(inner);
    // 그 "{...}" 맨 끝에 원래 있던 RIGHT 키워드는 델리미터 표시일 뿐이라
    // 행 내용에서 떼어냈다가, 재조립할 때 그대로 다시 붙여서 아래
    // LEFT{/RIGHT} 변환이 이어서 정상 처리하게 한다.
    innerContent = innerContent.replace(/\bRIGHT\b\s*$/i, '');
    const rows = splitTopLevel(innerContent, '#').map(r => r.trim()).filter(Boolean);
    const rowsLatex = rows.map(r => splitTopLevel(r, '&').map(c => c.trim()).join(' & '));
    const replacement = `LEFT {\\begin{matrix}${rowsLatex.join(' \\\\ ')}\\end{matrix} RIGHT}`;
    s = s.slice(0, m.index) + replacement + s.slice(end);
  }
  return s;
}

const HWP_EQ_SYMBOLS = {
  LEQ: '\\leq', GEQ: '\\geq', NEQ: '\\neq', THEREFORE: '\\therefore',
  ANGLE: '\\angle', CDOTS: '\\cdots', TRIANGLE: '\\triangle',
  // 수직 기호(⊥) — HWP 수식편집기의 "bot" 키워드. 지금까지 이 표에 없어서
  // "AC bot BD"(AC⊥BD) 같은 식이 그냥 글자 "bot"으로 남아 보이던 문제
  // (실제 파일에서 확인됨: [S+반] 2회차 과제미션 n.hwpx 30번).
  bot: '\\bot',
  // 집합 연산 기호 — 지금까지 이 표에 하나도 없어서 "A CUP B"(합집합),
  // "A CAP B"/"A SMALLINTER B"(교집합, HWP가 둘 다 씀), "A SUBSET B"
  // (부분집합), "EMPTYSET"(공집합)이 전부 글자 그대로 남아있던 문제
  // (실제 파일에서 확인됨: TAT6회 대치수학 2기 — 집합 단원 111개 수식
  // 중 49개가 이 문제였음). "smallinter"는 10글자로 "int"(적분,3글자)
  // 보다 길어서 먼저 매칭되므로, 이미 있던 "int" 키워드와 부분 겹침으로
  // "SMALL∫ER"(적분 기호가 중간에 끼어드는)처럼 깨지던 것도 같이 해결됨.
  cup: '\\cup', cap: '\\cap', smallinter: '\\cap', subset: '\\subset',
  smallunion: '\\cup', because: '\\because',   // 합집합(작은 ∪)·∵ — 표에 없어서 "(A∩B)SMALLUNIONB"·"BECAUSE" 처럼 글자 그대로 남던 것
  emptyset: '\\emptyset',
  // 원소 기호(∈/∉) — 이 표에 없어서 "1 IN A"/"5 NOTIN A" 같은 식이
  // "1INA"/"5NOTINA"처럼 글자 그대로 깨져 나오던 문제(실제 확인됨: 집합
  // 단원 문제 "1∈A, 3⊂A, n(A)=4, 5∉A, {1,9}⊂A" 중 ①④번 보기). "notin"(5글자)
  // 이 "in"(2글자)보다 길어서 먼저 매칭되므로 순서는 안전하지만, "in" 자체는
  // sin/min처럼 "in"으로 끝나는 다른 키워드 안에서도 부분적으로 걸릴 수
  // 있어서(예: "sin"이 등록 안 돼 있으면 "s"+"\in"으로 깨짐) 바로 아래에
  // sin/cos/tan/min/max도 같이 등록해 그 충돌을 막는다.
  in: '\\in', notin: '\\notin',
  // 조건제시법 안의 "such that" 세로선("{x vert x<7}" = {x | x<7}) — HWP가
  // 이 자리에서 LEFT|/RIGHT| 대신 그냥 "vert"라는 글자 키워드를 쓰는 경우가
  // 있음 (실제 파일에서 확인됨: [대수연마1000제] 04. 로그함수 11~13번,
  // "\left\{ x vert x<7 \right\}"처럼 글자 그대로 남아있었음).
  vert: '\\vert',
  // 각도 90도 표시를 "90^{CIRC}"처럼 위첨자 안에 CIRC 키워드만 넣어서
  // 쓰는 경우가 있음(각도 기호 ° 자체를 위첨자로 직접 그린 것 — DEG는
  // 이미 "^\circ"로 캐럿까지 포함해서 등록돼 있지만, 이 자리는 스크립트
  // 구조 자체가 이미 위첨자(sup)라서 캐럿을 또 넣으면 이중으로 겹친다).
  // 표에 CIRC가 따로 없어서 "90^{CIRC}"처럼 글자 그대로 남던 문제(실제
  // 파일: MATHY YURI'S CLINIC Vol.2 38번, "∠B=90° 인 직각삼각형").
  CIRC: '\\circ', circ: '\\circ',
  PLUSMINUS: '\\pm', TIMES: '\\times', DIV: '\\div', DEG: '^\\circ',
  cdot: '\\cdot', INFTY: '\\infty', infty: '\\infty',
  // 내적 점 — 표에 없어서 "bullet" 안의 "le"가 ≤ 로 바뀌어 "bul≤t" 로 깨졌음
  bullet: '\\bullet',
  alpha: '\\alpha', beta: '\\beta', gamma: '\\gamma', delta: '\\delta',
  epsilon: '\\epsilon', zeta: '\\zeta', eta: '\\eta', theta: '\\theta',
  iota: '\\iota', kappa: '\\kappa', lambda: '\\lambda', mu: '\\mu', nu: '\\nu',
  xi: '\\xi', pi: '\\pi', rho: '\\rho', sigma: '\\sigma', tau: '\\tau',
  upsilon: '\\upsilon', phi: '\\phi', chi: '\\chi', psi: '\\psi', omega: '\\omega',
  SUM: '\\sum', sum: '\\sum', PROD: '\\prod', prod: '\\prod', INT: '\\int', int: '\\int',
  LIM: '\\lim', lim: '\\lim', LDOTS: '\\ldots', ldots: '\\ldots',
  // sin/cos/tan/min/max — 지금까지 표에 없어서 이탤릭 글자 그대로("sin θ"가
  // 곱셈처럼 s·i·n·θ로) 나오던 것도 고치지만, 그보다 더 중요한 이유는 위에
  // 새로 추가한 "in" 키워드와의 충돌 방지다 — "sin"/"min"이 따로 등록 안
  // 되어 있으면, 이 표는 "가장 긴 키워드부터" 매칭하는 방식이라 "sin"을
  // 훑다가 "in"(2글자)이 "s" 다음부터 걸려서 "s\in"으로 깨진다. sin/min을
  // 3글자 키워드로 먼저 등록해두면 "in"이 그 부분을 가로챌 기회 자체가
  // 없어진다(cos/tan은 "in"을 포함하지 않아 원래 안전하지만 짝 맞춰 같이 등록).
  sin: '\\sin', cos: '\\cos', tan: '\\tan', min: '\\min', max: '\\max',
  // 세로 줄임표(⋮) — 수열/수 나열을 아래로 죽 이어갈 때 씀(예: "3^3번째
  // 수를 a1, ... , VDOTS, 9×3^3번째 수를 a9"). CDOTS/LDOTS(가로 줄임표)만
  // 있고 이건 표에 없어서 "VDOTS" 글자 그대로 남던 문제(실제 파일: 2006년
  // 4월 고3 이과 14번, 경우의 수 단원). 대각 줄임표(⋱, DDOTS)도 같은 계열이라
  // 같이 등록 — 아직 실제로 못 봤지만 나올 수 있음.
  VDOTS: '\\vdots', vdots: '\\vdots', DDOTS: '\\ddots', ddots: '\\ddots',
  amp: '&', QED: '\\blacksquare',
  // short-form inequality keywords ("-3lele1/2" = -3 \leq l \leq 1/2, i.e.
  // "le"/"ge" used in place of LEQ/GEQ) — confirmed from real broken output.
  le: '\\leq', ge: '\\geq',
  // 화살표/프라임 — 실제 파일에서 "rarrow"가 그대로 글자로 남는 것 확인
  // ("(x,y)rarrow(x-4,y+6)"). prime은 접미사라 글자 바로 뒤에 붙여서
  // 나오므로("Pprime" = P′), 다른 붙어있는 키워드와 같은 방식으로 그
  // 자리에서 바로 치환하면 위치가 맞는다.
  prime: "'",
  // 실제 파일 재확인 결과 "rarrow"가 아니라 접두사 없는 그냥 "arrow"였음
  // ("(x,y)arrow(x-4,y+6)") — 기본값은 오른쪽 화살표로 처리. 길이순
  // 정렬(긴 것부터 매칭)이라 rarrow/larrow 등 다른 키워드보다 먼저
  // 걸릴 걱정은 없음(그것들이 더 길어서 항상 먼저 검사됨).
  arrow: '\\rightarrow',
  rarrow: '\\rightarrow', larrow: '\\leftarrow', lrarrow: '\\leftrightarrow',
  rrarrow: '\\Rightarrow', llarrow: '\\Leftarrow', lrrarrow: '\\Leftrightarrow',
};

// Case-insensitive, longest-match-first keyword table — HWP's equation
// editor is inconsistent about keyword casing (LEFT vs left, rm vs RM),
// and a keyword can sit glued directly against ANOTHER keyword with zero
// separating whitespace (e.g. "2cdotbox(가)" = "2" + cdot + box, no
// spaces at all) — plain \bWORD\b matching misses both, since \b can't
// fire between two letters and doesn't know about casing. Scanning each
// letter-run character by character for the longest known keyword
// starting at that position (case-folded) catches both.
const HWP_EQ_KEYWORDS_CI = (() => {
  const map = {};
  for (const k of Object.keys(HWP_EQ_SYMBOLS)) {
    const lk = k.toLowerCase();
    if (!(lk in map)) map[lk] = HWP_EQ_SYMBOLS[k];
  }
  return { map, keys: Object.keys(map).sort((a, b) => b.length - a.length) };
})();

function substituteSymbolsInRun(run) {
  // HWP 수식편집기의 짧은 키워드 "ne"(≠) — 위 표에는 NEQ 만 있어서 "a ne 0"·"x ne 2" 가
  // 글자 "ne" 그대로 보이던 문제. "ne" 가 글자 덩어리 전체일 때만 바꾼다(다른 낱말 속 ne 는 건드리지 않음).
  if (run.toLowerCase() === 'ne') return '\\neq ';
  const lower = run.toLowerCase();
  let out = '', i = 0;
  while (i < run.length) {
    let hit = null;
    for (const kw of HWP_EQ_KEYWORDS_CI.keys) {
      if (lower.startsWith(kw, i)) { hit = kw; break; }
    }
    if (hit) {
      let repl = HWP_EQ_KEYWORDS_CI.map[hit];
      i += hit.length;
      // A LaTeX control WORD (\leq, \cdot, ...) consumes every letter
      // right after it as part of the command name — "\leq" immediately
      // followed by "m" with no separator parses as the single (bogus)
      // command "\leqm", not "\leq" then "m". A space breaks that only
      // when the next source character is itself a letter.
      if (/^\\[A-Za-z]+$/.test(repl) && /[A-Za-z]/.test(run[i] || '')) repl += ' ';
      out += repl;
    } else { out += run[i]; i++; }
  }
  return out;
}

// A blank-fill label inside box{...} (e.g. "빈칸의 (가)에 알맞은 식은?")
// is sometimes written as ONE precomposed Unicode "parenthesized Hangul"
// character (U+320E–U+3210 = ㈎㈏㈐, "PARENTHESIZED HANGUL KIYEOK/NIEUN/
// TIKEUT A" etc.) instead of three separate characters — confirmed against
// a real file where box{~㈎~} rendered as an oversized/overflowing box
// because KaTeX has NO font metrics at all for that codepoint (it isn't a
// missing-style issue \text{} can fix; the glyph itself isn't in KaTeX's
// fonts). Expand it to the plain 3-character "(가)" wrapped in \text{}
// before anything else touches the script, since normal Hangul syllables
// render fine with the page's own Korean web font.
const HWP_ENCLOSED_HANGUL = { '㈎': '(가)', '㈏': '(나)', '㈐': '(다)', '㈑': '(라)', '㈒': '(마)' };

// A point-list like "A(√3,-1), B(0,-4), C(-√3,-1)" can get split across
// <hp:equation> siblings so that the opening "(" characters live in plain
// <hp:t> text runs, not in the equation script at all — the LEFT/RIGHT
// conversion above matches purely on "does THIS script have a bracket char
// right after the keyword", with no awareness of what's in neighboring
// equations/text, so a single script like "-1 RIGHT ) , B LEFT ( 0, -4
// RIGHT ) , C LEFT ( - sqrt{3}" converts its counts evenly (2 \left, 2
// \right) but in the WRONG order — a lone \right) with nothing open before
// it, then a \left( that's never closed within this same script. KaTeX's
// \left/\right are a strict nesting stack, not just a count match, so this
// renders as a hard parse error and the whole equation falls back to
// showing its raw LaTeX source as plain text (confirmed against a real
// file: "[S반] 1회차 과제미션" 21번, a three-point triangle-classification
// problem). \left/\right pairing only matters for auto-sizing the bracket
// to its contents anyway — a \left or \right with no partner AT ALL inside
// this script has no content to size against here regardless, so the only
// sound fix is to drop back to a plain, unsized bracket character (which
// never needs a partner) for whichever ones don't actually nest within
// this string.
function balanceLeftRight(s) {
  const re = /\\(left|right)(\\\{|\\\}|[()[\].|])/g;
  const spans = [];
  let m;
  while ((m = re.exec(s)) !== null) spans.push({ start: m.index, end: m.index + m[0].length, kind: m[1], delim: m[2] });
  if (!spans.length) return s;
  const stack = [];
  const unmatched = new Set();
  for (const sp of spans) {
    if (sp.kind === 'left') stack.push(sp);
    else if (stack.length) stack.pop();
    else unmatched.add(sp);
  }
  for (const sp of stack) unmatched.add(sp);
  if (!unmatched.size) return s;
  let out = '', last = 0;
  for (const sp of spans) {
    out += s.slice(last, sp.start);
    // "\left."/"\right." are HWP's own invisible-partner marker (no glyph
    // to fall back to) — dropping to bare just means dropping it entirely.
    out += unmatched.has(sp) ? (sp.delim === '.' ? '' : sp.delim) : s.slice(sp.start, sp.end);
    last = sp.end;
  }
  return out + s.slice(last);
}

function convertHwpEquationToLatex(script) {
  if (!script) return '';
  let s = script;
  // HWP 수식편집기가 점 이름 등을 로마체(직립)로 찍을 때 스크립트 자체에
  // 백슬래시를 그대로 박아 넣는 경우가 실제 파일에서 확인됨 — "\A(-3)",
  // "\B(5)", "\AB"(선분 AB), "\ABC"(삼각형) 등. 이 시점(함수 맨 처음, 우리가
  // 아직 \text{}/\neq 같은 백슬래시 명령을 하나도 안 넣은 상태)에 남아있는
  // 백슬래시는 전부 이거다 — 나중 단계들의 "(?<!\\)" 가드가 "우리가 방금
  // 만든 명령이니 건드리지 마"라는 뜻으로 백슬래시 앞을 보호하는데, 이 HWP
  // 원본 백슬래시도 똑같이 보호돼버려서 "\AB" 하나는 우리 심볼 치환도
  // KATEX_SAFE_MACROS(한 글자짜리만 등록)도 못 구하고 KaTeX 오류로 남았다
  // (원장님 리포트, "[교과서] 평면좌표.hwpx" 10번 실제 확인). 그냥 백슬래시만
  // 지우면 파일 안의 다른 점 이름(백슬래시 없는 "A(2,~3)")과 완전히 같은
  // 모양으로 나온다.
  s = s.replace(/\\([A-Za-z]+)/g, '$1');
  s = s.replace(/[㈎㈏㈐㈑㈒]/g, (ch) => `\\text{${HWP_ENCLOSED_HANGUL[ch]}}`);
  s = s.replace(/`/g, ' ');
  // Quoted labels ("⑦", "또는", ...) are literal text, not math — \text{}
  // keeps them upright instead of math-italicizing each character.
  s = s.replace(/"([^"]*)"/g, '\\text{$1}');
  // HWP's own "NEQ" keyword (letters, caught by the symbol table further
  // below) isn't the only way "≠" shows up in real scripts — "!=" (bare
  // punctuation, e.g. "a != 0") is common too. Left as literal characters
  // it's invisible to the letter-only keyword scanner ([A-Za-z]+ doesn't
  // match "!"/"="), so it rendered as a factorial mark "!" sitting next to
  // a plain "=" instead of one proper "≠" symbol (confirmed against a real
  // file). Convert it here, before anything else gets a chance to touch
  // the "!" or "=" characters individually.
  s = s.replace(/!=/g, '\\neq ');
  s = resolveCases(s);
  s = resolvePile(s);
  s = resolvePmatrix(s);
  s = resolveMatrix(s);
  s = resolveMatrixLeftRight(s);
  // No leading \b and case-insensitive — LEFT/RIGHT show up as "left"
  // lowercase in some files, and can sit glued directly against the
  // preceding variable ("Aleft(x1,y1right)") with no boundary for \b to
  // catch; the following bracket char is specific enough on its own.
  s = s.replace(/LEFT\s*\(/gi, '\\left(');
  s = s.replace(/RIGHT\s*\)/gi, '\\right)');
  s = s.replace(/LEFT\s*\[/gi, '\\left[');
  s = s.replace(/RIGHT\s*\]/gi, '\\right]');
  s = s.replace(/LEFT\s*\{/gi, '\\left\\{');
  s = s.replace(/RIGHT\s*\}/gi, '\\right\\}');
  s = s.replace(/LEFT\s*\|/gi, '\\left|');
  s = s.replace(/RIGHT\s*\|/gi, '\\right|');
  // 집합 조건제시법("{x|x는...}")에서 오른쪽에 보이는 짝이 없는 여는
  // 괄호("LEFT{", "LEFT|")를 크기만 맞추고 닫는 표시는 안 보이게 하려고
  // HWP가 쓰는 투명 닫음 표시 — 실제 파일에서 "RIGHT ."이 그대로 글자로
  // 남는 것 확인됨. LEFT도 대칭으로 같이 처리(아직 실제로는 못 봤지만
  // 같은 이유로 나올 수 있음).
  s = s.replace(/LEFT\s*\./gi, '\\left.');
  s = s.replace(/RIGHT\s*\./gi, '\\right.');
  // 수식이 여러 <hp:equation> 조각으로 쪼개지면, 여는/닫는 괄호 문자
  // 자체가 이 조각이 아닌 "다른" 조각에 있어서 LEFT/RIGHT 뒤에 짝지을
  // 괄호 문자가 이 조각 안엔 아예 없는 경우도 있다(실제 파일 확인:
  // "A={x|x는...} , B={x|x는 6의 양의 배수 " 뒤에 이어지는 조각이
  // 괄호 하나 없이 그냥 "right"만 담고 있었음 — 위의 5가지 괄호별
  // 규칙이 전부 괄호 문자를 요구해서 이 경우를 못 잡았음). 위에서 이미
  // 처리된 것들은 전부 "\left"/"\right"로 백슬래시가 붙어 있어 이
  // 마지막 처리 대상에서 제외되므로, 끝까지 안 걸리고 남은 LEFT/RIGHT는
  // 안 보이는 닫음 표시로 처리한다.
  s = s.replace(/(?<!\\)\bLEFT\b/gi, '\\left.');
  s = s.replace(/(?<!\\)\bRIGHT\b/gi, '\\right.');
  s = balanceLeftRight(s);
  // A single equation script can be missing a { with no matching } at all,
  // or have a stray EXTRA } with no { of its own — both confirmed against
  // real files, both traced to the same root cause (HWP splitting one
  // equation across separate <hp:equation> objects, so a brace pair's two
  // halves can end up in different sibling scripts and only one half ever
  // reaches this particular script). Cleaning this up before
  // resolveOverFractions/applyUnary ever see the string is essential —
  // those functions' own brace scanners assume well-formed input, and a
  // stray brace reaching them gets baked into whatever structure they
  // build (confirmed: a stray "}" survived resolveOverFractions and ended
  // up INSIDE a freshly-built "\dfrac{...}" wrapper as an extra "}}",
  // which is a KaTeX hard error no end-of-string padding could ever fix
  // after the fact — it has to be cleaned before that wrapping happens).
  // This MUST run after the LEFT/RIGHT conversions above, not before: an
  // equation fragment like "it right}" — the tail half of a set-builder
  // notation split across sibling <hp:equation> objects — has its raw "}"
  // turned into the escaped, non-grouping "\right\}" token by those
  // conversions. Running this scan earlier (confirmed against a real
  // file) sees that same "}" while it's still a bare, unmatched character,
  // decides it's a stray extra close, and deletes it — which then makes
  // "RIGHT\s*\}" stop matching entirely, leaving literal unconverted
  // "right" text behind. So \{ / \} (now escaped, literal brace glyphs,
  // not grouping delimiters) must be skipped here rather than counted.
  let depth0 = 0, balanced0 = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    const escaped = s[i - 1] === '\\';
    if (c === '{' && !escaped) { depth0++; balanced0 += c; }
    else if (c === '}' && !escaped) { if (depth0 === 0) continue; depth0--; balanced0 += c; }
    else balanced0 += c;
  }
  s = balanced0 + '}'.repeat(depth0);
  s = applyUnary(s, 'sqrt', '\\sqrt', false, true);
  // "root" is an alternate keyword HWP uses for square roots too (e.g.
  // "7root3" = 7√3), separate from "sqrt" — both need to be recognized.
  s = applyUnary(s, 'root', '\\sqrt', false, true);
  // \overline (not \bar) — \bar only draws a short accent over a single
  // character; segment notation like AB needs a full-width bar over the
  // whole label, which is what \overline does.
  // 대소문자 섞여 나옴(파일별로 다름, 이 파일 곳곳의 "LEFT/left" 주석과
  // 같은 문제) — "BARAP"/"BARBP"처럼 대문자 BAR가 그대로 안 바뀌고 글자로
  // 남는 게 실제 파일에서 확인됨(M.TAT 1회 19번, "BARAP +BARBP"). sqrt/
  // root와 달리 여기 하나는 실제로 대문자로 나온 사례가 있어 caseInsensitive
  // 를 켠다 — "bar"를 부분 문자열로 포함하는 다른 키워드가 없어(주석
  // 참고) 대소문자 무시로 켜도 새로 충돌할 위험은 없다.
  s = applyUnary(s, 'bar', '\\overline', true, true);
  s = applyUnary(s, 'hat', '\\hat');
  // "bulletit"(내적 점 뒤에 글꼴 지정이 붙은 것) — it 가 글자로 남지 않게 먼저 떼어 냄
  s = s.replace(/(bullet)\s*(?:it|IT|rm|RM)(?=\s|vec|VEC|[{(]|$)/gi, '$1 ');
  s = resolveVec(s);
  s = applyUnary(s, 'tilde', '\\tilde');
  s = applyUnary(s, 'ddot', '\\ddot');
  s = applyUnary(s, 'dot', '\\dot');
  // Fill-in-the-blank placeholder (서술형 빈칸), e.g. "box (가)" — \boxed
  // draws a bordered box AROUND its argument, so the label ends up
  // written inside the box rather than as plain text floating next to
  // an empty square. Case-insensitive: both "box" and "BOX" show up.
  // loose(=no \b boundary) too — "box" itself can be glued directly onto
  // a PRECEDING keyword with no space ("2 cdotbox(나)" = cdot + box, both
  // letters on both sides of the join), same glued-keyword problem sqrt/
  // root/bar already guard against; \b can't fire between two letters, so
  // without loose this glued "box" was silently left as literal text
  // (confirmed against a real file: TAT3회 20번's "y= {2 cdotbox{(가)}...").
  s = applyUnary(s, 'box', '\\boxed', true, true);
  // Empty/placeholder \boxed{} content (bare "~", "~~", or whitespace
  // only — HWP's own filler for "leave this blank, draw your own mark
  // here", e.g. "IN/notin" fill-in boxes) renders too cramped for a
  // student to actually write a symbol into by hand — \boxed sizes
  // itself tightly to its content, and "~" is just a thin space. Swap
  // the filler for a couple of \phantom{X}'s instead: same invisible-
  // content trick, but each one reserves a full character's worth of
  // width/height, giving a legibly sized blank box to write into.
  s = s.replace(/\\boxed\{[~\s]*\}/g, '\\boxed{\\phantom{X}\\phantom{X}}');
  // "over" (fractions) runs AFTER the unary conversions above, not
  // before — a numerator/denominator like "box (나)" needs "box" already
  // turned into the clean, self-contained "\boxed{(나)}" token BEFORE the
  // over-scanner looks for atom boundaries; scanning the raw, still-space-
  // separated "box (나)" as a fraction operand stops at the first space
  // and only grabs "box", leaving "(나)" stranded outside the fraction.
  s = resolveOverFractions(s);
  // rm/it (font-mode toggles) are usually glued directly to the single
  // letter they style with no space (e.g. "rmA", generated by HWP's
  // equation editor for an upright point label) rather than "rm A" — \b
  // on BOTH sides would miss that, since there's no boundary between "m"
  // and "A". Strip the glued form first, then any remaining spaced form.
  // Also glued directly to a subscript ("it_{3}", HWP's 순열/조합 notation
  // like "{}_{4}rm P it_{3}") — "_" is itself a \w character, so \b fails
  // to fire between "it" and "_" the same way it fails between two
  // letters, and "it_{3}" survived untouched, later getting torn apart by
  // the character-scanning symbol substitution below ("it" + "_" each
  // scanned separately, "it" itself matching nothing but leaving stray
  // text — confirmed against a real file: "it_{4}Pit_{3}" rendered as
  // literal "it₄Pit₃" instead of the intended "₄P₃"). The SAME file also
  // glues "it" onto the PRECEDING letter with no space either ("Pit_{3}"),
  // so \b can't fire on the LEFT side of "it" there either — but "_{"
  // right after "it" is such an unambiguous landmark (only the subscript
  // trigger puts a literal underscore there) that no left boundary check
  // is needed for that specific case at all.
  // 대소문자 안 가리고 지운다 — 한글 문서에서 "rmA"뿐 아니라 "RMA"처럼
  // 대문자로 입력해도(원장님이 실제로 겪은 경우 — 대문자로 친 부분만
  // "RMA"가 글자 그대로 수식에 남아 보였음) 로만체 지정으로 인식돼야
  // 하므로 두 정규식 다 대소문자 구분 없이(/i) 매칭한다.
  s = s.replace(/rm(?=_)/gi, '').replace(/it(?=_)/gi, '');
  s = s.replace(/\brm(?=[A-Za-z_])/gi, '').replace(/\brm\b/gi, '');
  s = s.replace(/\bit(?=[A-Za-z_])/gi, '').replace(/\bit\b/gi, '');
  // No \b here either — digits are \w characters too, so "3lemle1" has no
  // word boundary between "3" and "l" for \b to find, same root cause as
  // the LEFT/RIGHT and applyUnary fixes above. [A-Za-z]+ already delimits
  // on its own (digits/symbols simply aren't in the class), so dropping
  // \b only lets through matches it was wrongly blocking, not new ones.
  //
  // A plain (?<!\\)([A-Za-z]+) only blocks a match from STARTING right after
  // a backslash — it does nothing for the rest of that same command word.
  // applyUnary() above already turned "bar" into "\overline{...}" earlier in
  // this pipeline, and "overline" itself contains "in" (…overl-IN-e…) — once
  // the "in" keyword was added (∈), the scan's first attempt at "overline"
  // (starting right after "\\") got blocked by the lookbehind as intended,
  // but the engine then just retried one character later ("verline"), where
  // the lookbehind no longer sees a backslash immediately before — nothing
  // stopped IT from matching, so "in" got carved out of the middle and
  // "\overline{AB}" broke into "\overl\in e{AB}" (confirmed against a real
  // file: 원장님 리포트, 선분/합 표기가 있는 여러 문제). Matching a whole
  // "\word" as one atomic alternative first makes the scanner jump straight
  // past it, so no later position inside that word is ever tried at all —
  // not just a defense for "overline", but for every backslash command this
  // file inserts earlier (\sqrt, \hat, \vec, \tilde, \ddot, \dot, \boxed, …).
  s = s.replace(/\\[A-Za-z]+|([A-Za-z]+)/g, (m, w) => w ? substituteSymbolsInRun(w) : m);
  // HWP 의 "not subset"(⊄) · "not in"(∉) 같은 부정 표기는 낱말 "not" 이 따로 남는다 → LaTeX 의 \not\subset · \notin 으로 합친다
  s = s.replace(/(^|[^A-Za-z\\])not\s*\\in(?![A-Za-z])/g, '$1\\notin ')
       .replace(/(^|[^A-Za-z\\])not\s*\\(subset|supset|subseteq|supseteq|ni|exists|equiv|approx|sim|parallel|perp|mid)(?![A-Za-z])/g, '$1\\not\\$2 ');
  // HWP 의 아래 중괄호 "underbrace{~ n 개}{ 식 }"(앞 중괄호 = 아래 글, 뒤 중괄호 = 식)는 변환기가 낱말로 남긴다 → \underbrace{식}_{n\text{개}}
  s = s.replace(/underbrace\s*\{~?\s*([^{}]*?)\s*\}\s*\{([^{}]*)\}/gi,(m, below, body) => '\\underbrace{' + body.trim() + '}_{' + below.replace(/([가-힣]+)/g, '\\text{$1}').trim() + '}');
  // Safety net: a coordinate/pair like "A(1,5), B(3,a)" can be split by HWP
  // across separate <hp:equation> objects (e.g. the trailing "a" written as
  // its own equation for italic styling), so a single equation's script can
  // legitimately open a \left( with the matching \right) living in a
  // DIFFERENT equation object entirely. Rather than crash KaTeX on the
  // resulting lone \left/\right, fall back to plain (unsized) brackets —
  // always valid on their own, and the adjacent \(...\) spans still read
  // correctly once placed next to each other in the page.
  // \b after left/right is essential — "\rightarrow" and "\leftrightarrow"
  // (both produced by the arrow keyword table above) contain "\right"/
  // "\left" as their own PREFIX substring, so a bare (non-\b) count/strip
  // here mistook every arrow symbol for a stray unmatched delimiter and
  // silently chopped it back down to "arrow"/"rightarrow" (confirmed via a
  // real file — this is the actual root cause of "arrow" never converting
  // despite the keyword mapping itself being correct the whole time). \b
  // still correctly fires for genuine "\left(" / "\right)" etc. (the next
  // character there is a bracket, not a letter) so real cross-equation-
  // object mismatches are still caught exactly as before.
  // 개수만 비교해서 안 맞으면 \left/\right를 전부 지우던 예전 방식은,
  // 한 조각 안에 이미 제대로 짝지어진 쌍이 진짜 orphan과 같이 섞여 있는
  // 경우(예: "\left\{ x \left| x \right." — 바깥 \left\{ 는 다른
  // 조각에 있는 "}"가 짝이지만, \left| ...\right.는 이 조각 안에서
  // 이미 완결된 정상 쌍)에 그 정상 쌍까지 같이 지워서 엉뚱한 "."만
  // 남기는 문제가 있었다(실제 파일 확인: 집합 조건제시법
  // "{x|x는...}"에서 발생). 순서대로 스택으로 짝을 맞춰서, 진짜 상대가
  // 없는 것들만 지운다 — \left는 나오는 순서대로 쌓아두고 \right를
  // 만나면 하나 꺼내 짝짓는(둘 다 유지) 식으로, 끝까지 스택에 남은
  // \left와 애초에 짝지을 상대가 없던 \right만 제거 대상.
  const tokenRe = /\\(left|right)\b/g;
  const tokens = [];
  let tm;
  while ((tm = tokenRe.exec(s))) tokens.push({ kind: tm[1], index: tm.index });
  const removeIdx = new Set();
  const stack = [];
  for (const t of tokens) {
    if (t.kind === 'left') stack.push(t.index);
    else if (stack.length) stack.pop();
    else removeIdx.add(t.index);
  }
  for (const idx of stack) removeIdx.add(idx);
  if (removeIdx.size) {
    let out = '', last = 0;
    for (const t of tokens) {
      if (!removeIdx.has(t.index)) continue;
      out += s.slice(last, t.index);
      last = t.index + 1 /* '\\' */ + t.kind.length;
    }
    out += s.slice(last);
    s = out;
  }
  // 이 조각 전체가 "안 보이는 닫음 표시(RIGHT ., 위 참고)" 하나뿐이었고
  // 그 짝(LEFT)이 다른 조각에 있어서 여기서 \right만 벗겨져 마침표
  // 하나만 남는 경우가 있다(실제 파일 확인) — 그렇다고 빈 문자열을
  // 돌려주면 안 된다: 호출하는 쪽(hwpBodyXmlToHtml)이 "빈 결과=변환
  // 실패"로 보고 원본 글자를 그대로 노출하는 폴백으로 넘어가 버려서,
  // 오히려 더 나쁜 "RIGHT" 글자 노출로 되돌아간다(실제로 겪은 회귀).
  // 마침표 하나 정도의 자국은 남기고 마는 게 안전하다.
  return s.trim();
}

function decodeXmlEntities(s) {
  return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
}

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// 문제은행에서 강사가 직접 고친 문제 본문(원본 hwpx 대신 쓰는 텍스트) —
// 빈 줄로 문단을 나누고, "$...$"로 감싼 부분을 수식(LaTeX)으로 렌더링한다.
// hwpBodyXmlToHtml의 출력과 같은 모양(<p> 문단, 수식은 <span class="eq">
// \(...\)</span>)으로 만들어서, 이 함수를 거치든 원본을 파싱해서 거치든
// 그 뒤에 오는 렌더링(katex auto-render, 페이지 배치 등)이 똑같이
// 동작한다 — 소문항 번호나 선지 자동 정렬 같은 자동 서식은 이 경로에는
// 적용되지 않는다(강사가 직접 줄바꿈/기호로 원하는 대로 배치).
// "$...$" 한 조각을 KaTeX가 읽는 <span class="eq">\(...\)</span>로 바꾼다.
// renderEditedText 본문과 네모박스 안쪽 줄 둘 다 이 규칙을 그대로 쓴다.
// imgHtmls: 원본 문제에 있던 <img> 태그들을 등장 순서대로 담은 배열
// (선택) — "[이미지N]" 표시를 그 순번의 실제 그림으로 되돌리는 용도.
// 순수 텍스트 편집 칸은 그림을 직접 담을 수 없어서, 그림이 있던 자리는
// 이 번호 표시로만 남겨두고(htmlPreviewToDraftText가 만듦) 그릴 때만
// 진짜 그림으로 되돌린다 — 자세한 이유는 htmlPreviewToDraftText 주석 참고.
function renderEditedInline(oneLine, imgHtmls) {
  // "[이미지2]"(원본 크기) 뒤에 "@50"처럼 퍼센트를 붙이면("[이미지2@50]") 그 그림을
  // 원본 폭의 50%로 줄여서 싣는다 — 문제 수정 칸에 캡처 사진 같은 큰 그림이 있을 때
  // 오답노트에서 너무 크게 나오는 걸 줄이기 위한 표시(원장님 요청, 2026-09-23).
  // 크기 버튼(bindImageResizeControls)이 이 표시를 자동으로 붙였다 뗐다 한다.
  const parts = oneLine.replace(/\r?\n/g, ' ').split(/(\$[^$]+\$|\[이미지\d+(?:@\d{1,3})?\])/);
  // split()으로 이 패턴들을 뽑으면 홀수 인덱스가 항상 매칭된 토큰이고,
  // 짝수 인덱스가 그 사이의 일반 텍스트다.
  return parts.map((chunk, i) => {
    if (i % 2 === 0) return escapeHtml(chunk).replace(/ {2,}/g, m => ' ' + '&nbsp;'.repeat(m.length - 1)); // 스페이스를 여러 번 누른 간격(선지 사이 띄우기)이 HTML에서 한 칸으로 합쳐지지 않게
    const imgM = chunk.match(/^\[이미지(\d+)(?:@(\d{1,3}))?\]$/);
    if (imgM) {
      const html = imgHtmls && imgHtmls[Number(imgM[1]) - 1];
      // imgHtmls가 없거나(원본을 다시 못 불러온 경우) 그 번호가 없으면
      // (사용자가 그림 하나만 빼고 표시는 손대지 않은 경우 등) 표시를
      // 그대로 글자로 남겨서 조용히 사라지는 대신 눈에 띄게 한다.
      if (!html) return escapeHtml(chunk);
      const pct = imgM[2] && Number(imgM[2]) !== 100 ? Number(imgM[2]) : null;
      // data-imgnum은 크기 버튼이 "이 그림이 몇 번 표시인지" 알아내는 용도(인쇄·저장 시엔 그냥 무시되는 속성).
      return html.replace('<img ', `<img data-imgnum="${imgM[1]}"${pct ? ` style="width:${pct}%;height:auto"` : ''} `);
    }
    return `<span class="eq">\\(${escapeHtml(chunk.slice(1, -1))}\\)</span>`;
  }).join('');
}
// 문제 수정 칸의 미리보기에 그림마다 "25%·50%·75%·원본" 크기 버튼을 붙인다 — 누르면
// textarea 안의 그 "[이미지N]" 표시에 "@퍼센트"를 붙이거나 떼고, rerender()로 다시 그리게 한다.
// (버튼 자체는 미리보기 DOM에만 붙고 renderEditedText의 결과물엔 안 들어가므로, 저장되는
// 오답노트·인쇄물에는 절대 안 나온다 — previewEl은 항상 "편집 중" 화면에만 쓰는 요소여야 함.)
function bindImageResizeControls(previewEl, textarea, rerender) {
  previewEl.querySelectorAll('img[data-imgnum]').forEach(img => {
    const n = img.dataset.imgnum;
    const ctl = document.createElement('div');
    ctl.className = 'imgSizeCtl';
    ctl.innerHTML = [25, 50, 75, 100].map(p => `<button type="button" data-p="${p}">${p}%</button>`).join('');
    img.insertAdjacentElement('afterend', ctl);
    ctl.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
      const p = b.dataset.p;
      const re = new RegExp('\\[이미지' + n + '(?:@\\d{1,3})?\\]', 'g');
      textarea.value = textarea.value.replace(re, p === '100' ? `[이미지${n}]` : `[이미지${n}@${p}]`);
      rerender();
    }));
  });
}
// "[박스]"~"[/박스]" 사이는 원본 hwpx의 <조건박스>/<보기> 박스와 같은 모양
// (.hwpCondBox)으로 감싸서 보여준다 — problembank.html의 "문제 수정"
// 툴바에 있는 "네모박스 삽입" 버튼이 이 마커를 넣어준다. 박스 바깥은
// 빈 줄로 문단을 나누지만, 박스 안쪽은 (가)/(나)/(다)처럼 한 줄씩이
// 그대로 한 문단이 되게 줄바꿈 하나만으로 나눈다(빈 줄 없이 붙여 써도
// 되도록) — 그래서 박스 구간을 먼저 정규식으로 통째로 뽑아 따로
// 처리하고, 남은 텍스트만 평소처럼 빈 줄 기준으로 문단을 나눈다.
function renderEditedText(text, imgHtmls) {
  let src = String(text || '');
  const boxes = [];
  src = src.replace(/\[박스\]\s*\n?([\s\S]*?)\n?\s*\[\/박스\]/g, (m, inner) => {
    const lines = inner.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const boxHtml = lines.map(line => `<p>${renderEditedInline(line, imgHtmls)}</p>`).join('');
    boxes.push(`<div class="hwpCondBox">${boxHtml}</div>`);
    return '\n\n[[EDITBOX' + (boxes.length - 1) + ']]\n\n';
  });
  const paras = src.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
  if (!paras.length) return '';
  return paras.map(para => {
    const boxRef = para.match(/^\[\[EDITBOX(\d+)\]\]$/);
    if (boxRef) return boxes[Number(boxRef[1])];
    return `<p>${renderEditedInline(para, imgHtmls)}</p>`;
  }).join('');
}
// 이미 렌더링된 원본 HTML(예: originalPreviewHtmlByNum에 캐시된 결과)에서
// <img> 태그를 등장 순서 그대로 뽑는다 — renderEditedText의 imgHtmls
// 인자로 그대로 넘기면 된다.
function imgHtmlsFromHtml(html) {
  return [...String(html || '').matchAll(/<img\b[^>]*>/g)].map(m => m[0]);
}
// editedRaw 텍스트 안의 "[이미지N]" 표시를 실제 <img>로 되돌리는 데 쓸
// 배열을 만든다 — 원본 blockXml을 다시 그려서(hwpBodyXmlToHtml은 이미
// 그림을 base64 <img>로 만들어주므로 그 결과에서 순서대로 뽑기만 하면
// 됨) 그 안의 <img> 태그들을 등장 순서 그대로 모은다. 텍스트에 그 표시가
// 아예 없으면(그림 없는 문제, 또는 편집하며 일부러 그림 표시를 지운
// 경우) 원본을 다시 그리는 비용 자체를 건너뛴다. 원본 HTML이 이미
// 렌더링돼 있으면(예: originalPreviewHtmlByNum) 다시 그릴 필요 없이
// imgHtmlsFromHtml을 바로 쓰는 편이 낫다 — 이 함수는 blockXml만 있고
// 아직 렌더링된 HTML이 없는 경우 전용.
async function imgHtmlsForEditedText(text, blockXml, entry) {
  // "[이미지1]" 뿐 아니라 크기 버튼이 붙인 "[이미지1@75]"도 있는지 봐야 한다 —
  // studentnote.html의 같은 이름 함수와 동일한 이유로 고침(2026-09-28,
  // 원장님 리포트: 크기 줄인 뒤 다시 열면 그림이 사라진 채 저장됨).
  if (!blockXml || !/\[이미지\d+(?:@\d{1,3})?\]/.test(String(text || ''))) return null;
  const html = await hwpBodyXmlToHtml(blockXml, entry);
  return imgHtmlsFromHtml(html);
}
// renderEditedText가 만드는 HTML을 다시 "$...$" 섞인 평문으로 되돌린다 —
// problembank.html "문제 수정"·오답노트 생성기의 "선택한 문제 미리보기"
// 양쪽 다, 처음 "수정"을 누를 때(아직 editedRaw가 없는 문제) 원본 렌더링
// 결과를 편집 칸에 미리 채워 넣는 용도로 쓴다.
//
// <img>는 그대로 남겨두면(순수 텍스트 칸이라) 저장할 때 원본 base64
// 그림 데이터가 통째로 다시 태워지거나(용량 폭탄), 아예 다른 처리 없이
// 지워지거나 둘 중 하나였다 — 실제로 후자가 벌어져서 그림 있는 문제를
// "행바꿈만 고치려고" 편집을 열었을 뿐인데 그림이 통째로 사라지는
// 신고가 있었다. 그림 자리는 "[이미지1]" 같은 순번 표시로만 남겨서
// 편집 칸에서도 그림이 있었다는 게 보이게 하고, 실제 그림은 그릴 때
// 원본을 다시 읽어 그 순번에 되돌려 끼운다(renderEditedText의
// imgHtmls 인자, imgHtmlsForEditedText 참고).
function htmlPreviewToDraftText(html) {
  let n = 0;
  return decodeXmlEntities(
    String(html || '')
      .replace(/<p[^>]*>/g, '\n\n')
      .replace(/<\/p>/g, '')
      .replace(/<br\s*\/?>/g, '\n')
      .replace(/<span class="eq">\\\(([\s\S]*?)\\\)<\/span>/g, (m, latex) => '$' + latex + '$')
      .replace(/<img\b[^>]*>/g, () => `[이미지${++n}]`)
      .replace(/<[^>]+>/g, '')
  ).trim();
}

// A run's children (text/equation/picture/table) are siblings, not nested
// in each other — collect each recognized tag type separately then merge
// back into document order by start offset, rather than assume any single
// regex can walk mixed sibling tags correctly.
function extractOrderedChildren(xml, tagNames) {
  const all = [];
  for (const tag of tagNames) {
    for (const b of findTopLevelBlocks(xml, tag)) all.push({ tag, ...b });
  }
  // A container tag (hp:rect or hp:tbl can each hold their own
  // <hp:t>/<hp:equation>/<hp:pic> deep inside their own subList/cells) gets
  // its inner content matched a SECOND time by that inner tag's own
  // independent scan above — findTopLevelBlocks only tracks nesting
  // relative to its OWN tag name, so it has no idea those matches sit
  // inside a container. Without this filter they'd render twice: once via
  // the container's own recursive rendering (hwpRectToHtml / hwpTblToHtml),
  // once again here as if they were direct run-level siblings — confirmed
  // against a real file where a table's per-cell "①" choice letters leaked
  // out and got double-processed by the OUTER choice-row detection too,
  // producing malformed mismatched HTML.
  // An <hp:equation> is ALSO a container, not just hp:rect/hp:tbl — its own
  // <hp:caption> can hold a full nested subList/paragraph/run/<hp:t> (HWP
  // stores an internal reference blob there, unrelated to the visible
  // equation itself). Without excluding it the same way, that caption's
  // <hp:t> got picked up as if it were an ordinary sibling of the equation
  // and rendered as garbled extra text right next to it — confirmed against
  // a real file (25년 9월 기출.hwpx 1번: a base64-looking string appeared
  // right after a correctly-rendered "A = 2x²+xy+y²").
  // NOTE: hp:equation is only added to the CONTAINERS list here (so ITS OWN
  // nested caption content gets excluded below), not to the "always keep"
  // clause the way hp:rect/hp:tbl are — a top-level equation doesn't need
  // that (it never contains itself, so the containment check alone already
  // keeps it), and adding it there by mistake once made an equation NESTED
  // inside an hp:rect (e.g. a "(가)/(나)" box's own equations) get kept a
  // SECOND time as a false top-level sibling too, duplicating the whole box
  // right after itself — confirmed against a real file (25년 9월 기출.hwpx
  // 11번).
  // <hp:pic> has the exact same <hp:caption> reference-blob structure as
  // <hp:equation> (same bug, different tag) — confirmed against a real file
  // (25년 9월 기출.hwpx 29번: a picture's caption leaked as garbled text
  // right after the picture itself).
  const containers = all.filter(b => b.tag === 'hp:rect' || b.tag === 'hp:tbl' || b.tag === 'hp:equation' || b.tag === 'hp:pic');
  const filtered = all.filter(b => b.tag === 'hp:rect' || b.tag === 'hp:tbl' || !containers.some(c => b.start > c.start && b.start < c.end));
  filtered.sort((a, b) => a.start - b.start);
  return filtered;
}

async function hwpPicToHtml(picXml, entry) {
  const refM = picXml.match(/binaryItemIDRef="([^"]+)"/);
  if (!refM || !entry) return '';
  const href = entry.manifestItems[refM[1]];
  if (!href) return '';
  const file = entry.zipData.file(href);
  if (!file) return '';
  try {
    const base64 = await file.async('base64');
    const ext = href.split('.').pop().toLowerCase();
    const mime = mediaTypeForExt(ext);
    // data-bin-id ties the rendered <img> back to its manifest entry
    // (binaryItemIDRef) and zip path — needed by problembank.html's
    // pre-upload image editor to know which BinData/ file to overwrite
    // when the user recolors an image's background.
    return `<img class="hwpImg" src="data:${mime};base64,${base64}" alt="" data-bin-id="${escapeHtml(refM[1])}" data-bin-href="${escapeHtml(href)}">`;
  } catch (e) { return ''; }
}

// header.xml's <hh:borderFills> defines every borderFillIDRef a table cell
// (or the table itself) can point at — each one independently sets all four
// sides' own type ("NONE" = invisible, anything else = drawn). We only need
// the "all four sides are NONE" bit (see hwpTblToHtml), not the full style/
// color/width per side.
async function parseBorderFillMap(zipData) {
  const map = new Map();
  const file = zipData.file('Contents/header.xml');
  if (!file) return map;
  const xml = await file.async('string');
  for (const b of findTopLevelBlocks(xml, 'hh:borderFill')) {
    const idM = b.text.match(/<hh:borderFill\b[^>]*\bid="(\d+)"/);
    if (!idM) continue;
    const sides = ['leftBorder', 'rightBorder', 'topBorder', 'bottomBorder'];
    const allNone = sides.every(side => {
      const sideM = b.text.match(new RegExp(`<hh:${side}\\b[^>]*\\btype="([A-Z]+)"`));
      return sideM && sideM[1] === 'NONE';
    });
    map.set(idM[1], allNone);
  }
  return map;
}
function borderFillAllNone(entry, id) {
  return !!(entry && entry.borderFills && entry.borderFills.get(id));
}

async function hwpTblToHtml(tblXml, entry) {
  const trs = findTopLevelBlocks(tblXml, 'hp:tr');
  let rowsHtml = '';
  // A row's own <hp:cellSz width="N"> (N in 1/100mm, same convention as
  // the table's own <hp:sz> above it) gives each column's real share of
  // the table's width — without applying it, every <td> falls back to the
  // browser's own auto-sizing (fit-to-content), which lets one cell with
  // long unwrapped text (e.g. a 3-line table-header label) balloon that
  // column out and push the whole table past its container, cutting off
  // whatever column comes after it (confirmed against a real file: "9월
  // 모의고사 대비 실전 모의고사 3회" 12번's 3-column survey-result table —
  // the 3rd column vanished off the edge entirely). Read it off the FIRST
  // row (headers, or the first data row if there's no header) — colSpan-
  // free rows only, since a spanned cell's width covers multiple columns
  // and would throw off a straight per-column reading.
  let colWidthsMm = null;
  for (let ri = 0; ri < trs.length && !colWidthsMm; ri++) {
    const tcs = findTopLevelBlocks(trs[ri].text, 'hp:tc');
    const widths = [];
    let allSingleSpan = true;
    for (const tc of tcs) {
      const spanM = tc.text.match(/<hp:cellSpan\s+colSpan="(\d+)"/);
      if (spanM && Number(spanM[1]) > 1) { allSingleSpan = false; break; }
      const wM = tc.text.match(/<hp:cellSz\s+width="(\d+)"/);
      if (!wM) { allSingleSpan = false; break; }
      widths.push(Number(wM[1]));
    }
    if (allSingleSpan && widths.length) colWidthsMm = widths;
  }
  for (const tr of trs) {
    const tcs = findTopLevelBlocks(tr.text, 'hp:tc');
    let rowHtml = '';
    for (const tc of tcs) {
      const spanM = tc.text.match(/<hp:cellSpan\s+colSpan="(\d+)"\s+rowSpan="(\d+)"/);
      const colSpan = spanM ? spanM[1] : '1';
      const rowSpan = spanM ? spanM[2] : '1';
      const subList = findTopLevelBlocks(tc.text, 'hp:subList')[0];
      const cellInner = subList ? await hwpBodyXmlToHtml(subList.text, entry) : '';
      // A HWP table's cells often aren't meant to draw a full grid — a table
      // is routinely used purely for LAYOUT/alignment (e.g. a "(가)/(나) 풀이
      // 과정" table where every content cell is intentionally borderless).
      // Our own `.hwpTbl td{border:1px solid...}` CSS has no way to know
      // that and boxes every cell uniformly — turn it off per cell where the
      // source's own border-fill says so.
      const fillM = tc.text.match(/<hp:tc\b[^>]*\bborderFillIDRef="(\d+)"/);
      const noBorderAttr = fillM && borderFillAllNone(entry, fillM[1]) ? ' style="border:none"' : '';
      rowHtml += `<td colspan="${colSpan}" rowspan="${rowSpan}"${noBorderAttr}>${cellInner}</td>`;
    }
    rowsHtml += `<tr>${rowHtml}</tr>`;
  }
  // Percentages, not the original mm values — those were calibrated for
  // THAT document's own page/column width, not whatever container this
  // ends up rendered into here (same reasoning already applied to a rect
  // box's own width elsewhere in this file). table-layout:fixed makes the
  // browser actually honor these instead of re-measuring content, which is
  // what makes text wrap WITHIN its own column instead of stretching it.
  const colgroup = colWidthsMm
    ? `<colgroup>${colWidthsMm.map(w => `<col style="width:${(w / colWidthsMm.reduce((a, b) => a + b, 0) * 100).toFixed(2)}%">`).join('')}</colgroup>`
    : '';
  const tableEl = `<table class="hwpTbl">${colgroup}${rowsHtml}</table>`;
  // The TABLE's OWN border-fill (on <hp:tbl> itself, separate from each
  // cell's) is a different thing again — a table with every cell borderless
  // (above) but the table's own border-fill visible is the "outer box only,
  // no inner grid" pattern (a derivation drawn inside one frame with no
  // visible cell divisions inside). Reuse the existing .hwpCondBox box style
  // (already defined in every page that renders this output) instead of
  // introducing a new one — confirmed against a real file (TAT11회 37번):
  // table borderFillIDRef 11 = solid all sides, every cell's own
  // borderFillIDRef 12 = all none, which without this rendered with NO
  // border anywhere even though the source clearly draws a frame around it.
  // "빈칸의 (가)~(라)에 알맞은 식은?" 유형처럼 각 행 첫 칸이 선택지 번호
  // (①~⑤) 하나뿐인 격자 표는, 위 TAT11회 37번(행렬 계산 과정) 표와 소스
  // 데이터(표 자체의 borderFillIDRef)만으로는 구분이 안 되지만, 이 경우엔
  // hwpCondBox 테두리가 오히려 안 어울리고 선지가 좁은 칸에 눌려 수식이
  // 중간에서 줄바꿈되기 쉽다는 리포트(원장님 스크린샷 — "[S+반] 1.
  // 평면좌표 개념 n.hwpx" 14번, studentnote.html에서 먼저 확인/수정) —
  // 첫 칸이 ①~⑤ 단독인 행이 2개 이상이면 선택지 표로 보고 테두리를
  // 씌우지 않는다.
  const choiceMarkerRowCount = (rowsHtml.match(/<td[^>]*><p>[①②③④⑤]<\/p><\/td>/g) || []).length;
  const looksLikeChoiceGrid = choiceMarkerRowCount >= 2;
  const tblFillM = tblXml.match(/^<hp:tbl\b[^>]*\bborderFillIDRef="(\d+)"/);
  if (!looksLikeChoiceGrid && tblFillM && !borderFillAllNone(entry, tblFillM[1])) return `<div class="hwpCondBox">${tableEl}</div>`;
  return tableEl;
}

// A "다음은 ~ 과정이다. (가), (나)에 알맞은 것은?"-style proof-completion
// question draws its blank(s) as an <hp:rect> SHAPE, not text — confirmed
// against a real file: a small rect (curSz ~11mm×5mm) with an EMPTY draw
// run is the literal empty box the student would fill in. HWP shape sizes
// here use HWPUNIT (1/7200 inch, confirmed by cross-checking this file's
// own <hp:pagePr> width/height against its real A4-ish page size), NOT the
// 1/100mm convention used elsewhere in this codebase for paragraph/table
// coordinates — the two must not be confused.
function hwpUnitToMm(u) { return u / 7200 * 25.4; }

function rectSizeMm(rectXml) {
  const m = rectXml.match(/<hp:curSz width="(\d+)" height="(\d+)"/);
  return m ? { w: hwpUnitToMm(Number(m[1])), h: hwpUnitToMm(Number(m[2])) } : null;
}

async function hwpRectToHtml(rectXml, entry) {
  const sub = findTopLevelBlocks(rectXml, 'hp:subList')[0];
  const inner = sub ? await hwpBodyXmlToHtml(sub.text, entry) : '';
  const hasContent = stripTags(inner).trim() !== '' || /<img/.test(inner);
  const sz = rectSizeMm(rectXml);
  if (!hasContent) {
    // A large EMPTY rect (real file: ~83mm×37mm, carrying nothing but a
    // stray colPr layout-switch control) is a structural/anchor artifact,
    // not a visible blank box — only small empty rects are genuine
    // fill-in-the-blank boxes. The width side of this used to cut off at
    // 40mm, but a real one-line answer-condition blank ("두 직선이 평행할
    // 조건은 [ ] 이다") can legitimately span close to half the column
    // width — confirmed against a real file: a 42.6mm×9.6mm blank box
    // (well short/single-line, nothing like the 37mm-tall artifact) was
    // being silently dropped as if it were the same kind of artifact.
    // Height alone already separates the two cases cleanly (9.6mm vs
    // 37mm), so only reject on width once it's wider than a full print
    // column (~86mm in these two-column layouts) — genuinely anomalous,
    // never a real inline blank.
    if (!sz || sz.w > 90 || sz.h > 20) return '';
    return `<span class="hwpBlankBox" style="width:${sz.w.toFixed(1)}mm;height:${sz.h.toFixed(1)}mm"></span>`;
  }
  // hwpBodyXmlToHtml's output is block-level (<p>, <div>...) — a <span> is
  // inline and CANNOT legally contain block children; the browser's own
  // error-recovery silently closes the span early and re-parents those
  // <p>s as SIBLINGS right after it, so the text visually lands outside
  // the box instead of inside it (confirmed by rendering a real question:
  // an empty bordered box appeared, with all its text below/outside it).
  // A <div> has no such restriction.
  //
  // NOT sizing this to the original rect's own w/h: those dimensions were
  // calibrated for THAT document's own page/column width, not whatever
  // container this ends up rendered into here — forcing them via
  // min-width regularly made the box wider than its own column and stick
  // out past the edge (confirmed against a real file). Let it size
  // naturally to its content instead, up to the container's own width.
  //
  // A <보기> ㄱ/ㄴ/ㄷ list (or a 조건박스) that hwpBodyXmlToHtml already
  // detected and boxed on its own doesn't need THIS rect's own border
  // drawn around it too — the source document's rect shape and our
  // automatic 보기/조건 detection can both fire for the very same content,
  // nesting two borders around one thing (confirmed against a real file:
  // one particular 보기 question came out with a visibly doubled/thicker
  // border than every other 보기 question in the same file, which only
  // ever gets the single automatic box). If the rect's ENTIRE content is
  // already exactly one such self-bordered box, skip the redundant one.
  const trimmedInner = inner.trim();
  const innerTopBlocks = findTopLevelBlocks(trimmedInner, 'div');
  const isSingleStyledBox = innerTopBlocks.length === 1 && innerTopBlocks[0].start === 0 &&
    innerTopBlocks[0].end === trimmedInner.length && /^<div class="hwp(Bogi|CondBox)"/.test(trimmedInner);
  if (isSingleStyledBox) return trimmedInner;
  // A small box whose ENTIRE content is just a bare condition-marker label
  // ("(가)"/"(나)"/"(다)", nothing else) is a fill-in-the-blank spot, not a
  // real multi-line condition — treatAsChar="1" on the source <hp:rect>
  // means HWP itself draws it INLINE, flowing as part of the surrounding
  // sentence ("...선택하는 경우의 수는 (가)"). A <div> is block-level and
  // forces a line break before/after it regardless (confirmed against a
  // real file: "위의...선택하는 경우의 수는 [box] 이때의 경우의 수는 3×
  // [box]" — both bare-(가) boxes landed on their own separate lines,
  // splitting what's really one running sentence). Render these small
  // bare-marker boxes as an inline <span> instead so they sit in the text
  // flow like the sentence intends — reusing the same small-box size
  // threshold as the empty-box case above.
  const subPCount = findTopLevelBlocks(sub ? sub.text : '', 'hp:p').length;
  const innerRaw = stripTags(stripEquationBlocksForRaw(stripRectBlocksForRaw(stripCtrlBlocks(sub ? sub.text : '')))).trim();
  const isBareMarkerBox = subPCount === 1 && /^\([가나다라마]\),?$/.test(innerRaw) &&
    sz && sz.w <= 40 && sz.h <= 20;
  if (isBareMarkerBox) {
    const pMatch = trimmedInner.match(/^<p>([\s\S]*)<\/p>$/);
    return `<span class="hwpRectBox hwpRectBoxInline">${pMatch ? pMatch[1] : trimmedInner}</span>`;
  }
  return `<div class="hwpRectBox">${inner}</div>`;
}

// stripTags has no concept of nesting — for a paragraph that CONTAINS an
// <hp:rect> or <hp:tbl> (each can hold their own nested paragraphs/
// markers), it exposes their deeply-nested text as if it belonged
// directly to the outer paragraph. That fooled hwpBodyXmlToHtml's
// choice/보기 detection into treating an already-rendered, already-boxed
// rect (e.g. a <보기> ㄱㄴㄷ list drawn inside a real hp:rect box) as raw
// unprocessed text and wrapping it in a SECOND, redundant box around the
// first, and separately treating a table's own per-cell "①②③④⑤" choice
// letters as if they belonged to the OUTER paragraph (both confirmed
// against real files). Strip rect/table blocks out before computing
// `.raw` so detection only ever sees a paragraph's own direct text.
function stripRectBlocksForRaw(xml) {
  const blocks = [...findTopLevelBlocks(xml, 'hp:rect'), ...findTopLevelBlocks(xml, 'hp:tbl')].sort((a, b) => a.start - b.start);
  let out = '';
  let pos = 0;
  for (const b of blocks) { out += xml.slice(pos, b.start); pos = b.end; }
  out += xml.slice(pos);
  return out;
}

// A fill-in-the-blank walkthrough ("①~⑤에 들어갈 알맞은 식은?") types the
// blank labels ①②③④⑤ AS LITERAL CHARACTERS INSIDE an equation's own
// <hp:script> (e.g. "{BOX{~~①~~}}"), not as separate visible text next to
// real choice content — confirmed against a real file. Without this
// exclusion, `.raw`'s choice-marker detection (which only checks for the
// BARE ①-⑤ characters anywhere in the paragraph) mistook that for an
// actual multiple-choice answer list and ran formatChoiceRow's HTML split
// right through the middle of the equation's own already-rendered "\(...\)"
// KaTeX span (split boundaries come from `.raw` character positions but are
// applied to `.inner`'s HTML string) — cutting one equation into two
// fragments and leaving the delimiter unmatched, so KaTeX gave up and the
// raw "\boxed{" source text showed through literally instead of rendering.
function stripEquationBlocksForRaw(xml) {
  const blocks = findTopLevelBlocks(xml, 'hp:equation');
  let out = '';
  let pos = 0;
  for (const b of blocks) { out += xml.slice(pos, b.start); pos = b.end; }
  out += xml.slice(pos);
  return out;
}

// hp:tab/hp:lineBreak/hp:fwSpace are inline formatting controls that can
// sit NESTED INSIDE <hp:t>...</hp:t> itself (verified against real files —
// not just as sibling elements), so they have to be swapped for their
// HTML equivalent BEFORE the surrounding text gets escaped, or they leak
// through as literal "&lt;hp:tab .../&gt;" text.
//
// <hp:lineBreak/> (Shift+Enter — a soft newline WITHIN one paragraph, not
// a new <hp:p>) used to become a hard <br>, but that's HWP's OWN page
// re-wrapping the line to fit the ORIGINAL document's column width, not a
// meaningful structural break — the same "different container, don't
// preserve the original's exact wrap point" reasoning already applied to
// a box's own width elsewhere in this file. A real structural break
// (separate condition clauses etc.) is already a separate <hp:p>, handled
// with its own <p> tag elsewhere — this is only ever the leftover
// mid-sentence kind. Confirmed against a real file: a small inline
// fill-in-the-blank box ("...선택하는 경우의 수는 (가)") had one of these
// right after it, forcing "이때의 경우의 수는 3×(가)" onto an unwanted new
// line even though it's the same running sentence. Treat it as a plain
// space instead, and let the browser re-wrap naturally.
function hwpInlineControlsToHtml(raw) {
  return raw
    .replace(/<hp:lineBreak\b[^>]*\/>/g, ' ')
    .replace(/<hp:tab\b[^>]*\/>/g, '    ')
    .replace(/<hp:fwSpace\b[^>]*\/>/g, ' ')
    .replace(/<hp:[a-zA-Z]+\b[^>]*\/>/g, '')
    .replace(/<hp:[a-zA-Z]+\b[^>]*>[\s\S]*?<\/hp:[a-zA-Z]+>/g, '');
}

async function hwpRunInnerToHtml(runXml, entry) {
  runXml = stripCtrlBlocks(runXml);
  const children = extractOrderedChildren(runXml, ['hp:t', 'hp:equation', 'hp:pic', 'hp:tbl', 'hp:rect']);
  let out = '';
  for (const c of children) {
    if (c.tag === 'hp:t') {
      const textM = c.text.match(/<hp:t\b[^>]*>([\s\S]*?)<\/hp:t>/);
      const raw = textM ? textM[1] : '';
      // 줄바꿈(<hp:lineBreak/>)은 아래에서 다음 내용이 글머리표(∗ 등)일 때만 진짜 줄바꿈으로 살린다
      const cleaned = hwpInlineControlsToHtml(raw.replace(/<hp:lineBreak\b[^>]*\/>/g, '\uE000'));
      out += escapeHtml(decodeXmlEntities(cleaned)).replace(/\n/g, '<br>');
    } else if (c.tag === 'hp:equation') {
      // HWP adds xml:space="preserve" to <hp:script> whenever the script
      // text has meaningful leading/trailing whitespace (confirmed against
      // a real file: choice-list equations like " 3 sqrt6 " get this
      // attribute, plain ones don't) — an exact "<hp:script>" match missed
      // that variant entirely and silently dropped the whole equation with
      // no fallback either, since the empty rawScript short-circuits both
      // branches below.
      const sm = c.text.match(/<hp:script\b[^>]*>([\s\S]*?)<\/hp:script>/);
      const rawScript = sm ? decodeXmlEntities(sm[1]) : '';
      let latex = '';
      try { latex = rawScript ? convertHwpEquationToLatex(rawScript) : ''; } catch (e) { latex = ''; }
      if (latex) {
        // escapeHtml is essential here, not cosmetic — an unescaped bare "<"
        // immediately followed by a letter (e.g. "-6<k<2", very common in
        // inequality choices) gets tag-sniffed by the browser's own HTML
        // parser when this string is later assigned via innerHTML: it reads
        // "<k" as the start of an unknown tag and swallows everything up to
        // the next literal ">" it can find ANYWHERE later in the page as
        // that tag's content, silently eating other choices/questions along
        // the way (confirmed against a real file — "-6<k<2"/"-4<k<4"/
        // "-2<k<6" each vanished this way while "k<-2"/"k>6", whose "<"/">"
        // aren't followed by a letter, survived untouched). KaTeX's own
        // auto-render delimiter scan reads back the DECODED text content
        // (real "<"/">" chars), so escaping here doesn't change what KaTeX
        // sees at all — it only stops the HTML parser from misreading it.
        out += ` <span class="eq">\\(${escapeHtml(latex)}\\)</span> `;
      } else if (rawScript) {
        // Conversion failed outright — show the script text instead of
        // silently dropping the equation (a visible, ugly fallback beats a
        // missing chunk of the question a student can't even tell is gone).
        out += ` <span class="eqFallback">${escapeHtml(rawScript)}</span> `;
      }
    } else if (c.tag === 'hp:pic') {
      out += await hwpPicToHtml(c.text, entry);
    } else if (c.tag === 'hp:tbl') {
      out += await hwpTblToHtml(c.text, entry);
    } else if (c.tag === 'hp:rect') {
      out += await hwpRectToHtml(c.text, entry);
    }
  }
  // 글머리표(∗ ※ • *)로 시작하는 조건들이 Shift+Enter로 줄을 나눈 경우: 줄바꿈을 살리고, 그 밖의 줄바꿈은 예전처럼 공백으로 둔다
  return out.replace(/\uE000\s*(?=<span class="eq">\\\(\s*(?:\*|\\ast)\s*\\\)|[∗※•*])/g, '<br>').replace(/\uE000/g, ' ');
}

// Converts a fragment containing one or more sibling <hp:run> elements
// (not necessarily wrapped in a <hp:p>) — used for the quick-answer runs
// extractQuickAnswerXml already hands back.
async function hwpFragmentRunsToHtml(xml, entry) {
  const runs = findTopLevelBlocks(xml, 'hp:run');
  let out = '';
  for (const r of runs) out += await hwpRunInnerToHtml(r.text, entry);
  return out;
}

// A "①...⑤" choice list is normally one paragraph with tab characters
// between choices — converted to a handful of literal spaces, those read
// as cramped/lopsided rather than evenly laid out. When 2+ circled-number
// markers show up in the same paragraph, split on them and lay the
// choices out as a wrapping flex row instead. The question STEM is
// routinely glued into the SAME paragraph right before the first marker
// ("...범위는?①-3≤m≤...") — confirmed against a real file — so anything
// before that first marker has to be split off as its own line, or it
// silently becomes a fake "choice item" with no marker of its own.
// paraInners: one inner-HTML string per SOURCE paragraph that carries
// choice markers (the caller passes each original <hp:p>'s own inner HTML
// separately, not pre-joined) — a real file lays choices out as 2/2/1 per
// line rather than a uniform grid (long fraction-heavy choices don't fit
// 3-per-row), so each source paragraph becomes its own row with exactly
// as many columns as it originally held, instead of every choice getting
// reflowed into a fixed 3-column grid regardless of the source layout.
// "위에서 ①~⑤에 들어갈 알맞은 식이 아닌 것은?" — a RANGE reference
// ("from ① through ⑤"), the same idea as formatConditionBox's own
// "(가)~(라)" guard, but for circled-number choice markers instead of
// (가)(나)(다)(라) condition labels. Without this, a question's own
// instruction sentence mentioning "①~⑤" got mistaken for 2 real choice
// items ("①~" and "⑤에 들어갈...") and merged into the SAME grid as the
// actual 5 choices right after it — confirmed against a real file
// ([S+반] 2. 직선의 방정식 진도미션 30번): a clean 5-choice row came out
// as a garbled 7-item grid with the question's own sentence fragments
// mixed in as fake choices.
function hasRealChoiceMarker(text) {
  return /[①②③④⑤]/.test(text.replace(/[①②③④⑤]\s*~\s*[①②③④⑤]/g, ''));
}
function formatChoiceRow(paraInners) {
  const rows = [];
  let prefixHtml = '';
  paraInners.forEach((inner, idx) => {
    const markerIdx = inner.search(/[①②③④⑤]/);
    if (markerIdx === -1) return;
    // The question STEM is routinely glued into the SAME paragraph right
    // before the first marker ("...범위는?①-3≤m≤...") — confirmed against
    // a real file — so anything before that first marker has to be split
    // off as its own line, or it silently becomes a fake "choice item"
    // with no marker of its own. Only the first paragraph can have this.
    if (idx === 0 && markerIdx > 0) prefixHtml = inner.slice(0, markerIdx).trim();
    const parts = inner.slice(markerIdx).split(/(?=[①②③④⑤])/).map(s => s.trim()).filter(Boolean);
    if (parts.length) rows.push(parts);
  });
  const totalItems = rows.reduce((n, r) => n + r.length, 0);
  if (totalItems < 2) return null;
  // Use the LARGEST row's item count as a single SHARED column count for
  // every row, instead of each row getting its own column count. The
  // common "3 then 2" layout (5 short choices) needs ④ sitting directly
  // under ①, ⑤ under ② — two independently-sized grids (3 columns, then
  // 2 columns) can't align like that since their column widths differ.
  // A shared template fixes that (a short row just leaves trailing
  // columns empty) while still keeping a real 2/2/1 layout (long
  // fraction-heavy choices that don't fit 3-per-row) visually distinct
  // from a plain 3/2 — both confirmed against real files.
  // 그림 선택지(그래프 등)는 원본에서 그림 하나가 문단 하나를 통째로
  // 차지하는 게 보통이라(그림이 커서 한 줄에 여러 개 못 넣음) — 원래
  // 문단 구조를 그대로 살리는 위 규칙을 그대로 쓰면 매번 "한 줄에 하나"
  // 그리드가 된다(문단마다 항목 1개 = cols 1). 화면·인쇄에서 세로 공간을
  // 너무 많이 차지한다는 리포트(2026-09-28, 원장님 확인: "92번") — 그림이
  // 하나라도 있으면 원래 문단 구분은 버리고 전부 한 줄에 모아 2열 고정
  // 그리드로 다시 채운다(순서는 그대로 유지).
  const hasImage = rows.some(r => r.some(p => /<img\b/i.test(p)));
  if (hasImage) {
    const flat = rows.flat();
    const gridHtml = `<div class="choiceRow imgChoiceRow" style="grid-template-columns:repeat(2,1fr)">${flat.map(p => `<span class="choiceItem">${p}</span>`).join('')}</div>`;
    return (prefixHtml ? `<p>${prefixHtml}</p>` : '') + gridHtml;
  }
  const cols = Math.max(...rows.map(r => r.length));
  const rowsHtml = rows.map(parts =>
    `<div class="choiceRow" style="grid-template-columns:repeat(${cols},1fr)">${parts.map(p => `<span class="choiceItem">${p}</span>`).join('')}</div>`
  ).join('');
  return (prefixHtml ? `<p>${prefixHtml}</p>` : '') + rowsHtml;
}

// Multi-part "다음 조건을 만족시킬 때..." problems label each condition
// (가)/(나)/(다)... — normally boxed off in the source, same idea as a
// <보기> list but for whole condition clauses instead of ㄱ/ㄴ/ㄷ items.
// These markers usually sit mid-paragraph with no line break between them
// ("...16이다.(나) 0≤x≤8에서...") rather than each getting its own
// paragraph, so — unlike the ㄱ/ㄴ/ㄷ/ㄹ case — this has to split within
// a single paragraph's own HTML rather than group separate paragraphs.
const CONDITION_MARKERS = ['(가)', '(나)', '(다)', '(라)', '(마)'];

function formatConditionBox(inner, rawText) {
  const foundCount = CONDITION_MARKERS.filter(mk => rawText.includes(mk)).length;
  if (foundCount < 2) return null;
  // "(가)~(라)에 알맞은 것을 써넣으시오" — a RANGE reference ("from (가)
  // through (라)"), not a real list of separate conditions. Confirmed
  // against a real file: this sentence has 2+ markers and enough
  // substantive text around them to slip past the enumeration check below
  // (the closing "(라)에 알맞은 것을 써넣으시오." clause reads as
  // "substantive"), wrongly wrapping the question's own instruction
  // sentence in a condition box instead of leaving it as plain text.
  if (/\([가나다라마]\)\s*~/.test(rawText)) return null;
  // "위의 과정에서 (가), (마)에 알맞은 것을 잘못 짝지은 것은?" / "위의
  // 과정에서 (가),(나)에 알맞은 식을 f(m), g(m)이라 할 때 ...의 값은?" —
  // "위의 과정에서 (가),(마)에..." / "다음은 ... 간단히 하는 과정이다.
  // (가),(나)에 사용된 집합의 연산 법칙을 구하시오." — both are QUESTIONS
  // that introduce or refer back to a derivation (always shown separately
  // in its own hwpRectBox/table just above or below), not a real multi-
  // clause condition list — the "clauses" here are just a trailing marker
  // + comma, e.g. "(가),", with no substantive content of their own. Both
  // slipped past the substantive-count check below because the
  // surrounding sentence fragments are long enough to count as
  // substantive on their own. Confirmed against real files: this produced
  // an orphaned extra box right next to the derivation's own box/table,
  // reading as "box next to box" when the user just wants it read as
  // plain connected prose. "과정이다"/"과정에서" appearing anywhere in the
  // sentence is the reliable, common signal for this whole family —
  // excluded the same way as the range reference above, rather than
  // boxed.
  if (/과정이다|과정에서|짝지은\s*것/.test(rawText)) return null;
  // The same "질문 문장" case above can ALSO show up as its OWN separate
  // paragraph in the source — e.g. "26. 다음은 ~ 과정이다."가 한 문단,
  // "(가),(나)에 사용된 집합의 연산 법칙을 구하시오."가 별도 문단인 실제
  // 파일 확인됨. 이 문단만 놓고 보면 "과정이다"가 안 보여서 위 검사를
  // 그냥 통과해버린다. 하지만 이런 문장은 항상 "구하시오/쓰시오/고르시오/
  // 것은?/값은?"처럼 질문으로 끝난다 — 진짜 조건절(예: "(가) a≠0일 때 ~")은
  // 그렇게 끝나지 않으므로, 문장 끝 패턴으로 앞 문단과 상관없이 잡아낸다.
  // "(단, a<b)" 단서절이나 "[4점]" 배점 표시가 질문 끝에 붙으면 위 문장끝
  // 패턴이 더 이상 진짜 문자열의 끝(&#x24;)이 아니게 돼서 안 걸린다 — 실제
  // 파일에서 확인됨: "...f(b-a)의 값은? (단, a<b) [4점]"가 그대로 조건
  // 박스로 잘못 묶임. 검사 직전에 그 꼬리만 떼어내고 문장 자체의 끝을
  // 본다(원래 rawText는 그대로 둬서 다른 로직에 영향 없음).
  const forEndingCheck = rawText.trim()
    .replace(/\[\s*\d*\s*점\s*\]\s*$/, '')
    .replace(/\(\s*단\s*,[^)]*\)\s*$/, '')
    .trim();
  if (/(구하시오|쓰시오|고르시오|짝지은\s*것|것은|값은)[.?]?\s*$/.test(forEndingCheck)) return null;
  const parts = inner.split(/(?=\([가나다라마]\))/).map(s => s.trim()).filter(Boolean);
  if (parts.length < 2) return null;
  // A plain enumeration of blank labels ("빈칸의 (가), (나), (다), (라)에
  // 알맞은 식은?") matches the same "(가)(나)..." pattern but ISN'T a real
  // multi-clause condition list — each "part" is just the marker plus a
  // trailing comma, nothing else. Boxing that produced a box the source
  // document never had (confirmed against a real file). Require most
  // parts to carry real content beyond the marker itself before boxing.
  const substantiveCount = parts.filter(p => {
    const stripped = stripTags(p).replace(/^\([가나다라마]\)/, '').replace(/[,.\s]/g, '');
    return stripped.length >= 2;
  }).length;
  if (substantiveCount < parts.length - 1) return null;
  return `<div class="hwpCondBox">${parts.map(p => `<p>${p}</p>`).join('')}</div>`;
}

// Converts a body of one or more <hp:p> paragraphs (a question's
// blockXml, an endnote's full subList, or a table cell's subList) to HTML.
// opts.skipChoiceDetect — 해설/끝주([정답]/[풀이]) 내용을 그릴 때 켠다.
// "[정답] ④ ..."처럼 정답 번호를 문장 속에서 그냥 언급하는 것뿐인데도
// hasRealChoiceMarker가 이걸 진짜 선택지 목록으로 오인해서, 바로 뒤
// [풀이] 문단까지 "선택지 run"으로 한데 묶어버리고 formatChoiceRow가
// 각 문단에서 "마지막 마커 앞쪽"을 통째로 버리는 바람에 실제 풀이
// 과정이 전부 사라지는 문제가 있었다(실제 파일 확인: "신도고" 해설 —
// [정답] 문단과 [풀이] 문단이 인접해 있으면 markerCount>=2로 걸려서
// [풀이]의 실제 유도 과정이 통째로 날아가고 "④이다."만 남았음). 문제
// 본문(진짜 ①~⑤ 선택지가 있는 곳)에는 이 옵션을 안 켜서 기존 동작을
// 그대로 유지한다.
// A choice list where every option is a PICTURE (e.g. 5 different graphs)
// instead of text is laid out as a table: one column holding just the bare
// ①-⑤ marker, the other holding the image. hwpTblToHtml already recognizes
// this exact shape as "looksLikeChoiceGrid" (to skip drawing an outer frame
// box around it), but until now that table still just rendered as one
// opaque <table> — and since stripRectBlocksForRaw deliberately erases an
// <hp:tbl>'s own marker text out of `.raw` (so it can't leak into a
// SURROUNDING paragraph's choice detection), a paragraph whose ENTIRE
// content is nothing but this table ended up with `.raw` completely empty,
// and the whole table — 5 real answer choices — silently vanished from the
// multiple-choice answer list entirely, absorbed into the question's own
// stem instead (confirmed against a real file: "2026 9월 2학기 중간고사
// 대비 일일일모 450제.hwpx" 117번, a coordinate-plane-graph choice set —
// 0 choices came out, stem ballooned to 700K+ characters). This reads the
// same marker-cell/content-cell row shape directly and returns real
// per-choice HTML, so the caller below can wire it into the exact same
// choiceItem/choiceRow structure a plain-text "①②③④⑤" list produces.
async function extractImageChoiceItems(tblXml, entry) {
  const trs = findTopLevelBlocks(tblXml, 'hp:tr');
  const items = [];
  for (const tr of trs) {
    const tcs = findTopLevelBlocks(tr.text, 'hp:tc');
    // A row can hold MORE THAN ONE marker+content pair (2 columns of
    // "①/그림 ②/그림" side by side, not just one "①/그림" per row) —
    // confirmed against a real file (117번): each data row is 4 cells,
    // [marker][image][marker][image]. Scan every cell for a marker instead
    // of assuming just one per row, and pair each with the very next cell.
    for (let ci = 0; ci < tcs.length; ci++) {
      const subList = findTopLevelBlocks(tcs[ci].text, 'hp:subList')[0];
      const cellRaw = subList ? decodeXmlEntities(stripTags(subList.text)).trim() : '';
      if (!/^[①②③④⑤]$/.test(cellRaw)) continue;
      let contentHtml = '';
      if (ci + 1 < tcs.length) {
        const contentSubList = findTopLevelBlocks(tcs[ci + 1].text, 'hp:subList')[0];
        if (contentSubList) contentHtml = await hwpBodyXmlToHtml(contentSubList.text, entry);
      }
      items.push({ marker: cellRaw, html: contentHtml });
    }
  }
  return items.length >= 2 ? items : null;
}

async function hwpBodyXmlToHtml(xml, entry, opts) {
  const skipChoiceDetect = !!(opts && opts.skipChoiceDetect);
  const paras = findTopLevelBlocks(xml, 'hp:p');
  const items = [];
  for (const p of paras) {
    const inner = await hwpFragmentRunsToHtml(p.text, entry);
    if (!inner.trim()) continue;
    // `.raw` has to reflect the SAME content `.inner` actually renders, or
    // detection gets fooled by text that's invisible/already-handled
    // elsewhere. Two real cases found: (1) a run's own <hp:ctrl> can wrap
    // an entire hidden <hp:endNote> ("[정답] ③ ...") that hwpRunInnerToHtml
    // already excludes from `.inner` via stripCtrlBlocks — without the
    // same exclusion here, a stray circled-number answer letter buried in
    // that hidden endnote reference falsely looked like a REAL choice
    // marker, pulling the whole stem paragraph into the choice-merge run
    // and then silently dropping it (its clean `.inner` has no markers of
    // its own to find). (2) an <hp:rect> shape's nested content, already
    // independently rendered as its own box — see stripRectBlocksForRaw.
    // (3) an <hp:equation>'s own script text can itself contain a bare
    // ①-⑤ as a decorative fill-in-blank label ("box{~~①~~}") — see
    // stripEquationBlocksForRaw.
    const raw = decodeXmlEntities(stripTags(stripEquationBlocksForRaw(stripRectBlocksForRaw(stripCtrlBlocks(p.text))))).trim();
    // raw가 텅 비었다는 건 이 문단의 전부가 표(테이블) 하나였고 그 표 안의
    // 글자(예: ①②③④⑤)가 stripRectBlocksForRaw에 의해 통째로 지워졌다는
    // 뜻이다(원래는 그 표가 다른 문단 쪽으로 새어나가 오인식하는 걸 막으려는
    // 의도) — 이 경우 그 표가 정말로 "①/그림, ②/그림..." 같은 이미지 선택지
    // 표인지 직접 확인해서, 맞으면 지문에 그대로 묻히게 두지 않고 진짜
    // 선택지로 뽑아낸다(extractImageChoiceItems 위 주석 참고).
    if (!raw) {
      const tblBlocks = findTopLevelBlocks(p.text, 'hp:tbl');
      if (tblBlocks.length === 1) {
        const choiceItems = await extractImageChoiceItems(tblBlocks[0].text, entry);
        if (choiceItems) {
          const cols = choiceItems.length;
          const rowHtml = `<div class="choiceRow" style="grid-template-columns:repeat(${cols},1fr)">${choiceItems.map(it => `<span class="choiceItem">${it.marker}${it.html}</span>`).join('')}</div>`;
          items.push({ raw: '', inner: rowHtml, prebuiltChoiceRow: rowHtml });
          continue;
        }
      }
    }
    items.push({ raw, inner });
  }

  // A picture choice list can also come as PLAIN PARAGRAPHS with the marker
  // and its image in SEPARATE paragraphs, not glued into one paragraph and
  // not inside a <hp:tbl> either — confirmed against a real file ("[교과서
  // 미션] 도형의 방정식 모의3점" 92번): paragraph order is
  // [image][①][image][②][image][③][image][④][image][⑤], each image
  // paragraph's `.raw` is just an auto-generated "그림입니다..." caption
  // (no marker) and each marker paragraph's `.raw` is the bare circled
  // digit alone — so a marker paragraph is always its own 1-item "run"
  // (the image paragraphs on both sides break hasRealChoiceMarker), never
  // reaching the "2+" threshold below, and each fell through as an
  // isolated stray "①"/"②"/... line with its picture on a separate line
  // right above it (visually readable but stacked one-per-row, and
  // invisible to "선지 빼기"/2-column layout since it's not a real
  // .choiceRow). Pair up a run of 2+ consecutive [image-only, marker-only]
  // (or [marker-only, image-only]) paragraphs into one prebuilt choiceRow,
  // the same way extractImageChoiceItems does for a real table.
  {
    const isPureMarker = it => /^[①②③④⑤]$/.test(it.raw.trim());
    const isPureImage = it => !hasRealChoiceMarker(it.raw) && /<img\b/i.test(it.inner);
    const merged = [];
    let j = 0;
    while (j < items.length) {
      let k = j;
      const pairs = [];
      while (k + 1 < items.length) {
        const a = items[k], b = items[k + 1];
        let markerIt = null, imgIt = null;
        if (isPureImage(a) && isPureMarker(b)) { imgIt = a; markerIt = b; }
        else if (isPureMarker(a) && isPureImage(b)) { markerIt = a; imgIt = b; }
        else break;
        pairs.push({ marker: markerIt.raw.trim(), html: imgIt.inner });
        k += 2;
      }
      if (pairs.length >= 2) {
        const gridHtml = `<div class="choiceRow imgChoiceRow" style="grid-template-columns:repeat(2,1fr)">${pairs.map(p => `<span class="choiceItem">${p.marker}${p.html}</span>`).join('')}</div>`;
        merged.push({ raw: '', inner: gridHtml, prebuiltChoiceRow: gridHtml });
        j = k;
      } else {
        merged.push(items[j]);
        j++;
      }
    }
    items.length = 0;
    items.push(...merged);
  }

  // Some picture choice lists have the ①②③④⑤ label BAKED INTO the picture
  // itself (a cropped screenshot that already shows "① [graph]" as one
  // image) — no marker text exists anywhere in the XML for these, so
  // neither pairing pass above can find them. Confirmed against the same
  // real file ("[교과서미션] 도형의 방정식 모의3점" 62번): stem text, then
  // the stem's own single figure (a lone image paragraph), then TWO
  // side-by-side borderless 2-cell tables (each cell just one image — a
  // 2-up image pair with no text at all) and a trailing lone image
  // paragraph — 5 images, zero marker characters anywhere. Detect a RUN
  // that STARTS at a real 2-cell all-image table (never at a lone image,
  // so the stem's own single figure — always alone, never a paired table —
  // can't be mistaken for the first choice) and extends through further
  // paired-image tables and/or trailing lone "그림입니다..." image
  // paragraphs; only treat it as a choice list once 4+ images are
  // collected (a real 객관식 always has 4 or 5), so an incidental pair of
  // illustration images elsewhere doesn't get swept in by accident.
  function pairedImageTableCells(inner) {
    const trs = [...inner.matchAll(/<tr>([\s\S]*?)<\/tr>/g)];
    if (trs.length !== 1) return null;
    const tds = [...trs[0][1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/g)].map(m => m[1]);
    if (tds.length !== 2) return null;
    const imgs = tds.map(td => {
      const stripped = td.replace(/^\s*<p>/, '').replace(/<\/p>\s*$/, '').trim();
      const m = stripped.match(/^(<img\b[^>]*>)$/);
      return m ? m[1] : null;
    });
    return imgs.every(Boolean) ? imgs : null;
  }
  {
    const isPairedImageTable = it => it.raw === '' && /^<table\b/.test(it.inner.trim()) && !!pairedImageTableCells(it.inner);
    const isBareImagePara = it => /^그림입니다\./.test(it.raw) && /<img\b/i.test(it.inner);
    const bareImg = it => (it.inner.match(/<img\b[^>]*>/) || [])[0];
    const merged2 = [];
    let j = 0;
    while (j < items.length) {
      const cells = isPairedImageTable(items[j]) ? pairedImageTableCells(items[j].inner) : null;
      if (!cells) { merged2.push(items[j]); j++; continue; }
      const collected = [...cells];
      let k = j + 1;
      while (k < items.length) {
        const c2 = isPairedImageTable(items[k]) ? pairedImageTableCells(items[k].inner) : null;
        if (c2) { collected.push(...c2); k++; continue; }
        if (isBareImagePara(items[k]) && bareImg(items[k])) { collected.push(bareImg(items[k])); k++; continue; }
        break;
      }
      if (collected.length >= 4) {
        const gridHtml = `<div class="choiceRow imgChoiceRow" style="grid-template-columns:repeat(2,1fr)">${collected.map(h => `<span class="choiceItem">${h}</span>`).join('')}</div>`;
        merged2.push({ raw: '', inner: gridHtml, prebuiltChoiceRow: gridHtml });
        j = k;
      } else {
        merged2.push(items[j]);
        j++;
      }
    }
    items.length = 0;
    items.push(...merged2);
  }

  // A "①...⑤" choice list is normally one paragraph with tab characters
  // between choices, but a real file showed it can also be split across
  // SEPARATE paragraphs (line-wrap in the source document — e.g. "①②" in
  // one paragraph, "③④" in the next, and a lone "⑤" in a third). Treating
  // each paragraph in isolation left that lone "⑤" outside the choice box
  // entirely, since a single marker never meets the "2+ per paragraph"
  // threshold. Merge a RUN of consecutive marker-bearing paragraphs first
  // and count markers across the whole run, before resolving anything else.
  //
  // A <보기> ㄱ/ㄴ/ㄷ/ㄹ list has the OPPOSITE problem in a different real
  // file: all 4 items sat glued into ONE single paragraph ("ㄱ. ...ㄴ.
  // ...ㄷ. ...ㄹ. ...") instead of one-per-paragraph, so the cross-paragraph
  // grouping below (which counts consecutive ㄱ-prefixed PARAGRAPHS) never
  // fires — it only ever sees that one paragraph, never reaching its "2+"
  // threshold. formatBogiBox handles that single-paragraph case directly,
  // the same way formatConditionBox already does for (가)(나)(다).
  function formatBogiBox(inner, rawText) {
    const count = (rawText.match(/[ㄱ-ㅎ]\s*[.)]/g) || []).length;
    if (count < 2) return null;
    const markerIdx = inner.search(/[ㄱ-ㅎ]\s*[.)]/);
    if (markerIdx === -1) return null;
    const prefix = inner.slice(0, markerIdx).trim();
    const parts = inner.slice(markerIdx).split(/(?=[ㄱ-ㅎ]\s*[.)])/).map(s => s.trim()).filter(Boolean);
    if (parts.length < 2) return null;
    const box = `<div class="hwpBogi">${parts.map(p => `<p>${p}</p>`).join('')}</div>`;
    return prefix ? `<p>${prefix}</p>${box}` : box;
  }
  function resolveSingle(it) {
    const condBox = formatConditionBox(it.inner, it.raw);
    if (condBox) return condBox;
    // it.inner can itself contain block-level content (a hwpRectBox <div>,
    // from an <hp:rect> that held real paragraphs, OR a <table> from an
    // <hp:tbl>) — a <p> cannot legally contain a <div> or a <table>, and
    // wrapping either in one anyway just repeats the same "browser
    // silently un-nests it" bug one level up: the browser auto-closes the
    // <p> right before the block element starts, so the block ends up as
    // a sibling instead of a child, and the source's own closing </p>
    // becomes an orphaned tag the browser just drops — the resulting box/
    // table position on screen no longer matches what the HTML source
    // actually says (confirmed against a real file: 15번's derivation
    // table ended up in the wrong spot for exactly this reason). Use a
    // <div> wrapper instead whenever that's the case; plain <p> still
    // handles everything else exactly as before.
    if (/<div\b|<table\b/.test(it.inner)) return `<div>${it.inner}</div>`;
    // 문제 번호 바로 뒤에 원본 출처 표시("[2006년 11월 고1 16번]")가 오면
    // 그 뒤로 본문이 같은 줄에 바로 이어져 읽기 불편하다는 요청 — 괄호
    // 표시 바로 뒤에서 줄을 바꿔 본문이 다음 줄부터 시작하게 한다. 문단
    // 전체가 대괄호 하나뿐인 경우(다음 문제의 제목 줄 등)는 이 정규식이
    // 요구하는 "괄호 뒤에 실제 내용이 더 있음" 조건을 만족 못 해 여기
    // 안 걸리고, looksLikeNextQuestionMarker 등 원래 경로로 그대로 처리됨.
    const citeMatch = /^(\[[^\]]+\])(\s*)([\s\S]+)$/.exec(it.inner.replace(/^\s+/, ''));
    if (citeMatch && citeMatch[3].trim()) return `<p>${citeMatch[1]}<br>${citeMatch[3]}</p>`;
    // 문항 중간에 수식만 단독으로 한 줄 차지하는 경우(예: "PA²-PB²=5")가
    // 왼쪽 정렬로 남아 있으면 보기 안 좋다는 리포트 — 그 줄이 다른
    // 한글/텍스트 없이 수식(.eq span)만으로 이루어졌는지 확인해서, 맞으면
    // 가운데 정렬용 클래스를 붙인다. 일반 문장 속에 낀 인라인 수식은
    // 그대로 좌측 정렬 문단 안에 남는다(이 조건에 안 걸림).
    const trimmedInner = it.inner.trim();
    const isEqOnlyLine = trimmedInner !== '' && /^(<span class="eq">[\s\S]*?<\/span>\s*)+$/.test(trimmedInner);
    if (isEqOnlyLine) return `<p class="eqLine">${it.inner}</p>`;
    return `<p>${it.inner}</p>`;
  }
  const resolved = [];
  let i = 0;
  while (i < items.length) {
    // extractImageChoiceItems가 이미지 선택지 표를 진짜 choiceRow로 통째로
    // 만들어둔 항목 — raw가 비어 있어 일반 마커 탐지에는 안 걸리므로, 여기서
    // 먼저 그대로 결과에 반영한다(일반 텍스트 선택지 행이 처리되는 방식과 동일).
    if (items[i].prebuiltChoiceRow) {
      resolved.push({ raw: '', html: items[i].prebuiltChoiceRow });
      i++;
      continue;
    }
    if (!skipChoiceDetect && hasRealChoiceMarker(items[i].raw)) {
      const start = i;
      while (i < items.length && hasRealChoiceMarker(items[i].raw)) i++;
      const run = items.slice(start, i);
      const combinedRaw = run.map(it => it.raw).join('');
      const markers = combinedRaw.match(/[①②③④⑤]/g) || [];
      // (가)(나)(다) 빈칸 채우기형 문제의 풀이 과정은 앞에서 유도한 식에
      // "①"처럼 참조번호를 붙이고, 바로 뒤 문장에서 "①이 a의 값에
      // 관계없이 항상 성립하려면..."처럼 그 번호를 다시 언급하는 경우가
      // 있다 — 같은 원 번호가 한 문단(런) 안에서 2번 나와 markerCount>=2를
      // 충족해버려서, 진짜 선택지가 아닌 이 문장이 formatChoiceRow에
      // 잘못 들어가 "① 한편,"/"①이 ...x=(나)"처럼 (나)(다) 자리까지
      // 쪼개져 버렸다(실제 파일 확인: "260921_[오답] 도방 3, 10 26_
      // 문제지.hwpx" 135번). 진짜 5지선다 목록은 ①②③④⑤처럼 서로 다른
      // 번호가 순서대로 나오지, 같은 번호를 두 번 쓰는 일은 없다 — 서로
      // 다른 원 번호가 2개 이상 나올 때만 진짜 선택지 목록으로 본다.
      const distinctMarkers = new Set(markers).size;
      const row = markers.length >= 2 && distinctMarkers >= 2 ? formatChoiceRow(run.map(it => it.inner)) : null;
      if (row) { resolved.push({ raw: '', html: row }); continue; }
      for (const it of run) resolved.push({ raw: it.raw, html: resolveSingle(it) });
      continue;
    }
    const bogiBox = formatBogiBox(items[i].inner, items[i].raw);
    if (bogiBox) { resolved.push({ raw: '', html: bogiBox }); i++; continue; }
    resolved.push({ raw: items[i].raw, html: resolveSingle(items[i]) });
    i++;
  }

  // A paragraph whose ENTIRE content is just a condition marker + comma
  // ("(가),") with nothing else is never a real standalone line — it's the
  // source document's own line-wrap of ONE sentence that continues into the
  // NEXT paragraph ("(가), (나)에 사용된 집합의 연산 법칙을 구하시오." split
  // across 2 separate <hp:p>s). Left as its own <p>, it forces a hard line
  // break that isn't in the actual sentence, even after formatConditionBox
  // correctly decides NOT to box it — confirmed against a real file (TAT6회
  // 15번): "(가),"와 "(나)에 사용된..."이 각자 줄을 차지해 어색하게
  // 끊겨 보였음. Splice it into the following paragraph's own <p> instead
  // of leaving it as a separate block (repeats for a chain of bare markers,
  // e.g. "(가),"→"(나),"→real sentence).
  for (let m = 0; m < resolved.length - 1; m++) {
    if (!/^\([가나다라마]\),?$/.test(resolved[m].raw.trim())) continue;
    // `.raw` deliberately has its <hp:equation> content stripped out (see
    // the comment where `.raw` is built, a few lines above) — so a
    // paragraph like "(가) g(3)=a" where "g(3)=a" is a real rendered
    // equation looks JUST AS "bare" to `.raw` as a true marker-only line
    // ("(가)," with nothing else at all). Splicing THAT into the next
    // paragraph merges two separate boxed conditions onto one line even
    // though the source really did line-break them (confirmed against a
    // real file: "25년 9월 기출" 19번, "(가) g(3)=a"/"(나) g(2)+g(6)=32"
    // each their own <hp:p> inside the same <hp:rect> box, collapsed into
    // one line). `.html` still has the real equation (as a rendered KaTeX
    // span) even when `.raw` doesn't — only splice when there's truly
    // nothing else on the line.
    if (/class="eq"/.test(resolved[m].html)) continue;
    const curMatch = resolved[m].html.match(/^<p>([\s\S]*)<\/p>$/);
    const nextMatch = resolved[m + 1].html.match(/^<p>([\s\S]*)<\/p>$/);
    if (!curMatch || !nextMatch) continue;
    resolved[m + 1] = { raw: resolved[m].raw + resolved[m + 1].raw, html: `<p>${curMatch[1]} ${nextMatch[1]}</p>` };
    resolved.splice(m, 1);
    m--;
  }

  // A "질문 문장"(과정이다/...값은? 류 — formatConditionBox가 위에서 이미
  // "진짜 조건 목록이 아니다"로 판단해 박스로 안 묶은 것)이 원본에서 여러
  // <hp:p>로 쪼개져 있는 경우 — 예: "위의" / "(가)에 알맞은 식을 f(n)이라
  // 하고," / "(나), (다)에 알맞은 수를 각각 a,b라 할 때, f(b-a)의 값은?
  // (단, a<b) [4점]" (위의 바로 앞 두 splice 패스를 거치고도 3문단 남음).
  // 박스로 안 묶기로 한 이상 이것도 그냥 한 문장이니, 뚝뚝 끊어 보이지
  // 않게 이어 붙여야 한다는 요청(실제 파일: 25년 9월 기출 37번). "구하
  // 시오/쓰시오/...값은?[N점]"으로 끝나는 문단을 찾으면, 그 앞으로 아직
  // 문장이 끝난 게 아닌(마침표/물음표로 안 끝나는) 연속된 일반 <p> 문단들을
  // 거슬러 올라가며 전부 한 문단으로 합친다 — 박스/div나 이미 끝난
  // 문장을 만나면 거기서 멈춘다.
  for (let end = resolved.length - 1; end >= 0; end--) {
    const endRaw = resolved[end].raw;
    if (!endRaw) continue;
    const endEndingCheck = endRaw.trim()
      .replace(/\[\s*\d*\s*점\s*\]\s*$/, '')
      .replace(/\(\s*단\s*,[^)]*\)\s*$/, '')
      .trim();
    if (!/(구하시오|쓰시오|고르시오|짝지은\s*것|것은|값은)[.?]?\s*$/.test(endEndingCheck)) continue;
    if (!/^<p>[\s\S]*<\/p>$/.test(resolved[end].html)) continue;
    let start = end;
    while (start > 0) {
      const prevRaw = resolved[start - 1].raw;
      if (!prevRaw || !/^<p>[\s\S]*<\/p>$/.test(resolved[start - 1].html)) break;
      if (/[.?！？]\s*$/.test(prevRaw.trim())) break;
      start--;
    }
    if (start === end) continue;
    const mergedText = resolved.slice(start, end + 1)
      .map(r => r.html.match(/^<p>([\s\S]*)<\/p>$/)[1])
      .join(' ');
    const mergedRaw = resolved.slice(start, end + 1).map(r => r.raw).join(' ');
    resolved.splice(start, end - start + 1, { raw: mergedRaw, html: `<p>${mergedText}</p>` });
    end = start;
  }

  // A <보기> list can ALSO be split across separate paragraphs where each
  // half, on its OWN, already has 2+ markers ("ㄱ./ㄴ." in one paragraph,
  // "ㄷ./ㄹ." in the next) — confirmed against a real file. formatBogiBox
  // above already boxes EACH of those paragraphs individually (its own
  // count check only sees one paragraph at a time), producing two separate
  // side-by-side hwpBogi boxes instead of the one unified box the source
  // document actually shows. The cross-paragraph merge further below can't
  // catch this either — it keys off `.raw`, which formatBogiBox already
  // blanked out (`raw: ''`) once it successfully boxed a paragraph. Glue
  // any run of ADJACENT already-boxed hwpBogi divs back into one here,
  // before that raw-text-based pass runs.
  for (let m = 0; m < resolved.length; m++) {
    if (!/^<div class="hwpBogi">/.test(resolved[m].html)) continue;
    let n = m + 1;
    while (n < resolved.length && /^<div class="hwpBogi">/.test(resolved[n].html)) n++;
    if (n - m > 1) {
      const inner = resolved.slice(m, n).map(it => it.html.replace(/^<div class="hwpBogi">|<\/div>$/g, '')).join('');
      resolved.splice(m, n - m, { raw: '', html: `<div class="hwpBogi">${inner}</div>` });
    }
  }

  // "<보기>" reference-statement lists (ㄱ./ㄴ./ㄷ./ㄹ...) are normally
  // shown inside a bordered box in the source — group them into one boxed
  // div, since we don't otherwise carry over the original paragraph
  // border. The "<보기>" label itself isn't reliably its own paragraph —
  // it's often embedded mid-sentence in the question text right before
  // the list ("...다음 <보기>에서 고른 것은?") — so detection can't
  // require a standalone marker paragraph; it just looks for a run of
  // 2+ consecutive ㄱ/ㄴ/ㄷ/ㄹ-prefixed lines, optionally preceded by one.
  const htmlParas = [];
  let j = 0;
  while (j < resolved.length) {
    const isMarker = /^<\s*보\s*기\s*>/.test(resolved[j].raw);
    const isBogiLine = /^[ㄱ-ㅎ]\s*[.)]/.test(resolved[j].raw);
    if (isMarker || isBogiLine) {
      const start = j;
      let k = isMarker ? j + 1 : j;
      let count = 0;
      while (k < resolved.length && /^[ㄱ-ㅎ]\s*[.)]/.test(resolved[k].raw)) { k++; count++; }
      if (count >= 2) {
        htmlParas.push(`<div class="hwpBogi">${resolved.slice(start, k).map(it => it.html).join('')}</div>`);
        j = k;
        continue;
      }
    }
    htmlParas.push(resolved[j].html);
    j++;
  }
  return mergeImageChoiceParas(htmlParas.join('\n'));
}
// 선지가 "① 만 있는 문단" + "그림만 있는 문단"이 번갈아 나오는 형식(그림 선지를 표 없이 문단으로 쌓은 경우)은
// 그대로 두면 선지가 세로로 길게 늘어선다 — 2개 이상 연속되면 한 행에 2개씩 배치하는 choiceRow로 묶는다.
function mergeImageChoiceParas(html) {
  const pairSrc = '<p>\\s*([①②③④⑤])\\s*</p>\\s*<p>\\s*(<img\\b[^>]*>)\\s*</p>';
  const run = new RegExp('(?:' + pairSrc + '\\s*){2,}', 'g');
  return html.replace(run, whole => {
    const items = [...whole.matchAll(new RegExp(pairSrc, 'g'))].map(m => `<span class="choiceItem">${m[1]} ${m[2]}</span>`);
    return `<div class="choiceRow" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 14px">${items.join('')}</div>`;
  });
}

function mediaTypeForExt(ext) {
  const e = ext.toLowerCase();
  if (e === 'jpg') return 'image/jpg';
  if (e === 'jpeg') return 'image/jpeg';
  if (e === 'bmp') return 'image/bmp';
  return 'image/png';
}

function detectExplicitMarkers(xml) {
  const paras = findTopLevelBlocks(xml, 'hp:p');
  const markerIdx = [];
  for (let i = 0; i < paras.length; i++) {
    const t = stripTags(paras[i].text).trim();
    const m = t.match(/^\[\[(\d+|END)\]\]$/);
    if (m) markerIdx.push({ i, key: m[1] });
  }
  const result = new Map();
  for (let k = 0; k < markerIdx.length - 1; k++) {
    const { i: startI, key } = markerIdx[k];
    if (key === 'END') continue;
    const endI = markerIdx[k + 1].i;
    const blockXml = paras.slice(startI + 1, endI).map(p => p.text).join('');
    if (blockXml.trim()) result.set(key, blockXml);
  }
  return result;
}

// A question's endnote paragraph contains BOTH its solution text and,
// concatenated in the very same run right after, the visible stem of that
// SAME question — followed a paragraph or two later by that question's
// own answer choices. (Verified against a real exam file: e.g. endnote 1's
// paragraph is literally "[정답] ⑤ ...개수는 5" immediately followed by
// "두 점 A(2,a), B(a,6) 사이의 거리가 4 이하가 되도록 하는 정수 a의
// 개수는?" — solution then stem, same problem, same paragraph.) Extend
// forward from each endnote through an optional blank gap, then through
// the following non-blank "choices" run — capped at the next endnote's
// own paragraph so a question with no gap before it never gets swallowed.
// Everything between one question's own end and the next endnote (an
// optional topic-label line, plus the next question's diagram image)
// belongs to the NEXT question, not this one.
function isBlankPara(p) {
  return stripTags(p.text).trim() === '';
}

// A blank paragraph with no picture in it is pure page-layout filler
// (these documents commonly reserve a run of empty paragraphs before a
// question so the next one starts at a nice position on the page) — safe
// to drop. A blank paragraph that DOES contain a picture is a real
// diagram belonging to the question and must be kept.
function isEmptySpacerPara(p) {
  return isBlankPara(p) && !p.text.includes('<hp:pic');
}

// A short-answer ("구하시오") question has no choices at all, so the
// paragraph right after its stem can be the NEXT question's own topic
// label or bracketed source citation with no blank line in between.
// Without this guard, "consume the next non-blank run as choices" would
// swallow that label — and everything up to the next blank — straight
// into the wrong question.
// paras/idx (not just the one paragraph) so it can peek at what comes
// right after — see the bracket-caption case below.
function looksLikeNextQuestionMarker(paras, idx) {
  const p = paras[idx];
  const t = stripTags(p.text).trim();
  if (/^\[[^\]]*\]$/.test(t)) {
    // A bracket-wrapped line immediately followed by a picture/table is
    // that item's OWN caption ("[참고 자료: 한국풋살연맹, futsal.or.kr]"
    // sitting right before its diagram), not the next question's topic
    // label ("[유형 5]") — both look identical as "a single bracketed
    // line" from text alone, so matching on the wording (e.g. "출처")
    // is a losing game (this file used "참고 자료", not "출처", and slipped
    // straight past an earlier version of this same fix). A real topic
    // label is always followed by more of the NEXT question's own text,
    // never a bare image/table right after it — so use that structural
    // difference instead. Confirmed against a real file: "[교과서]
    // 직선의 방정식.hwpx" 25번 — the caption AND the diagram right after
    // it both got cut from the question's block and vanished.
    const next = paras[idx + 1];
    if (next && (next.text.includes('<hp:pic') || next.text.includes('<hp:tbl'))) return false;
    return true;
  }
  return /^유형\s*\d+\s*[:：]/.test(t);
}

// Orphaned-content absorption (below) must only grab things we can
// positively identify as belonging to SOME question — a picture, a real
// HWP table, or a choice list starting with ①/㉠/ㄱ — never "any non-blank
// paragraph". Some documents carry a repeating watermark/copyright notice
// ("이 자료를 무단으로 복제...") in the gap between questions; treating
// that as orphaned content silently corrupted unrelated questions with
// the watermark text instead of their real answer.
//
// A tabular multiple-choice grid (columns (가)(나)(다)(라), rows ①-⑤ —
// common for "빈칸 채우기" proof-completion questions) is a real <hp:tbl>,
// not a picture and not text starting with a circled number — without
// this it fell into the gap between two questions' own endnote boundaries
// and got silently dropped by BOTH (confirmed against a real file: the
// question's entire answer-choice table vanished, showing no choices at
// all even though the source definitely had them).
//
// A <보기> reference-statement line ("ㄱ. 점 A는...", "ㄴ. ...") is a real
// isolated jamo marker (never how an ordinary Korean sentence — built from
// full syllable blocks like "가"/"나" — begins), so it's just as safely
// identifiable as a picture or a circled-number choice. Without this, a
// 보기 list separated from the question's own diagram by an extra blank
// paragraph (confirmed in a real file: image, blank, then the ㄱ/ㄴ/ㄷ
// list, then another blank, then the ①-⑤ choices referencing it) never
// got absorbed at all — it silently fell outside every question's block.
//
// A sub-part label like "(1) 원소나열법"/"(2) 조건제시법"/"(3) 벤다이어그램"
// — parenthesized Arabic numeral, HWP's other common numbering style for
// multi-part stems alongside ①②③/ㄱㄴㄷ — is just as unambiguous a marker
// as those (confirmed against a real file: "(1)" absorbed fine as the
// initial non-blank run right after the endnote, but "(2)"/"(3)" each sat
// past their OWN blank gap and were silently dropped entirely, since
// nothing recognized them as belonging to this question). "(숫자)" doesn't
// collide with the watermark/citation text this function is deliberately
// narrow to avoid — that repeating notice never starts with a parenthesized
// number.
function looksLikeOrphanedFragment(p, paraFreq) {
  if (p.text.includes('<hp:pic') || p.text.includes('<hp:tbl')) return true;
  const t = stripTags(p.text).trim();
  if (/^[①②③④⑤㉠㉡㉢㉣]/.test(t) || /^[ㄱ-ㅎ]\s*[.)]/.test(t) || /^\([1-9]\d?\)/.test(t)) return true;
  // 소문항 번호 "(1)"/"(2)"/"(3)"를 문서 작성자가 글자가 아니라 수식
  // 편집기로 그린 경우("LEFT ( 1 RIGHT )" 스크립트로 만든 괄호+숫자) —
  // stripTags를 거치면 괄호 숫자 대신 그 수식의 원본 스크립트가 그대로
  // 텍스트에 남아서 위 텍스트 기반 검사가 못 잡는다(실제 파일에서 확인:
  // "2025 SK고 중간 기출" 23번처럼 소문항 번호를 수식으로 그린 문제에서
  // (2)/(3)이 통째로 사라짐 — (1)만 첫 흡수 단계에서 우연히 잡히고 나머지는
  // 전부 빠짐). 문단이 실질 글자 없이 시작하자마자 나오는 첫 수식이
  // "LEFT ( N RIGHT )" 형태면 이것도 같은 소문항 번호로 본다.
  const firstEq = p.text.match(/<hp:equation\b[\s\S]*?<hp:script>([\s\S]*?)<\/hp:script>[\s\S]*?<\/hp:equation>/);
  if (firstEq && /^LEFT\s*\(\s*[1-9]\d?\s*RIGHT\s*\)$/.test(firstEq[1].trim())) {
    const before = p.text.slice(0, firstEq.index);
    if (!stripTags(before).trim()) return true;
  }
  // 그 외의 평범한 문장도, 문서 전체에서 워터마크처럼 여러 번(3번 이상)
  // 그대로 반복되는 게 아니라면 흡수 대상으로 본다 — 진짜 문제 문장은
  // 절대 이렇게 통째로 반복되지 않는다. 이 문단의 소속은 이미 nextI(다음
  // 문항의 미주 시작 지점)로 한 번 더 막혀 있어서(이 함수가 그 범위
  // 밖을 보는 일은 없음), 여기서 느슨하게 봐도 다음 문항 내용을 잘못
  // 끌어올 위험은 없다 — 실제 파일에서 확인: 그림/조건 앞뒤로 남겨둔
  // 빈 줄(원장님이 시각적으로 여백을 준 것) 때문에 "가 있다. 선분..."
  // 처럼 이어지는 평범한 문장이 흡수가 안 돼서 문제 뒷부분(조건 목록·
  // 선택지까지)이 통째로 잘려나갔었다(실제 파일: "2026 9월 2학기
  // 중간고사 대비 일일일모 450제" 208번 등 다수). 반대로 "난이도 상"
  // 같은, 페이지마다 반복되는 라벨(별도 텍스트 상자)은 3번 이상 그대로
  // 반복되므로 여전히 걸러진다.
  if (t && paraFreq && (paraFreq.get(t) || 0) < 3) return true;
  return false;
}

function detectEndnoteMarkers(xml) {
  const paras = findTopLevelBlocks(xml, 'hp:p');
  const boundaries = [];
  for (let i = 0; i < paras.length; i++) {
    const m = paras[i].text.match(/<hp:endNote\b[^>]*\bnumber="(\d+)"/);
    if (m) boundaries.push({ i, key: m[1] });
  }
  // looksLikeOrphanedFragment의 "워터마크처럼 반복되는 문단은 흡수하지
  // 않는다" 판단에 쓸 문서 전체 문단-텍스트 빈도표 — 여기서 한 번만 센다.
  const paraFreq = new Map();
  for (const p of paras) {
    const t = stripTags(p.text).trim();
    if (t) paraFreq.set(t, (paraFreq.get(t) || 0) + 1);
  }
  const choicesEnd = boundaries.map(({ i }, idx) => {
    const nextI = idx + 1 < boundaries.length ? boundaries[idx + 1].i : paras.length;
    let j = i + 1;
    // isEmptySpacerPara, not the plain isBlankPara — a paragraph carrying
    // ONLY a picture/rect (no <hp:t> text of its own) reads as "blank" to
    // isBlankPara too (it has no text to strip), which used to make this
    // walk skip straight past a question's own diagram as if it were
    // page-layout filler and stop the block one paragraph short of it.
    // Confirmed against a real file: "[교과서] 직선의 방정식.hwpx" 25번's
    // diagram (and its caption) vanished this way.
    while (j < nextI && isEmptySpacerPara(paras[j])) j++;
    while (j < nextI && !isEmptySpacerPara(paras[j]) && !looksLikeNextQuestionMarker(paras, j)) j++;

    // Orphaned content — a stray choice list (e.g. a "<보기>"-style
    // question whose "①ㄱ,ㄴ ②ㄱ,ㄷ..." line ended up separated from its
    // own stem/topic-label by a blank gap) or an illustrating diagram —
    // sometimes sits in the gap between this question's own end and the
    // next question's topic label, instead of directly following either
    // one with no gap at all. Whichever side it's structurally closer to
    // is almost always where it actually belongs, so measure both
    // distances and only absorb it into THIS block if it's closer here.
    // A single question can leave MULTIPLE orphaned fragments in the gap
    // (e.g. an illustrating image, then another blank run, then its own
    // answer-choice table) — absorbing only the first and stopping there
    // silently dropped every fragment after it (confirmed against a real
    // file: an image absorbed fine, but the table right after it — the
    // question's actual choices — was left behind and vanished). Keep
    // re-attempting absorption from wherever the previous one left off
    // until a gap doesn't lead to another orphaned fragment, or that
    // fragment turns out to be structurally closer to the NEXT question.
    for (;;) {
      let k = j, gap = 0;
      while (k < nextI && isEmptySpacerPara(paras[k]) && gap < 3) { k++; gap++; }
      if (!(k < nextI && looksLikeOrphanedFragment(paras[k], paraFreq))) break;
      const distHere = gap;
      let m = k;
      while (m < nextI && !isEmptySpacerPara(paras[m]) && !looksLikeNextQuestionMarker(paras, m)) m++;
      // distNext is only a real "how close to the NEXT question" measurement
      // when the walk stopped for an actual reason (hit a blank spacer, or
      // recognized the next question's own marker) before running out of
      // room. When it instead ran all the way to nextI — the next question's
      // OWN endnote paragraph, the hard boundary this whole scan is capped
      // at — that 0 is not "touches the next question", it's just "the scan
      // window ended here"; nothing recognizable ever separated this
      // fragment from that boundary. Leaving it as a literal 0 made
      // distHere<=distNext fail for ANY fragment preceded by so much as one
      // blank line, so a question's own trailing diagram — sitting right
      // before its own endnote/answer paragraph with no blank line between
      // them, as in documents where each question's [정답][풀이] flows
      // directly into the next question's stem with no separating "다음
      // 문항" marker — always lost the comparison to a false "next question"
      // and got left out of the block entirely (confirmed against a real
      // file: "모의기출 1. 23년~26년 도형의 방정식.hwpx" 30번's own diagram,
      // sitting between its stem and 31번's endnote paragraph with zero gap
      // after it, silently vanished this way). Treat that as "not actually
      // close to the next question" instead.
      const distNext = m < nextI ? (nextI - m) : Infinity;
      // A tabular answer-choice grid ("(가)(나)(다)(라)" columns × "①-⑤"
      // rows, common for 빈칸채우기 proof-completion questions) is a real
      // <hp:tbl> — it's ALWAYS the immediately-preceding question's own
      // choices, never a preview of the next one, but the distance
      // measure alone got this backwards: with nothing else between the
      // table and the NEXT question's own endnote paragraph, distNext
      // came out as 0 and "closer" always won — even though the table is
      // unambiguously this question's, not a leftover near the next one
      // (confirmed against a real file: the table fell in this exact gap
      // and vanished from BOTH questions). Tables always absorb here.
      const isTable = paras[k].text.includes('<hp:tbl');
      // A plain-text "①②③④⑤" choice list has the exact same problem as a
      // table (above): it can butt right up against the NEXT question's own
      // endnote paragraph with no blank line at all (distNext=0), while a
      // perfectly normal blank line for visual spacing sits between it and
      // ITS OWN stem (distHere=1) — the distance heuristic alone then hands
      // it to the wrong question. A choice list can never legitimately be
      // "the next question's content arriving early" (the next question
      // always starts with its own stem/topic-label text, never a bare
      // ①-marker line), so — like a table — it always belongs to THIS
      // (preceding) question regardless of which side measures closer.
      // Confirmed against a real file: "2026 9월 2학기 중간고사 대비 일일일모
      // 450제.hwpx" 220번 — a blank line before its own newly-typed choices
      // made them get silently dropped from the question entirely.
      const looksLikeChoiceList = /^[①②③④⑤]/.test(stripTags(paras[k].text).trim());
      if (!(isTable || looksLikeChoiceList || distHere <= distNext)) break;
      // A paragraph carrying an <hp:pic>/<hp:tbl> ANYWHERE in its markup
      // trips looksLikeOrphanedFragment regardless of what its stripped
      // text starts with — so a captioned image whose visible text also
      // happens to read like a topic label ("[유형 5] ...") can satisfy
      // looksLikeOrphanedFragment AND looksLikeNextQuestionMarker at the
      // same time. That makes the inner scan's while-loop above execute
      // zero times, leaving m === k — no forward progress at all. Without
      // this guard the outer for(;;) would recompute the exact same
      // k/m/j on every pass and spin forever (confirmed: hung a real
      // regression file indefinitely). Bail out rather than loop in place.
      if (m <= k) break;
      j = m;
    }
    return j;
  });
  const result = new Map();
  for (let k = 0; k < boundaries.length; k++) {
    let start = k > 0 ? choicesEnd[k - 1] : 0;
    const end = choicesEnd[k];
    // Trim leading spacer-only blanks — this is what created the big gap
    // between the generated citation line and the actual problem text.
    while (start < end - 1 && isEmptySpacerPara(paras[start])) start++;
    // Anything still left before the endnote's OWN paragraph (e.g. a
    // leftover topic-label line like "[유형 5]" that stopped the PREVIOUS
    // question's consumption) duplicates our own generated citation box —
    // the block should start right at the endnote paragraph itself, not
    // the line before it.
    if (start < boundaries[k].i) start = boundaries[k].i;
    const blockXml = paras.slice(start, end).map(p => p.text).join('');
    if (blockXml.trim()) result.set(boundaries[k].key, blockXml);
  }
  return result;
}

function detectNumberedParagraphs(xml) {
  const paras = findTopLevelBlocks(xml, 'hp:p');
  const candidates = [];
  for (let i = 0; i < paras.length; i++) {
    const t = stripTags(paras[i].text).trim();
    const m = t.match(/^(\d+)\.\s/);
    if (m) candidates.push({ i, key: m[1], num: Number(m[1]) });
  }
  const kept = [];
  let last = -Infinity;
  for (const c of candidates) { if (c.num > last) { kept.push(c); last = c.num; } }
  const result = new Map();
  for (let k = 0; k < kept.length; k++) {
    const startI = kept[k].i;
    const endI = k + 1 < kept.length ? kept[k + 1].i : paras.length;
    const blockXml = paras.slice(startI, endI).map(p => p.text).join('');
    if (blockXml.trim()) result.set(kept[k].key, blockXml);
  }
  return result;
}

function detectMarkers(sectionsXml) {
  const result = new Map();
  for (const { name, xml } of sectionsXml) {
    const byMethod = [
      ['미주 번호', detectEndnoteMarkers(xml)],
      ['자동 번호 인식(N.)', detectNumberedParagraphs(xml)],
      ['수동 표시([[N]])', detectExplicitMarkers(xml)],
    ];
    for (const [method, found] of byMethod) {
      for (const [key, blockXml] of found) result.set(key, { sectionName: name, blockXml, method });
    }
  }
  return result;
}

async function parseHwpx(zipData) {
  const hpf = await zipData.file('Contents/content.hpf').async('string');
  const spineMatches = [...hpf.matchAll(/<opf:itemref idref="([^"]+)"/g)].map(m => m[1]);
  const manifestItems = {};
  for (const m of hpf.matchAll(/<opf:item id="([^"]+)" href="([^"]+)"/g)) manifestItems[m[1]] = m[2];
  const sectionOrder = spineMatches.filter(id => manifestItems[id] && manifestItems[id].includes('section')).map(id => manifestItems[id]);
  const sectionsXml = [];
  for (const path of sectionOrder) sectionsXml.push({ name: path, xml: await zipData.file(path).async('string') });
  const markers = detectMarkers(sectionsXml);
  const borderFills = await parseBorderFillMap(zipData);
  return { zipData, sectionOrder, manifestItems, markers, borderFills };
}
