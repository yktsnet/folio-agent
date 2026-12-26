// Renders the answer format returned by the handler (plain text; the only markup is [label](http(s)://…)).
// HTML is not interpreted; builds text nodes and <a>. The handler's check_answer enforces the format;
// here a bare URL is linked only for when an old handler returns one.
const TOKEN = /\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)|https?:\/\/[^\s<>"'（）「」『』【】、。]+/g;
const TRAILING_PUNCTUATION = /[.,;:!?)\]]+$/;

function isSameOrigin(url: string): boolean {
  try {
    return new URL(url).origin === window.location.origin;
  } catch {
    return false;
  }
}

function link(url: string, label: string): HTMLAnchorElement {
  const a = document.createElement("a");
  a.href = url;
  a.textContent = label;
  // Open in-site targets (Contact etc.) in the visitor's current tab; only external ones in a new tab
  if (!isSameOrigin(url)) {
    a.target = "_blank";
    a.rel = "noopener noreferrer";
  }
  return a;
}

export function renderAnswer(text: string): Node[] {
  const nodes: Node[] = [];
  let last = 0;
  for (const match of text.matchAll(TOKEN)) {
    const start = match.index;
    let end = start + match[0].length;
    let node: Node;
    if (match[1] !== undefined && match[2] !== undefined) {
      node = link(match[2], match[1]);
    } else {
      const url = match[0].replace(TRAILING_PUNCTUATION, "");
      end = start + url.length;
      node = link(url, url);
    }
    if (start > last) nodes.push(document.createTextNode(text.slice(last, start)));
    nodes.push(node);
    last = end;
  }
  if (last < text.length) nodes.push(document.createTextNode(text.slice(last)));
  return nodes;
}
