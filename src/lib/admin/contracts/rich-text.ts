/** Um pedaço de texto; `strong` sai em destaque (o prazo, por exemplo). */
export type RichPart = { text: string; strong?: boolean };

export type RichText = RichPart[];

/**
 * Preenche `{nome}` com `vars`, como o `interpolate`, mas marca os valores de
 * `strong`. A tela decide como destacar; a lógica nunca fala de HTML.
 */
export function richText(
  template: string,
  vars: Record<string, string | number>,
  strong: readonly string[] = [],
): RichText {
  const parts: RichText = [];
  const push = (text: string, isStrong = false) => {
    if (!text) return;
    const last = parts[parts.length - 1];
    if (last && Boolean(last.strong) === isStrong) last.text += text;
    else parts.push(isStrong ? { text, strong: true } : { text });
  };

  let cursor = 0;
  for (const match of template.matchAll(/\{(\w+)\}/g)) {
    const [placeholder, name] = match;
    push(template.slice(cursor, match.index));
    if (name in vars) push(String(vars[name]), strong.includes(name));
    else push(placeholder);
    cursor = match.index + placeholder.length;
  }
  push(template.slice(cursor));
  return parts;
}

/** O texto corrido, para leitores de tela e testes. */
export function plainText(rich: RichText): string {
  return rich.map((part) => part.text).join("");
}
