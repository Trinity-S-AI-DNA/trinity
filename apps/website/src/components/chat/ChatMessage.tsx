import { motion } from 'framer-motion';
import { AgTag } from '../../lib/kitAgent';
import { KIT } from '../../lib/kitTokens';

interface Props {
  role: 'user' | 'assistant';
  content: string;
  source?: string;
  confidence?: number;
  latency_us?: number;
  // v2.4 fields
  tool_name?: string;
  reflection?: string;
  learned?: boolean;
  labels?: Labels;
}

interface Labels {
  yourMessage: string;
  trinityResponse: string;
  learned: string;
  learnedAria: string;
  filtered: string;
  filteredAria: string;
}

const DEFAULT_LABELS: Labels = {
  yourMessage: 'Your message',
  trinityResponse: 'Trinity response',
  learned: 'LEARNED',
  learnedAria: 'This response was learned and saved to memory',
  filtered: 'FILTERED',
  filteredAria: 'Filtered',
};

// Kit law (specs/chat/course-chat.t27, specs/t27f/vf_theme.t27): matte glass bubbles are the frozen
// .cc-m / .cc-you classes; metadata atoms are the agent-kit tags; no second palette (FORBID_NEW_OFF_KIT_UI).
const SOURCE_TONE: Record<string, 'neutral' | 'metal' | 'warn' | 'error'> = {
  Tool: 'metal',
  Symbolic: 'warn',
  TVCCorpus: 'neutral',
  LocalLLM: 'neutral',
  GroqAPI: 'neutral',
  ClaudeAPI: 'metal',
  Vision: 'neutral',
  Error: 'error',
};

const SOURCE_LABELS: Record<string, string> = {
  Tool: 'Tool call',
  Symbolic: 'Symbolic reasoning',
  TVCCorpus: 'TVC Corpus',
  LocalLLM: 'Local LLM',
  GroqAPI: 'Groq API',
  ClaudeAPI: 'Claude API',
  Vision: 'Vision input',
  Error: 'Error',
};

export default function ChatMessage({ role, content, source, confidence, latency_us, tool_name, reflection, learned, labels = DEFAULT_LABELS }: Props) {
  const isUser = role === 'user';
  const ariaLabel = isUser ? labels.yourMessage : labels.trinityResponse;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', damping: 25, stiffness: 300 }}
      style={{
        display: 'flex',
        justifyContent: isUser ? 'flex-end' : 'flex-start',
        marginBottom: 12,
      }}
      role="article"
      aria-label={ariaLabel}
    >
      <div
        className={isUser ? 'cc-m cc-you' : 'cc-m'}
        style={{ maxWidth: '75%' }}
      >
        <div style={{
          fontFamily: KIT.mono, whiteSpace: 'pre-wrap', wordBreak: 'break-word',
        }}>
          {content}
        </div>
        {!isUser && source && (
          <div
            role="group"
            aria-label="Response metadata"
            style={{ marginTop: 6, display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}
          >
            <AgTag tone={SOURCE_TONE[source] || 'neutral'}>
              {SOURCE_LABELS[source] || source}
            </AgTag>
            {confidence !== undefined && (
              <span
                style={{ fontSize: 10, color: KIT.muted, fontFamily: KIT.mono }}
                aria-label={`Confidence: ${(confidence * 100).toFixed(0)} percent`}
              >
                {(confidence * 100).toFixed(0)}%
              </span>
            )}
            {latency_us !== undefined && (
              <span
                style={{ fontSize: 10, color: KIT.dust, fontFamily: KIT.mono }}
                aria-label={`Latency: ${latency_us < 1000 ? `${latency_us} microseconds` : `${(latency_us / 1000).toFixed(1)} milliseconds`}`}
              >
                {latency_us < 1000 ? `${latency_us}us` : `${(latency_us / 1000).toFixed(1)}ms`}
              </span>
            )}
            {tool_name && (
              <AgTag tone="metal">{tool_name}</AgTag>
            )}
            {learned === true && (
              <AgTag tone="warn" dot>{labels.learned}</AgTag>
            )}
            {reflection && reflection !== 'NotApplicable' && reflection !== 'Saved' && reflection !== 'Disabled' && (
              <span
                aria-label={`${labels.filteredAria}: ${reflection.replace('Filtered', '')}`}
                style={{ display: 'contents' }}
              >
                <AgTag tone="neutral">{labels.filtered}: {reflection.replace('Filtered', '')}</AgTag>
              </span>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}