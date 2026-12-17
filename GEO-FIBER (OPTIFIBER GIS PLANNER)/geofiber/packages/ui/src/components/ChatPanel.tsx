// ════════════════════════════════════════════════════════════════════════════
//  GEO-FIBER ui — AI chat (GEO-FIBER AI)
//  Exports CHAT_MSGS, consumed by ResultsPanel's AI tab.
// ════════════════════════════════════════════════════════════════════════════
import type { ChatMsg } from '../store';

/** Minimal **bold** / `code` → HTML, safe-ish for our own AI output. */
function fmt(text: string): string {
  const esc = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  return esc
    .replace(/\*\*(.*?)\*\*/g, '<strong style="color:var(--color-t1)">$1</strong>')
    .replace(/`(.*?)`/g, '<code style="background:var(--color-p3);padding:0.125em 0.375em;border-radius:var(--radius-xs);font-family:var(--font-mono);font-size:0.875em">$1</code>')
    .replace(/\n/g, '<br>');
}

export function CHAT_MSGS({
  messages,
  value,
  setValue,
  onSend,
}: {
  messages: ChatMsg[];
  value: string;
  setValue: (v: string) => void;
  onSend: () => void;
}) {
  const inputRef = { current: null as HTMLTextAreaElement | null };
  return (
    <div className="chat-wrap">
      <div className="msgs">
        {messages.length === 0 && (
          <div style={{ fontSize: 11, color: 'var(--color-t3)', fontFamily: 'var(--font-mono)' }}>
            Ask the GEO-FIBER AI about PON design, optical budgets, splitter ratios, or cost.
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`msg ${m.role === 'u' ? 'msg-u' : 'msg-a'}`}>
            <div className="msg-role">{m.role === 'u' ? 'You' : 'GEO-FIBER AI'}</div>
            <div
              className="msg-body"
              dangerouslySetInnerHTML={{ __html: fmt(m.text) }}
            />
          </div>
        ))}
        {messages.some((m) => m.role === 'a' && m.text === '__typing__') && (
          <div className="msg msg-a">
            <div className="msg-role">GEO-FIBER AI</div>
            <div className="typing">
              <span />
              <span />
              <span />
            </div>
          </div>
        )}
      </div>
      <textarea
        ref={(el) => (inputRef.current = el)}
        className="chat-in"
        placeholder="Message GEO-FIBER AI…  (Enter to send)"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            onSend();
          }
        }}
      />
    </div>
  );
}