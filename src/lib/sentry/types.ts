export type SentryStackFrame = {
  filename?: string | null;
  abs_path?: string | null;
  function?: string | null;
  lineno?: number | null;
  colno?: number | null;
  in_app?: boolean | null;
};

export type SentryException = {
  type?: string | null;
  value?: string | null;
  mechanism?: { type?: string | null; handled?: boolean | null } | null;
  stacktrace?: { frames?: SentryStackFrame[] | null } | null;
};

export type SentryEvent = {
  event_id?: string;
  issue_id?: string;
  web_url?: string;
  title?: string;
  message?: string;
  culprit?: string;
  level?: string;
  environment?: string;
  release?: string;
  timestamp?: number;
  tags?: [string, string][];
  contexts?: Record<string, Record<string, unknown> | undefined>;
  request?: { url?: string | null; method?: string | null } | null;
  exception?: { values?: SentryException[] | null } | null;
};

export type SentryEventAlertPayload = {
  action?: string;
  data?: { event?: SentryEvent; triggered_rule?: string };
};
